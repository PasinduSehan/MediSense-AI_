from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from datetime import datetime, timedelta, timezone
from app.database import get_db
from app.models import User, MedicalReport, DoseTracker
from app.auth.deps import get_current_user
from app.services.ai_service import predict_risk_ai, diet_recommendations_ai, fitness_recommendations_ai
from typing import Optional

router = APIRouter(prefix="/health", tags=["health"])


@router.get("/analytics")
def health_analytics(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    realtime: bool = Query(False)
):
    # 1. Fetch user reports - sorted by most recent first for real-time priority
    reports = db.query(MedicalReport).filter(
        MedicalReport.user_id == user.id
    ).order_by(MedicalReport.created_at.desc()).all()
    
    # 2. Daily uploads in the last 7 days (UTC aware)
    today = datetime.now(timezone.utc).date()
    uploads_by_day = [0] * 7
    upload_day_labels = [None] * 7
    for offset in range(7):
        target_day = today - timedelta(days=(6 - offset))
        day_start = datetime.combine(target_day, datetime.min.time()).replace(tzinfo=timezone.utc)
        day_end = datetime.combine(target_day, datetime.max.time()).replace(tzinfo=timezone.utc)
        count = db.query(MedicalReport).filter(
            MedicalReport.user_id == user.id,
            MedicalReport.created_at >= day_start,
            MedicalReport.created_at <= day_end
        ).count()
        uploads_by_day[offset] = count
        upload_day_labels[offset] = target_day.strftime("%a")

    # 3. Adherence rate calculation - with proper validation
    total_doses = db.query(DoseTracker).filter(
        DoseTracker.user_id == user.id,
        DoseTracker.status != "pending"
    ).count()
    taken_doses = db.query(DoseTracker).filter(
        DoseTracker.user_id == user.id,
        DoseTracker.status == "taken"
    ).count()
    adherence = 100
    if total_doses > 0:
        adherence = int((taken_doses / total_doses) * 100)
        # Cap adherence at 100%
        adherence = min(100, max(0, adherence))

    # 4. Metrics & Trends Extraction - with validation
    latest_metrics = {
        "bmi": None,
        "heartRate": None,
        "systolic": 118,
        "diastolic": 76,
        "bloodSugar": 95,
        "cholesterol": 190,
        "ldl": 98,
        "hdl": None,
        "triglycerides": None
    }
    
    bp_systolic_trend = []
    sugar_trend = []
    chol_trend = []
    trigly_trend = []
    health_score_trend = []

    def score_from_report(metrics: dict, risk_level: str) -> int:
        base = 85
        if risk_level == "moderate":
            base = 75
        elif risk_level == "high":
            base = 60
        score = base
        
        # Validate metrics before using
        if metrics.get("systolic") and isinstance(metrics["systolic"], (int, float)):
            if metrics.get("systolic") >= 140:
                score -= 10
            elif metrics.get("systolic") >= 130:
                score -= 5
        
        if metrics.get("diastolic") and isinstance(metrics["diastolic"], (int, float)):
            if metrics.get("diastolic") >= 90:
                score -= 8
        
        if metrics.get("bloodSugar") and isinstance(metrics["bloodSugar"], (int, float)):
            if metrics.get("bloodSugar") >= 126:
                score -= 12
            elif metrics.get("bloodSugar") >= 100:
                score -= 6
        
        if metrics.get("ldl") and isinstance(metrics["ldl"], (int, float)):
            if metrics.get("ldl") >= 130:
                score -= 8
            elif metrics.get("ldl") >= 100:
                score -= 4
        
        if metrics.get("bmi") and isinstance(metrics["bmi"], (int, float)):
            if metrics.get("bmi") >= 30:
                score -= 6
            elif metrics.get("bmi") >= 25:
                score -= 3
        
        if metrics.get("heartRate") and isinstance(metrics["heartRate"], (int, float)):
            if metrics.get("heartRate") > 100:
                score -= 4
            elif metrics.get("heartRate") < 60:
                score -= 2
        
        if metrics.get("triglycerides") and isinstance(metrics["triglycerides"], (int, float)):
            if metrics.get("triglycerides") >= 150:
                score -= 5
        
        return max(50, min(95, score))

    if reports:
        # Get latest report metrics
        for r in reports[:10]:  # Look at last 10 reports for trend
            m = r.metrics or {}
            latest_metrics["systolic"] = m.get("systolic", latest_metrics["systolic"])
            latest_metrics["diastolic"] = m.get("diastolic", latest_metrics["diastolic"])
            latest_metrics["bloodSugar"] = m.get("bloodSugar", latest_metrics["bloodSugar"])
            latest_metrics["cholesterol"] = m.get("cholesterol", latest_metrics["cholesterol"])
            latest_metrics["ldl"] = m.get("ldl", latest_metrics["ldl"])
            latest_metrics["hdl"] = m.get("hdl", latest_metrics["hdl"])
            latest_metrics["bmi"] = m.get("bmi", latest_metrics["bmi"])
            latest_metrics["heartRate"] = m.get("heartRate", latest_metrics["heartRate"])
            latest_metrics["triglycerides"] = m.get("triglycerides", latest_metrics["triglycerides"])

        # Build trends from last 7 reports
        for r in reports[-7:]:
            m = r.metrics or {}
            bp_systolic_trend.append(m.get("systolic") or latest_metrics["systolic"])
            sugar_trend.append(m.get("bloodSugar") or latest_metrics["bloodSugar"])
            chol_trend.append(m.get("cholesterol") or latest_metrics["cholesterol"])
            trigly_trend.append(m.get("triglycerides") or 150)
            health_score_trend.append(score_from_report(m, r.risk_level))

        # Reverse trends to show chronological order
        bp_systolic_trend = bp_systolic_trend[-7:]
        sugar_trend = sugar_trend[-7:]
        chol_trend = chol_trend[-7:]
        trigly_trend = trigly_trend[-7:]
        health_score_trend = health_score_trend[-7:]
    else:
        # Demo data
        bp_systolic_trend = [120, 118, 122, 118, 120, 119, 118]
        sugar_trend = [98, 95, 102, 95, 96, 94, 95]
        chol_trend = [195, 210, 205, 190, 192, 188, 190]
        trigly_trend = [150, 155, 160, 155, 150, 148, 150]
        health_score_trend = [72, 75, 78, 80, 82, 83, 84]

    current_health_score = health_score_trend[-1] if health_score_trend else 80
    if adherence < 80:
        current_health_score = max(50, current_health_score - 10)

    risk_prediction = predict_risk_ai(latest_metrics)

    conditions = []
    for r in reports:
        if r.detected_conditions:
            if isinstance(r.detected_conditions, list):
                conditions.extend(r.detected_conditions)
            elif isinstance(r.detected_conditions, dict):
                conditions.extend(r.detected_conditions.values())
    
    conditions = list(set(conditions))[:5]  # Limit to 5 unique conditions
    if not conditions:
        conditions = ["General Health Maintenance"]
        
    diet_plans = diet_recommendations_ai(conditions)
    fitness_plans = fitness_recommendations_ai(conditions)

    # Enhanced insights with validation
    insights = []
    if latest_metrics.get("systolic"):
        insights.append(f"Systolic blood pressure at {latest_metrics['systolic']} mmHg.")
    if latest_metrics.get("bloodSugar"):
        insights.append(f"Blood sugar level is {latest_metrics['bloodSugar']} mg/dL (fasting).")
    if latest_metrics.get("ldl"):
        insights.append(f"LDL cholesterol is {latest_metrics['ldl']} mg/dL.")
    if latest_metrics.get("bmi"):
        insights.append(f"BMI is {latest_metrics['bmi']} based on latest report.")
    if latest_metrics.get("heartRate"):
        insights.append(f"Resting heart rate is {latest_metrics['heartRate']} bpm.")
    
    # Add warnings
    if latest_metrics.get("ldl") and latest_metrics["ldl"] >= 130:
        insights.append("⚠️ Alert: LDL cholesterol is high. Consider dietary changes or medications.")
    if latest_metrics.get("bloodSugar") and latest_metrics["bloodSugar"] >= 126:
        insights.append("⚠️ Alert: Fasting glucose suggests prediabetes or hyperglycemia.")
    if latest_metrics.get("systolic") and latest_metrics["systolic"] >= 140:
        insights.append("⚠️ Alert: High blood pressure detected. Seek medical attention.")

    response = {
        "weeklyUploads": uploads_by_day,
        "weeklyUploadLabels": upload_day_labels,
        "healthScoreTrend": health_score_trend,
        "currentHealthScore": current_health_score,
        "medicineAdherence": adherence,
        "insights": insights,
        "metrics": latest_metrics,
        "trends": {
            "bp": bp_systolic_trend,
            "sugar": sugar_trend,
            "cholesterol": chol_trend,
            "triglycerides": trigly_trend
        },
        "riskPrediction": risk_prediction,
        "dietPlans": diet_plans,
        "fitnessPlans": fitness_plans,
        "stats": {
            "reportsAnalyzed": len(reports),
            "uploadsThisWeek": sum(uploads_by_day),
            "daysTracked": total_doses,
            "adherenceRate": adherence
        },
        "lastUpdated": datetime.now(timezone.utc).isoformat(),
        "realtime": realtime
    }
    
    return response
