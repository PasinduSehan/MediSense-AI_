from pydantic import BaseModel, Field
from typing import Any, Optional


class TextRequest(BaseModel):
    text: str


class ChatRequest(BaseModel):
    message: str
    context: dict[str, Any] = Field(default_factory=dict)


class MedicinesRequest(BaseModel):
    medicines: list[str]


class ScanResponse(BaseModel):
    success: bool
    text: str
    confidence: float
    filename: Optional[str] = None
    filePath: Optional[str] = None
    uploadedAt: Optional[str] = None


class SimplifyResponse(BaseModel):
    success: bool
    simplified: dict
    original: str


class PrescriptionResponse(BaseModel):
    success: bool
    medicines: list[dict]
    schedule: list[dict]
    interactions: list[dict]
    safetyScore: int
    original: str


class InteractionsResponse(BaseModel):
    success: bool
    interactions: list[dict]


class ChatResponse(BaseModel):
    success: bool
    reply: str
    emergency: bool = False
