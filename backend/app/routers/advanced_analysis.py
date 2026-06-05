"""Advanced Analysis Endpoint"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from app.database import get_db
from app.models import User, Notification
from app.auth.deps import get_current_user
from app.services.advanced_analysis_service import generate_comprehensive_analysis

router = APIRouter(prefix="/advanced", tags=["advanced-analysis"])


class AdvancedAnalysisRequest(BaseModel):
    text: str
    name: Optional[str] = "Advanced Analysis"


@router.post("/analyze")
def advanced_analysis(
    body: AdvancedAnalysisRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Perform advanced medical analysis with timeline and recommendations."""
    if not body.text.strip():
        raise HTTPException(status_code=400, detail="Analysis text is empty")
    
    try:
        analysis = generate_comprehensive_analysis(body.text, user=user)
        
        # Create notification
        interaction_count = len(analysis.get("interactions", []))
        med_count = len(analysis.get("medications", []))
        
        notification_type = "alert" if interaction_count > 0 else "info"
        
        db.add(Notification(
            user_id=user.id,
            title="Advanced Analysis Complete",
            message=f"{med_count} medications identified, {interaction_count} interactions detected. "
                    f"Health timeline generated with recommendations.",
            type=notification_type
        ))
        db.commit()
        
        return {
            "success": True,
            "analysis": analysis,
            "timestamp": datetime.utcnow().isoformat()
        }
    except Exception as e:
        print(f"Advanced analysis error: {e}")
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")
