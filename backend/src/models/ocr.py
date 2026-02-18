from pydantic import BaseModel, Field
from typing import Optional, List

class OCRAnalyzeRequest(BaseModel):
    text: str = Field(..., min_length=1)
    member_id: Optional[str] = None

class OCRAnalyzeResponse(BaseModel):
    detected_medicine_name: str
    usage_area: str
    warnings: List[str]
    confidence: str  # "high", "medium", "low"
    raw_analysis: str
