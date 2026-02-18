from fastapi import APIRouter, Depends, HTTPException, status
from src.models.ocr import OCRAnalyzeRequest, OCRAnalyzeResponse
from src.middleware.auth import get_current_user

router = APIRouter(prefix="/ocr", tags=["OCR"])

@router.post("/analyze", response_model=OCRAnalyzeResponse)
async def analyze_ocr_text(
    request: OCRAnalyzeRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Analyze OCR extracted text to identify medicine information.
    TODO: Integrate with LLM for better analysis
    """
    # Mock analysis (will be replaced with LLM integration)
    text = request.text.lower()
    
    # Simple keyword-based detection
    detected_name = "Bilinmeyen İlaç"
    usage_area = "Kullanım alanı tespit edilemedi"
    warnings = ["Lütfen doktorunuza danışın", "Prospektüsü okuyun"]
    confidence = "low"
    
    # Try to find medicine name patterns
    common_medicines = {
        "aspirin": {"name": "Aspirin", "usage": "Ağrı kesici, ateş düşürücü", "warnings": ["Mide hassasiyeti olanlar dikkat etmeli", "Kan sulandırıcı etkisi vardır"]},
        "parol": {"name": "Parol (Parasetamol)", "usage": "Ağrı kesici, ateş düşürücü", "warnings": ["Karaciğer hastaları dikkat etmeli", "Günlük doz aşılmamalı"]},
        "majezik": {"name": "Majezik", "usage": "Ağrı kesici", "warnings": ["Uzun süreli kullanımdan kaçının"]},
    }
    
    for key, info in common_medicines.items():
        if key in text:
            detected_name = info["name"]
            usage_area = info["usage"]
            warnings = info["warnings"]
            confidence = "medium"
            break
    
    raw_analysis = f"OCR Metin Analizi: '{request.text[:100]}...'"
    
    return OCRAnalyzeResponse(
        detected_medicine_name=detected_name,
        usage_area=usage_area,
        warnings=warnings,
        confidence=confidence,
        raw_analysis=raw_analysis
    )
