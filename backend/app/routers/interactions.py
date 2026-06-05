from fastapi import APIRouter, Depends
from app.schemas import MedicinesRequest, InteractionsResponse
from app.models import User
from app.auth.deps import get_current_user
from app.services.ai_service import check_interactions_ai

router = APIRouter(prefix="/interactions", tags=["interactions"])


@router.post("/check", response_model=InteractionsResponse)
async def check_interactions(body: MedicinesRequest, user: User = Depends(get_current_user)):
    interactions = check_interactions_ai(body.medicines, user=user)
    return InteractionsResponse(success=True, interactions=interactions)
