from pydantic import BaseModel
from typing import Optional
from fastapi import APIRouter, Depends
from app.auth.deps import get_current_user
from app.models import User
from app.services.ai_service import symptom_check_ai, explain_report_voice_ai
from app.services.pharmacy_service import search_pharmacies, get_nearby_medical_facilities

router = APIRouter(prefix="/ai", tags=["ai"])


class SymptomBody(BaseModel):
    symptoms: str


class VoiceBody(BaseModel):
    text: str


@router.post("/symptom-check")
def symptom_check(body: SymptomBody, user: User = Depends(get_current_user)):
    analysis = symptom_check_ai(body.symptoms, user=user)
    return {
        "success": True,
        "assessment": analysis.get("assessment", ""),
        "urgency": analysis.get("urgency", "low"),
        "recommendations": analysis.get("recommendations", []),
        "probability": analysis.get("probability", ""),
        "specialist": analysis.get("specialist", "General Practitioner"),
        "severity": analysis.get("severity", "Mild"),
        "nextSteps": analysis.get("nextSteps", "")
    }


@router.post("/voice-explain")
def voice_explain(body: VoiceBody, user: User = Depends(get_current_user)):
    script = explain_report_voice_ai(body.text, user=user)
    return {
        "success": True,
        "script": script
    }


@router.get("/pharmacies")
def get_pharmacies(medicine: Optional[str] = None, user: User = Depends(get_current_user)):
    results = search_pharmacies(medicine)
    return {
        "success": True,
        "pharmacies": results
    }


@router.get("/medical-facilities")
def get_facilities(user: User = Depends(get_current_user)):
    facilities = get_nearby_medical_facilities()
    return {
        "success": True,
        "facilities": facilities
    }
