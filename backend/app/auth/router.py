import random
import string
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr
from app.database import get_db
from app.models import User, OtpCode, PasswordReset, AuditLog
from app.auth.security import (
    verify_password,
    hash_password,
    create_access_token,
    create_refresh_token,
    decode_token,
)
from app.config import settings
from app.services.email_service import (
    send_verification_email,
    send_password_reset_email,
    send_welcome_email,
)

router = APIRouter(prefix="/auth", tags=["auth"])


class RegisterBody(BaseModel):
    name: str
    email: EmailStr
    password: str


class LoginBody(BaseModel):
    email: EmailStr
    password: str


class OtpBody(BaseModel):
    email: EmailStr
    code: str


class ForgotBody(BaseModel):
    email: EmailStr


class ResetBody(BaseModel):
    token: str
    password: str


class RefreshBody(BaseModel):
    refresh_token: str


def user_to_dict(user: User) -> dict:
    return {
        "id": str(user.id),
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "avatar": user.avatar_url,
        "emailVerified": user.email_verified,
        "twoFactorEnabled": user.two_factor_enabled,
        "medicalConditions": user.medical_conditions or [],
        "allergies": user.allergies or [],
        "emergencyContacts": user.emergency_contacts or [],
        "language": user.language,
        "accessibilitySettings": user.accessibility_settings or {"fontSize": "medium", "highContrast": False},
        "notificationSettings": user.notification_settings or {"email": True, "reminders": True, "push": False},
        "privacySettings": user.privacy_settings or {"shareHistory": False},
        "aiSettings": user.ai_settings or {"openaiApiKey": "", "grokApiKey": "", "grokModel": "grok-1", "grokApiUrl": "https://api.grok.com/v1/chat/completions"}
    }


@router.post("/register")
def register(body: RegisterBody, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == body.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user = User(
        name=body.name,
        email=body.email,
        password_hash=hash_password(body.password),
        email_verified=False,
        role="user",
        medical_conditions=[],
        allergies=[],
        emergency_contacts=[]
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    code = "".join(random.choices(string.digits, k=6))
    
    # Clean previous OTPs for this email
    db.query(OtpCode).filter(OtpCode.email == body.email).delete()
    
    db.add(OtpCode(
        email=body.email, 
        code=code, 
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=15)
    ))
    
    # Audit log
    db.add(AuditLog(action="USER_REGISTERED", user_email=body.email, meta={"name": body.name}))
    db.commit()

    # Send verification email
    email_result = send_verification_email(body.email, code)
    response = {"success": True, "requiresOtp": True, "email": body.email}
    if email_result.get("debug"):
        response["debugOtp"] = code
    return response


@router.post("/verify-otp")
def verify_otp(body: OtpBody, db: Session = Depends(get_db)):
    # Find matching OTP in DB
    row = db.query(OtpCode).filter(OtpCode.email == body.email, OtpCode.code == body.code).first()
    if not row or row.expires_at.replace(tzinfo=timezone.utc) < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Invalid or expired OTP code")
        
    user = db.query(User).filter(User.email == body.email).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    user.email_verified = True
    db.delete(row)
    
    # Audit log
    db.add(AuditLog(action="EMAIL_VERIFIED", user_email=body.email))
    db.commit()
    
    # Send welcome email upon successful verification
    send_welcome_email(user.email, user.name)

    return {
        "success": True,
        "user": user_to_dict(user),
        "access_token": create_access_token(user.email, user.role),
        "refresh_token": create_refresh_token(user.email),
    }


@router.post("/login")
def login(body: LoginBody, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == body.email).first()
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
        
    if not user.email_verified:
        # If registered but email verification was pending, generate new OTP
        code = "".join(random.choices(string.digits, k=6))
        db.query(OtpCode).filter(OtpCode.email == body.email).delete()
        db.add(OtpCode(
            email=body.email, 
            code=code, 
            expires_at=datetime.now(timezone.utc) + timedelta(minutes=15)
        ))
        db.commit()
        email_result = send_verification_email(body.email, code)
        response = {"success": False, "requiresOtp": True, "email": body.email, "message": "Verification required"}
        if email_result.get("debug"):
            response["debugOtp"] = code
        return response

    # Audit log
    db.add(AuditLog(action="USER_LOGGED_IN", user_email=body.email))
    db.commit()

    return {
        "success": True,
        "user": user_to_dict(user),
        "access_token": create_access_token(user.email, user.role),
        "refresh_token": create_refresh_token(user.email),
    }


@router.post("/refresh")
def refresh(body: RefreshBody, db: Session = Depends(get_db)):
    payload = decode_token(body.refresh_token)
    if not payload or payload.get("type") != "refresh":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token")
        
    user = db.query(User).filter(User.email == payload.get("sub")).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
        
    return {
        "access_token": create_access_token(user.email, user.role),
        "refresh_token": create_refresh_token(user.email)
    }


@router.post("/forgot-password")
def forgot_password(body: ForgotBody, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == body.email).first()
    if user:
        token = "".join(random.choices(string.ascii_letters + string.digits, k=48))
        db.query(PasswordReset).filter(PasswordReset.email == body.email).delete()
        
        db.add(PasswordReset(
            email=body.email, 
            token=token, 
            expires_at=datetime.now(timezone.utc) + timedelta(hours=1)
        ))
        db.add(AuditLog(action="PASSWORD_RESET_REQUESTED", user_email=body.email))
        db.commit()
        
        reset_link = f"{settings.frontend_url}/auth/reset-password?token={token}"
        email_result = send_password_reset_email(body.email, reset_link)
        if email_result.get("debug"):
            return {"success": True, "message": "If the email is registered, a password reset link has been sent.", "debugResetLink": reset_link}
    return {"success": True, "message": "If the email is registered, a password reset link has been sent."}


@router.post("/reset-password")
def reset_password(body: ResetBody, db: Session = Depends(get_db)):
    row = db.query(PasswordReset).filter(PasswordReset.token == body.token).first()
    if not row or row.expires_at.replace(tzinfo=timezone.utc) < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")
        
    user = db.query(User).filter(User.email == row.email).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    user.password_hash = hash_password(body.password)
    db.delete(row)
    db.add(AuditLog(action="PASSWORD_RESET_SUCCESS", user_email=user.email))
    db.commit()
    return {"success": True, "message": "Password reset successful"}


@router.get("/google")
def google_login():
    if not settings.google_client_id:
        return RedirectResponse(f"{settings.frontend_url}/auth/login?error=google_not_configured")
    # Production Google OAuth redirect placeholder
    return RedirectResponse(f"{settings.frontend_url}/auth/login?hint=configure_google_oauth")
