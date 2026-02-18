from pydantic import BaseModel, Field, field_validator
from typing import Optional, List
from datetime import datetime, time
from enum import Enum

class Frequency(str, Enum):
    DAILY = "daily"
    WEEKLY = "weekly"
    AS_NEEDED = "as_needed"

class Weekday(str, Enum):
    MONDAY = "monday"
    TUESDAY = "tuesday"
    WEDNESDAY = "wednesday"
    THURSDAY = "thursday"
    FRIDAY = "friday"
    SATURDAY = "saturday"
    SUNDAY = "sunday"

class MealRule(str, Enum):
    NONE = "none"
    HUNGRY = "hungry"
    FULL_BEFORE_60 = "full_before_60"

class FamilyNotify(BaseModel):
    enabled: bool = False
    member_ids: List[str] = Field(default_factory=list)

class ReminderBase(BaseModel):
    medication_id: str
    start_date: str  # YYYY-MM-DD
    end_date: Optional[str] = None  # YYYY-MM-DD
    times: List[str] = Field(..., min_length=1)  # ["08:00", "14:00", "20:00"]
    frequency: Frequency = Frequency.DAILY
    weekly_days: Optional[List[Weekday]] = None
    enabled: bool = True
    timezone: str = "Europe/Istanbul"
    notify_before_minutes: int = Field(default=0, ge=0, le=120)  # 0-120 minutes
    meal_rule: MealRule = MealRule.NONE
    family_notify: FamilyNotify = Field(default_factory=lambda: FamilyNotify())

    @field_validator('times')
    @classmethod
    def validate_times(cls, v):
        for t in v:
            try:
                hour, minute = t.split(':')
                if not (0 <= int(hour) <= 23 and 0 <= int(minute) <= 59):
                    raise ValueError(f"Invalid time format: {t}")
            except:
                raise ValueError(f"Time must be in HH:MM format: {t}")
        return v

class ReminderCreate(ReminderBase):
    pass

class ReminderUpdate(BaseModel):
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    times: Optional[List[str]] = None
    frequency: Optional[Frequency] = None
    weekly_days: Optional[List[Weekday]] = None
    enabled: Optional[bool] = None
    timezone: Optional[str] = None
    notify_before_minutes: Optional[int] = Field(None, ge=0, le=120)
    meal_rule: Optional[MealRule] = None
    family_notify: Optional[FamilyNotify] = None

class ReminderResponse(ReminderBase):
    id: str
    uid: str
    member_id: Optional[str] = None  # None = self
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
