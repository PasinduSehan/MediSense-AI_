from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from datetime import datetime
from typing import List, Optional
from app.database import get_db
from app.models import User, Notification
from app.auth.deps import get_current_user
from app.services.email_service import send_email

router = APIRouter(prefix="/notifications", tags=["notifications"])


class ScheduleNotificationBody(BaseModel):
    title: str
    message: str
    type: str  # medicine, appointment, alert, summary
    send_email: Optional[bool] = False


@router.get("")
def get_notifications(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    notes = db.query(Notification).filter(Notification.user_id == user.id).order_by(Notification.created_at.desc()).limit(100).all()
    return [
        {
            "id": n.id,
            "title": n.title,
            "message": n.message,
            "type": n.type,
            "read": n.read,
            "createdAt": n.created_at.isoformat()
        } for n in notes
    ]


@router.post("/read-all")
def read_all_notifications(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(Notification).filter(Notification.user_id == user.id, Notification.read == False).update({"read": True})
    db.commit()
    return {"success": True}


@router.post("/{notification_id}/read")
def read_notification(notification_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    note = db.query(Notification).filter(Notification.id == notification_id, Notification.user_id == user.id).first()
    if not note:
        raise HTTPException(status_code=404, detail="Notification not found")
    note.read = True
    db.commit()
    return {"success": True}


@router.post("/schedule")
def schedule_notification(body: ScheduleNotificationBody, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    note = Notification(
        user_id=user.id,
        title=body.title,
        message=body.message,
        type=body.type,
        read=False,
        created_at=datetime.utcnow()
    )
    db.add(note)
    db.commit()
    
    if body.send_email:
        # Construct email HTML
        html = f"""
        <html>
          <body style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
            <h2 style="color: #2563eb;">MediSense Notification Alert</h2>
            <p>Hi {user.name},</p>
            <div style="background-color: #f8fafc; padding: 12px; border-left: 4px solid #3b82f6; margin: 12px 0;">
              <p><strong>{body.title}</strong></p>
              <p>{body.message}</p>
            </div>
            <p>Visit your dashboard to manage reminders and logs.</p>
          </body>
        </html>
        """
        send_email(user.email, f"MediSense: {body.title}", html)
        
    return {"success": True, "id": note.id}
