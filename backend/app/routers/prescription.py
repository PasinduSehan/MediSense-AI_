from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
from app.database import get_db
from app.models import User, Prescription, Notification, AuditLog
from app.auth.deps import get_current_user
from app.services.ai_service import parse_prescription_ai

router = APIRouter(prefix="/prescription", tags=["prescription"])


class ParseRequest(BaseModel):
    text: str
    name: Optional[str] = "Prescription"


class PrescriptionAnalytics(BaseModel):
    prescription_id: int
    event_type: str  # "view", "click", "print", "share"
    item_name: Optional[str] = None
    timestamp: Optional[str] = None


@router.post("/parse")
def parse_prescription(body: ParseRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not body.text.strip():
        raise HTTPException(status_code=400, detail="Prescription text is empty")

    # Run real AI prescription parser with enhanced interaction detection
    parsed = parse_prescription_ai(body.text, user=user)

    # Enhance interactions with better detection
    parsed_interactions = parsed.get("interactions", [])
    parsed_interactions = _enhance_interaction_analysis(parsed_interactions, parsed.get("medicines", []))

    # Save to database
    rx = Prescription(
        user_id=user.id,
        name=body.name or "Prescription Plan",
        medicines=parsed.get("medicines", []),
        instructions=parsed.get("medicines", [{}])[0].get("usageExplanation", "") if parsed.get("medicines") else "",
        safety_score=min(100, parsed.get("safetyScore", 100)),
        interactions=parsed_interactions
    )
    db.add(rx)
    
    # Save user notification
    db.add(Notification(
        user_id=user.id,
        title="Prescription Analyzed",
        message=f"Prescription parsing complete. Safety score: {rx.safety_score}/100. Medicines: {len(rx.medicines)}. Interactions: {len(parsed_interactions)}.",
        type="medicine"
    ))
    
    # Add audit log
    db.add(AuditLog(
        action="PRESCRIPTION_PARSED",
        user_email=user.email,
        meta={
            "safety_score": rx.safety_score,
            "medicine_count": len(rx.medicines),
            "interaction_count": len(parsed_interactions),
            "high_risk_interactions": sum(1 for i in parsed_interactions if i.get("severity") == "Severe")
        }
    ))
    db.commit()
    db.refresh(rx)

    return {
        "success": True,
        "id": rx.id,
        "name": rx.name,
        "medicines": rx.medicines,
        "schedule": parsed.get("schedule", []),
        "interactions": rx.interactions,
        "interactionCount": len(rx.interactions),
        "safetyScore": rx.safety_score,
        "original": rx.instructions,
        "createdAt": rx.created_at.isoformat()
    }


def _enhance_interaction_analysis(interactions: list, medicines: list) -> list:
    """Enhance interaction analysis with additional validation and severity scoring."""
    if not interactions:
        return []
    
    enhanced = []
    medicine_names = {m.get("name", "").lower(): m for m in medicines}
    
    for interaction in interactions:
        if isinstance(interaction, dict):
            # Enhance severity assessment
            severity = interaction.get("severity", "Mild").lower()
            mechanism = interaction.get("mechanism", "")
            
            # Re-assess severity based on mechanism
            if any(term in mechanism.lower() for term in ["bleeding", "hemorrhage", "severe", "life-threatening"]):
                severity = "Severe"
                interaction["emergency"] = True
            elif any(term in mechanism.lower() for term in ["major", "significant", "important"]):
                severity = "Moderate"
            
            interaction["severity"] = severity.capitalize()
            enhanced.append(interaction)
    
    return enhanced


@router.post("/analytics")
def track_prescription_analytics(
    analytics: PrescriptionAnalytics,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Track user interactions with prescription items for analytics."""
    rx = db.query(Prescription).filter(
        Prescription.id == analytics.prescription_id,
        Prescription.user_id == user.id
    ).first()
    
    if not rx:
        raise HTTPException(status_code=404, detail="Prescription not found")
    
    # Log the analytics event
    db.add(AuditLog(
        action=f"PRESCRIPTION_{analytics.event_type.upper()}",
        user_email=user.email,
        meta={
            "prescription_id": analytics.prescription_id,
            "prescription_name": rx.name,
            "item_name": analytics.item_name,
            "timestamp": analytics.timestamp
        }
    ))
    db.commit()
    
    return {"success": True, "recorded": True}


@router.get("/list")
def get_prescriptions(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rxs = db.query(Prescription).filter(Prescription.user_id == user.id).order_by(Prescription.created_at.desc()).all()
    return [
        {
            "id": rx.id,
            "name": rx.name,
            "medicines": rx.medicines,
            "instructions": rx.instructions,
            "safetyScore": rx.safety_score,
            "interactions": rx.interactions,
            "interactionCount": len(rx.interactions) if rx.interactions else 0,
            "hasHighRiskInteractions": any(
                i.get("severity") == "Severe" for i in (rx.interactions or [])
            ),
            "createdAt": rx.created_at.isoformat()
        } for rx in rxs
    ]


@router.get("/{rx_id}")
def get_prescription_detail(
    rx_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    rx = db.query(Prescription).filter(
        Prescription.id == rx_id,
        Prescription.user_id == user.id
    ).first()
    
    if not rx:
        raise HTTPException(status_code=404, detail="Prescription not found")
    
    # Log view event
    db.add(AuditLog(
        action="PRESCRIPTION_VIEWED",
        user_email=user.email,
        meta={"prescription_id": rx_id, "prescription_name": rx.name}
    ))
    db.commit()
    
    return {
        "id": rx.id,
        "name": rx.name,
        "medicines": rx.medicines,
        "instructions": rx.instructions,
        "safetyScore": rx.safety_score,
        "interactions": rx.interactions,
        "interactionCount": len(rx.interactions) if rx.interactions else 0,
        "hasHighRiskInteractions": any(
            i.get("severity") == "Severe" for i in (rx.interactions or [])
        ),
        "createdAt": rx.created_at.isoformat()
    }


@router.delete("/{rx_id}")
def delete_prescription(rx_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rx = db.query(Prescription).filter(Prescription.id == rx_id, Prescription.user_id == user.id).first()
    if not rx:
        raise HTTPException(status_code=404, detail="Prescription not found")
    
    db.add(AuditLog(
        action="PRESCRIPTION_DELETED",
        user_email=user.email,
        meta={"prescription_id": rx_id, "prescription_name": rx.name}
    ))
    db.delete(rx)
    db.commit()
    return {"success": True}
