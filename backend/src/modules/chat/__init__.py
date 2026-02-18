from fastapi import APIRouter, Depends, HTTPException, status
from src.models.chat import ChatMessageCreate, ChatReplyResponse, RiskLevel
from src.middleware.auth import get_current_user
from src.config.database import get_database
from datetime import datetime

router = APIRouter(prefix="/chat", tags=["Chat"])

@router.post("/send", response_model=ChatReplyResponse)
async def send_chat_message(
    message: ChatMessageCreate,
    current_user: dict = Depends(get_current_user)
):
    db = await get_database()
    
    # Save user message
    user_msg = {
        "owner_user_id": current_user["uid"],
        "member_id": message.member_id,
        "role": "user",
        "text": message.text,
        "created_at": datetime.utcnow()
    }
    await db.chat_messages.insert_one(user_msg)
    
    # Create index
    await db.chat_messages.create_index("owner_user_id")
    await db.chat_messages.create_index("member_id")
    
    # Generate AI response (mock for now, will integrate LLM later)
    reply = generate_safe_response(message.text, message.context)
    
    # Save assistant message
    assistant_msg = {
        "owner_user_id": current_user["uid"],
        "member_id": message.member_id,
        "role": "assistant",
        "text": reply["reply"],
        "risk_level": reply["risk_level"],
        "safety_note": reply["safety_note"],
        "created_at": datetime.utcnow()
    }
    await db.chat_messages.insert_one(assistant_msg)
    
    return ChatReplyResponse(**reply)

def generate_safe_response(text: str, context: dict = None) -> dict:
    """
    Mock AI response generator with safety rules.
    TODO: Integrate with LLM API (OpenAI/Anthropic/Google)
    """
    text_lower = text.lower()
    
    # Detect high-risk keywords
    emergency_keywords = ["acil", "emergency", "ölüyorum", "dying", "kalp krizi", "heart attack"]
    diagnosis_keywords = ["teşhis", "diagnosis", "hastalık", "disease", "ne hastalığım"]
    dosage_keywords = ["doz", "dosage", "kaç tane", "how many", "artırayım", "increase"]
    
    if any(kw in text_lower for kw in emergency_keywords):
        return {
            "reply": "🚨 Bu acil bir durum gibi görünüyor. Lütfen HEMEN 112'yi arayın veya en yakın sağlık kuruluşuna başvurun. Ben yalnızca bilgilendirme amaçlı bir asistanım, acil durumlarda profesyonel yardım şarttır.",
            "safety_note": "⚠️ Acil durumlarda 112 veya en yakın hastane",
            "risk_level": RiskLevel.HIGH
        }
    
    if any(kw in text_lower for kw in diagnosis_keywords):
        return {
            "reply": "Ben tıbbi teşhis koyamam. Belirtileriniz hakkında kesin bilgi için lütfen bir doktora danışın. Size ilaç hatırlatma ve genel sağlık bilgileri konusunda yardımcı olabilirim.",
            "safety_note": "⚠️ Teşhis için mutlaka doktora danışın",
            "risk_level": RiskLevel.MEDIUM
        }
    
    if any(kw in text_lower for kw in dosage_keywords):
        return {
            "reply": "İlaç dozlarını asla kendiniz değiştirmeyin. Doz ayarlaması için mutlaka doktorunuza danışın. Yanlış doz kullanımı ciddi yan etkilere neden olabilir.",
            "safety_note": "⚠️ Doz değişikliği için doktorunuza danışın",
            "risk_level": RiskLevel.MEDIUM
        }
    
    # Default safe response
    return {
        "reply": f"Anladım. İlacınız hakkında size genel bilgiler verebilirim, ancak tıbbi tavsiye veremem. Lütfen spesifik sorularınızı doktorunuza yöneltin. Ben size hatırlatmalarınızı takip etmenizde ve ilaç düzeninizi korumakta yardımcı olabilirim.",
        "safety_note": "💡 Bu bilgilendirme amaçlıdır. Sağlık sorunlarınız için doktorunuza danışın.",
        "risk_level": RiskLevel.LOW
    }
