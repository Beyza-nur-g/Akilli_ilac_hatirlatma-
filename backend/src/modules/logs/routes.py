from fastapi import APIRouter, Depends, HTTPException, status, Query
from src.models.log import LogCreate, LogResponse
from src.middleware.auth import get_current_user
from src.config.database import get_database
from bson import ObjectId
from datetime import datetime
from typing import List, Optional

router = APIRouter(prefix="/logs", tags=["Logs"])

@router.post("", response_model=LogResponse, status_code=status.HTTP_201_CREATED)
async def create_log(
    log: LogCreate,
    current_user: dict = Depends(get_current_user)
):
    db = await get_database()
    
    # Verify reminder exists and belongs to user
    try:
        reminder_id = ObjectId(log.reminder_id)
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid reminder ID"
        )
    
    reminder = await db.reminders.find_one({"_id": reminder_id, "uid": current_user["uid"]})
    if not reminder:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reminder not found"
        )
    
    # Create log
    log_dict = log.model_dump()
    log_dict["uid"] = current_user["uid"]
    log_dict["action_at"] = datetime.utcnow()
    log_dict["created_at"] = datetime.utcnow()
    
    result = await db.logs.insert_one(log_dict)
    log_dict["id"] = str(result.inserted_id)
    
    # Create indexes
    await db.logs.create_index("uid")
    await db.logs.create_index("reminder_id")
    await db.logs.create_index("medication_id")
    await db.logs.create_index("scheduled_at")
    
    return LogResponse(**log_dict)

@router.get("", response_model=List[LogResponse])
async def get_logs(
    from_date: Optional[str] = Query(None, description="YYYY-MM-DD"),
    to_date: Optional[str] = Query(None, description="YYYY-MM-DD"),
    current_user: dict = Depends(get_current_user)
):
    db = await get_database()
    
    # Build query
    query = {"uid": current_user["uid"]}
    
    if from_date or to_date:
        query["scheduled_at"] = {}
        if from_date:
            query["scheduled_at"]["$gte"] = datetime.fromisoformat(from_date)
        if to_date:
            query["scheduled_at"]["$lte"] = datetime.fromisoformat(to_date + "T23:59:59")
    
    logs = await db.logs.find(query).sort("scheduled_at", -1).to_list(length=None)
    
    result = []
    for log in logs:
        log["id"] = str(log["_id"])
        del log["_id"]
        result.append(LogResponse(**log))
    
    return result
