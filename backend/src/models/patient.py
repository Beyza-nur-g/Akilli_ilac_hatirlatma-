from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List
from datetime import datetime
from enum import Enum

class Gender(str, Enum):
    MALE = "male"
    FEMALE = "female"
    OTHER = "other"

class PatientBase(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    birth_date: str  # YYYY-MM-DD format
    gender: Gender
    pregnancy_status: bool = False
    chronic_diseases: List[str] = Field(default_factory=list)
    allergies: List[str] = Field(default_factory=list)

class PatientCreate(PatientBase):
    password: str = Field(..., min_length=6)

class PatientUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=100)
    birth_date: Optional[str] = None
    gender: Optional[Gender] = None
    pregnancy_status: Optional[bool] = None
    chronic_diseases: Optional[List[str]] = None
    allergies: Optional[List[str]] = None

class PatientResponse(PatientBase):
    uid: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class PatientLogin(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: PatientResponse
