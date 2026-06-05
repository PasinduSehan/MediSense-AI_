from fastapi import APIRouter, Depends
from app.auth.deps import require_admin
from app.models import User

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/stats")
def admin_stats(admin: User = Depends(require_admin)):
    return {
        "totalUsers": 1240,
        "activeToday": 186,
        "reportsProcessed": 8420,
        "aiCalls": 15600,
        "errorRate": 0.4,
    }
