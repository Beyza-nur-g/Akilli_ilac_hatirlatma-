from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from enum import Enum

class MeasurementType(str, Enum):
    BLOOD_SUGAR = "blood_sugar"
    BLOOD_PRESSURE = "blood_pressure"
    INSULIN = "insulin"
    WEIGHT = "weight"
    TEMPERATURE = "temperature"
    HEART_RATE = "heart_rate"
    OXYGEN = "oxygen"
    CUSTOM = "custom"

class MeasurementTypeCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    unit: str = Field(..., min_length=1, max_length=20)  # mg/dL, mmHg, kg, etc.
    type: MeasurementType = MeasurementType.CUSTOM
    target_min: Optional[float] = None
    target_max: Optional[float] = None
    icon: Optional[str] = "fitness"  # Ionicon name

class MeasurementTypeResponse(MeasurementTypeCreate):
    id: str
    uid: str
    created_at: datetime

    class Config:
        from_attributes = True

class MeasurementCreate(BaseModel):
    measurement_type_id: str
    member_id: Optional[str] = None
    value: float = Field(..., ge=0)
    note: Optional[str] = Field(None, max_length=500)
    measured_at: Optional[datetime] = None  # If not provided, use current time

class MeasurementResponse(BaseModel):
    id: str
    uid: str
    member_id: Optional[str]
    measurement_type_id: str
    value: float
    note: Optional[str]
    measured_at: datetime
    created_at: datetime

    class Config:
        from_attributes = True

class MeasurementWithType(MeasurementResponse):
    type_name: str
    type_unit: str
    type_icon: str
    is_normal: bool  # Within target range
