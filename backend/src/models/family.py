from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from enum import Enum

class Relation(str, Enum):
    SELF = "self"
    SPOUSE = "spouse"
    MOTHER = "mother"
    FATHER = "father"
    SON = "son"
    DAUGHTER = "daughter"
    BROTHER = "brother"
    SISTER = "sister"
    OTHER = "other"

class FamilyMemberBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    relation: Relation
    birth_date: Optional[str] = None  # YYYY-MM-DD
    note: Optional[str] = Field(None, max_length=500)

class FamilyMemberCreate(FamilyMemberBase):
    pass

class FamilyMemberUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    relation: Optional[Relation] = None
    birth_date: Optional[str] = None
    note: Optional[str] = None

class FamilyMemberResponse(FamilyMemberBase):
    id: str
    owner_user_id: str
    created_at: datetime

    class Config:
        from_attributes = True
