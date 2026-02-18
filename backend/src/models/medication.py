from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from enum import Enum

class MedicationShape(str, Enum):
    CAPSULE = "capsule"
    TABLET = "tablet"
    SYRUP = "syrup"
    INJECTION = "injection"
    CREAM = "cream"
    DROPS = "drops"

class AppearanceModel(BaseModel):
    shape: MedicationShape
    color: str  # hex color code

class MedicationBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    active_ingredient: Optional[str] = Field(None, max_length=200)
    dosage_text: Optional[str] = Field(None, max_length=200)
    usage_note: Optional[str] = Field(None, max_length=500)
    barcode: Optional[str] = Field(None, max_length=100)
    appearance: Optional[AppearanceModel] = None  # Made optional for backward compatibility

class MedicationCreate(MedicationBase):
    pass

class MedicationUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    active_ingredient: Optional[str] = Field(None, max_length=200)
    dosage_text: Optional[str] = Field(None, max_length=200)
    usage_note: Optional[str] = Field(None, max_length=500)
    barcode: Optional[str] = Field(None, max_length=100)
    appearance: Optional[AppearanceModel] = None

class MedicationResponse(MedicationBase):
    id: str
    uid: str
    member_id: Optional[str] = None  # None = self
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
