from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from enum import Enum

class RiskLevel(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"

class ChatMessageCreate(BaseModel):
    member_id: Optional[str] = None  # None = self
    text: str = Field(..., min_length=1, max_length=1000)
    context: Optional[dict] = None  # medications list etc

class ChatMessageResponse(BaseModel):
    id: str
    owner_user_id: str
    member_id: Optional[str]
    role: str  # "user" or "assistant"
    text: str
    risk_level: Optional[RiskLevel] = None
    safety_note: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class ChatReplyResponse(BaseModel):
    reply: str
    safety_note: str
    risk_level: RiskLevel
