from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from datetime import datetime, date, timedelta, time
from typing import List, Optional
from app.database import get_db
from app.models import User, MedicineReminder, DoseTracker, Notification
from app.auth.deps import get_current_user
from app.services.email_service import send_email

router = APIRouter(prefix="/reminders", tags=["reminders"])


class ReminderCreateBody(BaseModel):
    medicine_name: str
    dosage: str
    frequency: str
    time_slots: List[str]  # e.g. ["08:00", "20:00"]
    end_date_days: Optional[int] = 30


class DoseStatusUpdateBody(BaseModel):
    status: str  # taken, missed, pending


@router.get("")
def get_reminders(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    reminders = db.query(MedicineReminder).filter(MedicineReminder.user_id == user.id, MedicineReminder.active == True).all()
    return [
        {
            "id": r.id,
            "medicineName": r.medicine_name,
            "dosage": r.dosage,
            "frequency": r.frequency,
            "timeSlots": r.time_slots,
            "startDate": r.start_date.isoformat(),
            "endDate": r.end_date.isoformat() if r.end_date else None,
            "active": r.active
        } for r in reminders
    ]


@router.post("")
def create_reminder(body: ReminderCreateBody, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    start_dt = datetime.utcnow()
    end_dt = start_dt + timedelta(days=body.end_date_days)
    
    reminder = MedicineReminder(
        user_id=user.id,
        medicine_name=body.medicine_name,
        dosage=body.dosage,
        frequency=body.frequency,
        time_slots=body.time_slots,
        start_date=start_dt,
        end_date=end_dt,
        active=True
    )
    db.add(reminder)
    db.commit()
    db.refresh(reminder)

    # Pre-populate Dose Tracker for the next 7 days
    current_day = start_dt.date()
    for d_offset in range(7):
        target_date = current_day + timedelta(days=d_offset)
        for slot in body.time_slots:
            try:
                t_parts = [int(x) for x in slot.split(":")]
                scheduled_time = datetime.combine(target_date, time(t_parts[0], t_parts[1]))
                
                tracker = DoseTracker(
                    reminder_id=reminder.id,
                    user_id=user.id,
                    medicine_name=body.medicine_name,
                    scheduled_time=scheduled_time,
                    status="pending"
                )
                db.add(tracker)
            except Exception:
                pass
    
    db.add(Notification(
        user_id=user.id,
        title="Reminder Scheduled",
        message=f"Reminder scheduled for {body.medicine_name} ({body.dosage}) - {body.frequency}.",
        type="medicine"
    ))
    db.commit()
    return {"success": True, "id": reminder.id}


@router.delete("/{reminder_id}")
def delete_reminder(reminder_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rem = db.query(MedicineReminder).filter(MedicineReminder.id == reminder_id, MedicineReminder.user_id == user.id).first()
    if not rem:
        raise HTTPException(status_code=404, detail="Reminder not found")
    
    rem.active = False
    # Clean future pending trackers
    db.query(DoseTracker).filter(
        DoseTracker.reminder_id == reminder_id, 
        DoseTracker.status == "pending",
        DoseTracker.scheduled_time >= datetime.utcnow()
    ).delete()
    
    db.commit()
    return {"success": True}


@router.get("/tracker")
def get_tracker(date_str: Optional[str] = None, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Returns dose tracker items for a specific date (YYYY-MM-DD), default is today."""
    if date_str:
        try:
            target_date = datetime.strptime(date_str, "%Y-%m-%d").date()
        except ValueError:
            target_date = date.today()
    else:
        target_date = date.today()
        
    start_dt = datetime.combine(target_date, time.min)
    end_dt = datetime.combine(target_date, time.max)
    
    # Query trackers in range
    doses = db.query(DoseTracker).filter(
        DoseTracker.user_id == user.id,
        DoseTracker.scheduled_time >= start_dt,
        DoseTracker.scheduled_time <= end_dt
    ).order_by(DoseTracker.scheduled_time.asc()).all()

    # If no trackers exist, check if there are active reminders and create them dynamically for today
    if not doses and target_date == date.today():
        active_rems = db.query(MedicineReminder).filter(
            MedicineReminder.user_id == user.id,
            MedicineReminder.active == True
        ).all()
        for rem in active_rems:
            for slot in rem.time_slots:
                try:
                    t_parts = [int(x) for x in slot.split(":")]
                    scheduled_time = datetime.combine(target_date, time(t_parts[0], t_parts[1]))
                    # Check if already exists
                    exists = db.query(DoseTracker).filter(
                        DoseTracker.reminder_id == rem.id,
                        DoseTracker.scheduled_time == scheduled_time
                    ).first()
                    if not exists:
                        tracker = DoseTracker(
                            reminder_id=rem.id,
                            user_id=user.id,
                            medicine_name=rem.medicine_name,
                            scheduled_time=scheduled_time,
                            status="pending"
                        )
                        db.add(tracker)
                except Exception:
                    pass
        db.commit()
        # Query again
        doses = db.query(DoseTracker).filter(
            DoseTracker.user_id == user.id,
            DoseTracker.scheduled_time >= start_dt,
            DoseTracker.scheduled_time <= end_dt
        ).order_by(DoseTracker.scheduled_time.asc()).all()

    return [
        {
            "id": d.id,
            "reminderId": d.reminder_id,
            "medicineName": d.medicine_name,
            "scheduledTime": d.scheduled_time.isoformat(),
            "takenTime": d.taken_time.isoformat() if d.taken_time else None,
            "status": d.status
        } for d in doses
    ]


@router.post("/tracker/{dose_id}/status")
def update_dose_status(dose_id: int, body: DoseStatusUpdateBody, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    dose = db.query(DoseTracker).filter(DoseTracker.id == dose_id, DoseTracker.user_id == user.id).first()
    if not dose:
        raise HTTPException(status_code=404, detail="Dose tracker item not found")
        
    dose.status = body.status
    if body.status == "taken":
        dose.taken_time = datetime.utcnow()
    else:
        dose.taken_time = None
        
    db.commit()
    
    # Calculate adherence rate of user
    total = db.query(DoseTracker).filter(DoseTracker.user_id == user.id, DoseTracker.status != "pending").count()
    taken = db.query(DoseTracker).filter(DoseTracker.user_id == user.id, DoseTracker.status == "taken").count()
    
    adherence_rate = 100
    if total > 0:
        adherence_rate = int((taken / total) * 100)
        
    return {"success": True, "adherenceRate": adherence_rate}
