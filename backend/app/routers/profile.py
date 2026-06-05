import os
import uuid
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from app.database import get_db
from app.models import User, AuditLog
from app.auth.deps import get_current_user
from app.auth.security import hash_password, verify_password
from app.auth.router import user_to_dict

router = APIRouter(prefix="/profile", tags=["profile"])

class ProfileEditBody(BaseModel):
    name: str
    language: Optional[str] = "en"
    medicalConditions: Optional[List[str]] = []
    allergies: Optional[List[str]] = []
    emergencyContacts: Optional[List[Dict[str, Any]]] = []

class SettingsEditBody(BaseModel):
    accessibilitySettings: Optional[Dict[str, Any]] = None
    notificationSettings: Optional[Dict[str, Any]] = None
    privacySettings: Optional[Dict[str, Any]] = None
    aiSettings: Optional[Dict[str, Any]] = None

class ChangePasswordBody(BaseModel):
    oldPassword: str
    newPassword: str


@router.get("/me")
def get_me(user: User = Depends(get_current_user)):
    return user_to_dict(user)


@router.put("/edit")
def edit_profile(body: ProfileEditBody, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    user.name = body.name
    user.language = body.language
    user.medical_conditions = body.medicalConditions
    user.allergies = body.allergies
    user.emergency_contacts = body.emergencyContacts
    
    db.add(AuditLog(action="PROFILE_UPDATED", user_email=user.email))
    db.commit()
    db.refresh(user)
    return {"success": True, "user": user_to_dict(user)}


@router.put("/settings")
def edit_settings(body: SettingsEditBody, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if body.accessibilitySettings is not None:
        user.accessibility_settings = body.accessibilitySettings
    if body.notificationSettings is not None:
        user.notification_settings = body.notificationSettings
    if body.privacySettings is not None:
        user.privacy_settings = body.privacySettings
    if body.aiSettings is not None:
        user.ai_settings = body.aiSettings
        
    db.commit()
    db.refresh(user)
    return {"success": True, "user": user_to_dict(user)}


@router.put("/change-password")
def change_password(body: ChangePasswordBody, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not verify_password(body.oldPassword, user.password_hash):
        raise HTTPException(status_code=400, detail="Incorrect current password")
        
    user.password_hash = hash_password(body.newPassword)
    db.add(AuditLog(action="PASSWORD_CHANGED", user_email=user.email))
    db.commit()
    return {"success": True, "message": "Password updated successfully"}


@router.post("/avatar")
async def upload_avatar(file: UploadFile = File(...), user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Validate file type
    content_type = file.content_type or ""
    if not content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Only image uploads are allowed")

    # Define directory path inside backend static folder
    upload_dir = os.path.join("static", "avatars")
    os.makedirs(upload_dir, exist_ok=True)

    # Generate unique filename
    ext = os.path.splitext(file.filename or "")[1] or ".png"
    filename = f"{uuid.uuid4().hex}{ext}"
    filepath = os.path.join(upload_dir, filename)

    try:
        content = await file.read()
        with open(filepath, "wb") as f:
            f.write(content)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save image: {str(e)}")

    # Update User model
    # Relative path accessible from frontend via proxy/static URL
    user.avatar_url = f"/static/avatars/{filename}"
    db.add(AuditLog(action="AVATAR_UPLOADED", user_email=user.email, meta={"filename": filename}))
    db.commit()
    db.refresh(user)

    return {"success": True, "avatarUrl": user.avatar_url, "user": user_to_dict(user)}


@router.get("/logs")
def get_security_logs(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    logs = db.query(AuditLog).filter(AuditLog.user_email == user.email).order_by(AuditLog.created_at.desc()).limit(50).all()
    return [
        {
            "id": l.id,
            "action": l.action,
            "meta": l.meta,
            "createdAt": l.created_at.isoformat()
        } for l in logs
    ]
