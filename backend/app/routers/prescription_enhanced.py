"""Enhanced Prescription Analysis with Advanced Drug Interactions"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from app.database import get_db
from app.models import User, Prescription, Notification
from app.auth.deps import get_current_user
from app.services.ai_service import parse_prescription_ai, check_interactions_ai
from app.services.enhanced_ai_service import check_interactions_advanced

router = APIRouter(prefix="/prescription", tags=["prescription"])


class EnhancedPrescriptionRequest(BaseModel):
    text: str
    name: Optional[str] = "Prescription"


class SafetyCheckRequest(BaseModel):
    medicines: List[str]


@router.post("/parse-enhanced")
def parse_prescription_enhanced(
    body: EnhancedPrescriptionRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Enhanced prescription parsing with comprehensive safety analysis."""
    if not body.text.strip():
        raise HTTPException(status_code=400, detail="Prescription text is empty")
    
    # Step 1: Base prescription parsing
    parsed = parse_prescription_ai(body.text, user=user)
    
    # Step 2: Extract medicine names for advanced checking
    medicine_names = [med.get("name", "") for med in parsed.get("medicines", [])]
    
    # Step 3: Advanced drug interaction analysis
    advanced_interactions = check_interactions_advanced(medicine_names)
    
    # Step 4: Enhanced safety scoring
    base_safety = parsed.get("safetyScore", 85)
    interaction_penalty = (
        advanced_interactions.get("severe_interactions", 0) * 15 +
        advanced_interactions.get("moderate_interactions", 0) * 5
    )
    enhanced_safety_score = max(0, base_safety - interaction_penalty)
    
    # Determine urgency
    urgency = "critical" if advanced_interactions["severe_interactions"] > 0 else (
        "high" if advanced_interactions["moderate_interactions"] > 2 else "normal"
    )
    
    # Save prescription
    prescription = Prescription(
        user_id=user.id,
        name=body.name,
        medicine_list=medicine_names,
        parsed_json=parsed,
        safety_score=enhanced_safety_score,
        interaction_count=len(advanced_interactions.get("interactions", []))
    )
    db.add(prescription)
    
    # Create notification if there are severe interactions
    if urgency == "critical":
        db.add(Notification(
            user_id=user.id,
            title="⚠️ Critical Drug Interaction Alert",
            message=f"Your prescription has {advanced_interactions['severe_interactions']} "
                    f"severe drug interaction(s). Please review immediately.",
            type="alert"
        ))
    elif urgency == "high":
        db.add(Notification(
            user_id=user.id,
            title="Drug Interaction Warning",
            message=f"Your prescription has {advanced_interactions['moderate_interactions']} "
                    f"moderate drug interaction(s). Review with your pharmacist.",
            type="warning"
        ))
    
    db.commit()
    db.refresh(prescription)
    
    return {
        "success": True,
        "prescription_id": prescription.id,
        "medicines": parsed.get("medicines", []),
        "schedule": parsed.get("schedule", []),
        "base_interactions": parsed.get("interactions", []),
        "advanced_analysis": {
            "interactions": advanced_interactions.get("interactions", []),
            "severe_interactions": advanced_interactions.get("severe_interactions", 0),
            "moderate_interactions": advanced_interactions.get("moderate_interactions", 0),
            "safety_score": enhanced_safety_score,
            "requires_review": advanced_interactions.get("requires_review", False),
            "urgency": urgency
        }
    }


@router.post("/safety-check")
def check_prescription_safety(
    body: SafetyCheckRequest,
    user: User = Depends(get_current_user)
):
    """Real-time safety check for medicine combinations."""
    if not body.medicines:
        raise HTTPException(status_code=400, detail="Medicine list is empty")
    
    # Get advanced interaction analysis
    analysis = check_interactions_advanced(body.medicines)
    
    # Calculate risk level
    if analysis["severe_interactions"] > 0:
        risk_level = "critical"
        recommendation = "⚠️ CRITICAL: Severe interactions detected. Consult healthcare provider immediately."
    elif analysis["moderate_interactions"] > 2:
        risk_level = "high"
        recommendation = "⚠️ Multiple moderate interactions. Discuss with your pharmacist."
    elif analysis["moderate_interactions"] > 0:
        risk_level = "moderate"
        recommendation = "⚠️ Some interactions detected. Monitor for side effects."
    else:
        risk_level = "low"
        recommendation = "✓ No major interactions detected."
    
    return {
        "medicines": body.medicines,
        "risk_level": risk_level,
        "recommendation": recommendation,
        "interactions": analysis.get("interactions", []),
        "severe_interactions": analysis.get("severe_interactions", 0),
        "moderate_interactions": analysis.get("moderate_interactions", 0),
        "safety_score": analysis.get("safety_score", 100),
        "requires_professional_review": analysis.get("requires_review", False)
    }


@router.get("/check/{prescription_id}")
def get_prescription_safety(
    prescription_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get safety analysis for a saved prescription."""
    prescription = db.query(Prescription).filter(
        Prescription.id == prescription_id,
        Prescription.user_id == user.id
    ).first()
    
    if not prescription:
        raise HTTPException(status_code=404, detail="Prescription not found")
    
    # Re-analyze with enhanced system
    analysis = check_interactions_advanced(prescription.medicine_list or [])
    
    return {
        "prescription_id": prescription.id,
        "medicines": prescription.medicine_list or [],
        "analysis": analysis,
        "recommendations": _generate_safety_recommendations(analysis),
        "last_updated": prescription.created_at.isoformat()
    }


def _generate_safety_recommendations(analysis: dict) -> list:
    """Generate safety recommendations based on analysis."""
    recommendations = []
    
    if analysis.get("severe_interactions", 0) > 0:
        recommendations.append("Consult with healthcare provider immediately about severe interactions")
    
    if analysis.get("moderate_interactions", 0) > 0:
        recommendations.append("Discuss moderate interactions with pharmacist")
    
    if analysis.get("interactions"):
        recommendations.append("Keep updated list of all medications")
        recommendations.append("Report any unusual symptoms immediately")
    
    if analysis.get("safety_score", 100) < 50:
        recommendations.append("Consider alternative medication options")
    
    return recommendations or ["Continue monitoring your medications"]
