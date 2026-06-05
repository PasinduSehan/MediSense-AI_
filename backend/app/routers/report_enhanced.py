"""Enhanced Medical Report Analysis with Advanced AI"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from app.database import get_db
from app.models import User, MedicalReport, Notification
from app.auth.deps import get_current_user
from app.services.ai_service import simplify_report_ai, categorize_document_ai
from app.services.enhanced_ai_service import (
    detect_diseases_advanced,
    check_interactions_advanced,
    analyze_metrics_advanced,
    generate_ai_recommendations
)
from app.services.email_service import send_ai_report_summary_email

router = APIRouter(prefix="/report", tags=["report"])


class EnhancedSimplifyRequest(BaseModel):
    text: str
    name: Optional[str] = "Medical Report"


def _validate_and_enhance_analysis(analysis: dict) -> dict:
    """Validate and enhance the AI analysis output."""
    if not analysis:
        analysis = {}
    
    analysis["summary"] = analysis.get("summary", "").strip()[:1000]
    analysis["risk_level"] = analysis.get("risk_level", "low").lower()
    if analysis["risk_level"] not in ["low", "moderate", "high"]:
        analysis["risk_level"] = "low"
    
    if not isinstance(analysis.get("detected_conditions"), list):
        analysis["detected_conditions"] = []
    if not isinstance(analysis.get("medicines"), list):
        analysis["medicines"] = []
    if not isinstance(analysis.get("recommendations"), list):
        analysis["recommendations"] = []
    
    if not isinstance(analysis.get("metrics"), dict):
        analysis["metrics"] = {}
    
    analysis["detected_conditions"] = analysis["detected_conditions"][:10]
    analysis["medicines"] = analysis["medicines"][:10]
    analysis["recommendations"] = analysis["recommendations"][:10]
    
    return analysis


@router.post("/simplify-enhanced")
def simplify_report_enhanced(
    body: EnhancedSimplifyRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Enhanced report simplification with advanced disease detection."""
    if not body.text.strip():
        raise HTTPException(status_code=400, detail="Report text is empty")
    
    # Step 1: Get base AI analysis
    analysis = simplify_report_ai(body.text, user=user)
    analysis = _validate_and_enhance_analysis(analysis)
    
    # Step 2: Advanced disease detection
    disease_analysis = detect_diseases_advanced(body.text, analysis.get("metrics", {}))
    analysis["advanced_conditions"] = disease_analysis["detected_conditions"]
    analysis["disease_risk_score"] = disease_analysis["overall_risk_score"]
    
    # Step 3: Advanced metrics analysis
    metrics_analysis = analyze_metrics_advanced(analysis.get("metrics", {}))
    analysis["metrics_analysis"] = metrics_analysis
    analysis["health_score"] = metrics_analysis.get("health_score", 80)
    
    # Step 4: Generate AI recommendations
    recommendations = generate_ai_recommendations(
        body.text,
        analysis.get("metrics", {}),
        disease_analysis["detected_conditions"]
    )
    analysis["ai_recommendations"] = recommendations
    
    # Categorize
    doc_info = categorize_document_ai(body.text, user=user)
    
    # Save to database
    report = MedicalReport(
        user_id=user.id,
        name=body.name or f"Analysis - {datetime.utcnow().strftime('%b %d, %Y')}",
        report_type=doc_info.get("category", "other"),
        original_text=body.text,
        simplified_text=analysis.get("summary", ""),
        simplified_json=analysis,
        risk_level=analysis.get("risk_level", "low"),
        detected_conditions=analysis.get("detected_conditions", []),
        medicines=analysis.get("medicines", []),
        recommendations=analysis.get("recommendations", []),
        metrics=analysis.get("metrics", {}),
        favorite=False
    )
    db.add(report)
    
    # Create notification
    notification_type = "alert" if analysis["risk_level"] == "high" else (
        "warning" if analysis["risk_level"] == "moderate" else "info"
    )
    db.add(Notification(
        user_id=user.id,
        title="Health Report Analyzed",
        message=f"Report '{report.name}' analyzed. Risk level: {analysis['risk_level'].upper()}. "
                f"Health Score: {analysis.get('health_score', 'N/A')}/100",
        type=notification_type
    ))
    
    db.commit()
    db.refresh(report)
    
    # Send email
    email_settings = user.notification_settings or {"email": True}
    if email_settings.get("email", True):
        try:
            send_ai_report_summary_email(
                user.email,
                report.name,
                analysis.get("summary", ""),
                analysis.get("risk_level", "low")
            )
        except Exception as e:
            print(f"Email sending failed: {e}")
    
    return {
        "success": True,
        "original": analysis.get("summary", ""),
        "simplified": {
            "summary": analysis.get("summary", ""),
            "sections": analysis.get("sections", []),
            "medicines": analysis.get("medicines", []),
            "recommendations": analysis.get("recommendations", []),
            "advanced_findings": {
                "detected_conditions": analysis.get("advanced_conditions", []),
                "disease_risk_score": analysis.get("disease_risk_score", 0),
                "health_score": analysis.get("health_score", 80),
                "metrics_analysis": analysis.get("metrics_analysis", {}),
                "ai_recommendations": analysis.get("ai_recommendations", {})
            }
        },
        "risk_level": analysis.get("risk_level", "low")
    }


@router.get("/analysis/{report_id}")
def get_detailed_analysis(
    report_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get detailed analysis including advanced findings."""
    report = db.query(MedicalReport).filter(
        MedicalReport.id == report_id,
        MedicalReport.user_id == user.id
    ).first()
    
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    analysis_data = report.simplified_json or {}
    
    return {
        "id": report.id,
        "name": report.name,
        "base_analysis": {
            "summary": analysis_data.get("summary", ""),
            "sections": analysis_data.get("sections", []),
            "medicines": analysis_data.get("medicines", []),
            "recommendations": analysis_data.get("recommendations", [])
        },
        "advanced_findings": {
            "detected_conditions": analysis_data.get("advanced_conditions", []),
            "disease_risk_score": analysis_data.get("disease_risk_score", 0),
            "health_score": analysis_data.get("health_score", 80),
            "metrics_analysis": analysis_data.get("metrics_analysis", {}),
            "ai_recommendations": analysis_data.get("ai_recommendations", {}),
            "risk_level": analysis_data.get("risk_level", "low")
        },
        "created_at": report.created_at.isoformat()
    }
