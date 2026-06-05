from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from app.database import get_db
from app.models import User, MedicalReport, Notification, AuditLog
from app.auth.deps import get_current_user
from app.services.ai_service import simplify_report_ai, categorize_document_ai
from app.services.email_service import send_ai_report_summary_email

router = APIRouter(prefix="/report", tags=["report"])


class SimplifyRequest(BaseModel):
    text: str
    name: Optional[str] = "Medical Report"


@router.post("/simplify")
def simplify_report(body: SimplifyRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not body.text.strip():
        raise HTTPException(status_code=400, detail="Report text is empty")

    # Run real AI Simplifier with enhanced processing
    analysis = simplify_report_ai(body.text, user=user)
    
    # Categorize and tag
    doc_info = categorize_document_ai(body.text, user=user)

    # Validate and clean analysis data
    analysis = _validate_and_enhance_analysis(analysis)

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
    
    # Create notification based on risk level
    notification_type = "alert" if report.risk_level == "high" else ("warning" if report.risk_level == "moderate" else "info")
    db.add(Notification(
        user_id=user.id,
        title="Health Report Processed",
        message=f"Report '{report.name}' analyzed. Risk level: {report.risk_level.upper()}. Conditions: {', '.join(report.detected_conditions[:2]) if report.detected_conditions else 'None detected'}.",
        type=notification_type
    ))
    
    # Add audit log with enhanced metadata
    db.add(AuditLog(
        action="REPORT_ANALYZED",
        user_email=user.email,
        meta={
            "report_name": report.name,
            "report_type": report.report_type,
            "risk_level": report.risk_level,
            "conditions_detected": len(report.detected_conditions),
            "medicines_found": len(report.medicines),
            "text_length": len(body.text)
        }
    ))
    db.commit()
    db.refresh(report)

    # Send email notification if enabled
    email_settings = user.notification_settings or {"email": True}
    if email_settings.get("email", True):
        try:
            send_ai_report_summary_email(user.email, report.name, report.simplified_text, report.risk_level)
        except Exception as e:
            print(f"Email notification failed: {e}")

    return {
        "success": True,
        "id": report.id,
        "name": report.name,
        "reportType": report.report_type,
        "simplified": analysis,
        "riskLevel": report.risk_level,
        "conditionsDetected": report.detected_conditions,
        "medicinesFound": report.medicines,
        "createdAt": report.created_at.isoformat()
    }


def _validate_and_enhance_analysis(analysis: dict) -> dict:
    """Validate and enhance the AI analysis output."""
    # Ensure required fields exist
    if not analysis:
        analysis = {}
    
    # Validate and sanitize
    analysis["summary"] = analysis.get("summary", "").strip()[:1000]
    analysis["risk_level"] = analysis.get("risk_level", "low").lower()
    if analysis["risk_level"] not in ["low", "moderate", "high"]:
        analysis["risk_level"] = "low"
    
    # Ensure lists exist
    if not isinstance(analysis.get("detected_conditions"), list):
        analysis["detected_conditions"] = []
    if not isinstance(analysis.get("medicines"), list):
        analysis["medicines"] = []
    if not isinstance(analysis.get("recommendations"), list):
        analysis["recommendations"] = []
    
    # Ensure metrics is dict
    if not isinstance(analysis.get("metrics"), dict):
        analysis["metrics"] = {}

    # Ensure sections exist
    if not isinstance(analysis.get("sections"), list):
        analysis["sections"] = []
    if not analysis.get("summary"):
        analysis["summary"] = "Medical report analyzed. Review the detailed sections below."

    # Limit arrays
    analysis["detected_conditions"] = analysis["detected_conditions"][:10]
    analysis["medicines"] = analysis["medicines"][:10]
    analysis["recommendations"] = analysis["recommendations"][:10]
    
    return analysis


@router.get("/list")
def get_reports(
    query: Optional[str] = None,
    report_type: Optional[str] = None,
    risk_level: Optional[str] = None,
    favorite: Optional[bool] = None,
    limit: int = 50,
    offset: int = 0,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    q = db.query(MedicalReport).filter(MedicalReport.user_id == user.id)
    
    if query:
        q = q.filter(
            (MedicalReport.name.ilike(f"%{query}%")) | 
            (MedicalReport.original_text.ilike(f"%{query}%")) |
            (MedicalReport.simplified_text.ilike(f"%{query}%"))
        )
    if report_type:
        q = q.filter(MedicalReport.report_type == report_type)
    if risk_level:
        risk_level = risk_level.lower()
        q = q.filter(MedicalReport.risk_level == risk_level)
    if favorite is not None:
        q = q.filter(MedicalReport.favorite == favorite)
    
    # Count total
    total = q.count()
    
    # Apply pagination
    reports = q.order_by(MedicalReport.created_at.desc()).limit(limit).offset(offset).all()
    
    return {
        "total": total,
        "limit": limit,
        "offset": offset,
        "reports": [
            {
                "id": r.id,
                "name": r.name,
                "reportType": r.report_type,
                "simplified": r.simplified_json,
                "summary": r.simplified_text,
                "originalText": r.original_text,
                "riskLevel": r.risk_level,
                "detectedConditions": r.detected_conditions or [],
                "medicines": r.medicines or [],
                "recommendations": r.recommendations or [],
                "metrics": r.metrics or {},
                "favorite": r.favorite,
                "createdAt": r.created_at.isoformat()
            } for r in reports
        ]
    }


@router.get("/{report_id}")
def get_report_detail(report_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    r = db.query(MedicalReport).filter(MedicalReport.id == report_id, MedicalReport.user_id == user.id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Medical report not found")
    
    # Log view
    db.add(AuditLog(
        action="REPORT_VIEWED",
        user_email=user.email,
        meta={"report_id": report_id, "report_name": r.name}
    ))
    db.commit()
    
    return {
        "id": r.id,
        "name": r.name,
        "reportType": r.report_type,
        "simplified": r.simplified_json,
        "summary": r.simplified_text,
        "riskLevel": r.risk_level,
        "detectedConditions": r.detected_conditions or [],
        "medicines": r.medicines or [],
        "recommendations": r.recommendations or [],
        "metrics": r.metrics or {},
        "favorite": r.favorite,
        "originalText": r.original_text,
        "createdAt": r.created_at.isoformat()
    }


@router.post("/{report_id}/favorite")
def toggle_report_favorite(report_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    r = db.query(MedicalReport).filter(MedicalReport.id == report_id, MedicalReport.user_id == user.id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Medical report not found")
    
    r.favorite = not r.favorite
    db.add(AuditLog(
        action="REPORT_FAVORITED" if r.favorite else "REPORT_UNFAVORITED",
        user_email=user.email,
        meta={"report_id": report_id}
    ))
    db.commit()
    return {"success": True, "favorite": r.favorite}


@router.delete("/{report_id}")
def delete_report(report_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    r = db.query(MedicalReport).filter(MedicalReport.id == report_id, MedicalReport.user_id == user.id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Medical report not found")
    
    db.add(AuditLog(
        action="REPORT_DELETED",
        user_email=user.email,
        meta={"report_id": report_id, "report_name": r.name}
    ))
    db.delete(r)
    db.commit()
    return {"success": True}
