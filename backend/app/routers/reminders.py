from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from datetime import datetime, date, timedelta, time, timezone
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
    time_slots: List[str]
    end_date_days: Optional[int] = 30
    notes: Optional[str] = None


class DoseStatusUpdateBody(BaseModel):
    status: str


@router.get("")
def get_reminders(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    reminders = db.query(MedicineReminder).filter(
        MedicineReminder.user_id == user.id,
        MedicineReminder.active == True
    ).all()
    
    result = []
    for r in reminders:
        # Calculate remaining days
        remaining_days = 0
        if r.end_date:
            remaining = (r.end_date.date() - date.today()).days
            remaining_days = max(0, remaining)
        
        result.append({
            "id": r.id,
            "medicineName": r.medicine_name,
            "dosage": r.dosage,
            "frequency": r.frequency,
            "timeSlots": r.time_slots,
            "startDate": r.start_date.isoformat() if r.start_date else None,
            "endDate": r.end_date.isoformat() if r.end_date else None,
            "remainingDays": remaining_days,
            "active": r.active,
            "notes": getattr(r, 'notes', None)
        })
    
    return result


@router.post("")
def create_reminder(
    body: ReminderCreateBody,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    start_dt = datetime.now(timezone.utc)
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

    # Pre-populate Dose Tracker for the next 30 days
    current_day = start_dt.date()
    doses_created = 0
    
    for d_offset in range(min(30, body.end_date_days)):
        target_date = current_day + timedelta(days=d_offset)
        for slot in body.time_slots:
            try:
                t_parts = [int(x) for x in slot.split(":")]
                scheduled_time = datetime.combine(
                    target_date,
                    time(t_parts[0], t_parts[1]),
                    tzinfo=timezone.utc
                )
                
                # Check if already exists
                exists = db.query(DoseTracker).filter(
                    DoseTracker.reminder_id == reminder.id,
                    DoseTracker.scheduled_time == scheduled_time
                ).first()
                
                if not exists:
                    tracker = DoseTracker(
                        reminder_id=reminder.id,
                        user_id=user.id,
                        medicine_name=body.medicine_name,
                        scheduled_time=scheduled_time,
                        status="pending"
                    )
                    db.add(tracker)
                    doses_created += 1
            except Exception as e:
                print(f"Error creating dose tracker: {e}")
                pass
    
    # Create notification
    db.add(Notification(
        user_id=user.id,
        title="Reminder Scheduled",
        message=f"Reminder set for {body.medicine_name} ({body.dosage}) - {body.frequency}. {doses_created} dose slots created.",
        type="medicine"
    ))
    
    db.commit()
    
    return {
        "success": True,
        "id": reminder.id,
        "dosesCreated": doses_created,
        "message": f"Reminder created successfully with {doses_created} scheduled doses"
    }


@router.delete("/{reminder_id}")
def delete_reminder(
    reminder_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    rem = db.query(MedicineReminder).filter(
        MedicineReminder.id == reminder_id,
        MedicineReminder.user_id == user.id
    ).first()
    
    if not rem:
        raise HTTPException(status_code=404, detail="Reminder not found")
    
    rem.active = False
    
    # Clean future pending trackers
    future_time = datetime.now(timezone.utc)
    db.query(DoseTracker).filter(
        DoseTracker.reminder_id == reminder_id,
        DoseTracker.status == "pending",
        DoseTracker.scheduled_time >= future_time
    ).delete()
    
    db.add(Notification(
        user_id=user.id,
        title="Reminder Deleted",
        message=f"Reminder for {rem.medicine_name} has been removed.",
        type="info"
    ))
    
    db.commit()
    return {"success": True}


@router.get("/tracker")
def get_tracker(
    date_str: Optional[str] = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if date_str:
        try:
            target_date = datetime.strptime(date_str, "%Y-%m-%d").date()
        except ValueError:
            target_date = date.today()
    else:
        target_date = date.today()
        
    start_dt = datetime.combine(target_date, time.min, tzinfo=timezone.utc)
    end_dt = datetime.combine(target_date, time.max, tzinfo=timezone.utc)
    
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
                    scheduled_time = datetime.combine(
                        target_date,
                        time(t_parts[0], t_parts[1]),
                        tzinfo=timezone.utc
                    )
                    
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
                except Exception as e:
                    print(f"Error creating dose tracker: {e}")
                    pass
        
        db.commit()
        
        # Query again
        doses = db.query(DoseTracker).filter(
            DoseTracker.user_id == user.id,
            DoseTracker.scheduled_time >= start_dt,
            DoseTracker.scheduled_time <= end_dt
        ).order_by(DoseTracker.scheduled_time.asc()).all()

    result = []
    for d in doses:
        result.append({
            "id": d.id,
            "reminderId": d.reminder_id,
            "medicineName": d.medicine_name,
            "scheduledTime": d.scheduled_time.isoformat() if d.scheduled_time else None,
            "takenTime": d.taken_time.isoformat() if d.taken_time else None,
            "status": d.status,
            "daysUntilDue": max(0, (d.scheduled_time.date() - date.today()).days) if d.scheduled_time else 0
        })
    
    return {
        "date": target_date.isoformat(),
        "doses": result,
        "summary": {
            "total": len(result),
            "taken": sum(1 for d in result if d["status"] == "taken"),
            "missed": sum(1 for d in result if d["status"] == "missed"),
            "pending": sum(1 for d in result if d["status"] == "pending")
        }
    }


@router.post("/tracker/{dose_id}/status")
def update_dose_status(
    dose_id: int,
    body: DoseStatusUpdateBody,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    dose = db.query(DoseTracker).filter(
        DoseTracker.id == dose_id,
        DoseTracker.user_id == user.id
    ).first()
    
    if not dose:
        raise HTTPException(status_code=404, detail="Dose tracker item not found")
    
    old_status = dose.status
    dose.status = body.status
    
    if body.status == "taken":
        dose.taken_time = datetime.now(timezone.utc)
    else:
        dose.taken_time = None
    
    db.commit()
    
    # Calculate adherence rate of user
    total = db.query(DoseTracker).filter(
        DoseTracker.user_id == user.id,
        DoseTracker.status != "pending"
    ).count()
    taken = db.query(DoseTracker).filter(
        DoseTracker.user_id == user.id,
        DoseTracker.status == "taken"
    ).count()
    
    adherence_rate = 100
    if total > 0:
        adherence_rate = int((taken / total) * 100)
    
    # Create notification for status change
    if old_status != body.status:
        status_label = "marked as taken" if body.status == "taken" else f"marked as {body.status}"
        db.add(Notification(
            user_id=user.id,
            title="Dose Updated",
            message=f"{dose.medicine_name} {status_label}. Adherence: {adherence_rate}%",
            type="info"
        ))
        db.commit()
    
    return {
        "success": True,
        "adherenceRate": adherence_rate,
        "totalDosesTracked": total,
        "dosesTaken": taken,
        "status": body.status
    }


@router.get("/stats")
def get_reminder_stats(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get comprehensive reminder and adherence statistics."""
    # Active reminders
    active_reminders = db.query(MedicineReminder).filter(
        MedicineReminder.user_id == user.id,
        MedicineReminder.active == True
    ).count()
    
    # Total doses
    total_doses = db.query(DoseTracker).filter(
        DoseTracker.user_id == user.id,
        DoseTracker.status != "pending"
    ).count()
    
    # Taken doses
    taken_doses = db.query(DoseTracker).filter(
        DoseTracker.user_id == user.id,
        DoseTracker.status == "taken"
    ).count()
    
    # Missed doses
    missed_doses = db.query(DoseTracker).filter(
        DoseTracker.user_id == user.id,
        DoseTracker.status == "missed"
    ).count()
    
    # Adherence rate
    adherence_rate = 100
    if total_doses > 0:
        adherence_rate = int((taken_doses / total_doses) * 100)
    
    # This week's data
    today = date.today()
    week_start = today - timedelta(days=today.weekday())
    week_end = week_start + timedelta(days=6)
    
    week_start_dt = datetime.combine(week_start, time.min, tzinfo=timezone.utc)
    week_end_dt = datetime.combine(week_end, time.max, tzinfo=timezone.utc)
    
    week_doses = db.query(DoseTracker).filter(
        DoseTracker.user_id == user.id,
        DoseTracker.scheduled_time >= week_start_dt,
        DoseTracker.scheduled_time <= week_end_dt
    ).all()
    
    week_taken = sum(1 for d in week_doses if d.status == "taken")
    week_missed = sum(1 for d in week_doses if d.status == "missed")
    
    return {
        "activeReminders": active_reminders,
        "totalDosesTracked": total_doses,
        "dosesTaken": taken_doses,
        "dosesMissed": missed_doses,
        "adherenceRate": adherence_rate,
        "thisWeek": {
            "doses": len(week_doses),
            "taken": week_taken,
            "missed": week_missed
        }
    }
