from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from enum import Enum

class LogAction(str, Enum):
    TAKEN = "taken"
    SKIPPED = "skipped"
    SNOOZED = "snoozed"
    MISSED = "missed"

class LogCreate(BaseModel):
    reminder_id: str
    medication_id: str
    scheduled_at: datetime
    action: LogAction
    snooze_minutes: Optional[int] = Field(None, ge=5, le=120)

class LogResponse(BaseModel):
    id: str
    uid: str
    reminder_id: str
    medication_id: str
    scheduled_at: datetime
    action: LogAction
    action_at: datetime
    snooze_minutes: Optional[int] = None
    created_at: datetime

    class Config:
        from_attributes = True
