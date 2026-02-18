from fastapi import APIRouter, Depends, HTTPException, status
from src.models.patient import PatientUpdate, PatientResponse
from src.middleware.auth import get_current_user
from src.config.database import get_database
from bson import ObjectId
from datetime import datetime

router = APIRouter(prefix="/profile", tags=["Profile"])

@router.get("", response_model=PatientResponse)
async def get_profile(current_user: dict = Depends(get_current_user)):
    db = await get_database()
    user = await db.patients.find_one({"_id": ObjectId(current_user["uid"])})
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    user["uid"] = str(user["_id"])
    del user["_id"]
    del user["password_hash"]
    
    return PatientResponse(**user)

@router.put("", response_model=PatientResponse)
async def update_profile(
    update_data: PatientUpdate,
    current_user: dict = Depends(get_current_user)
):
    db = await get_database()
    
    # Prepare update data
    update_dict = update_data.model_dump(exclude_unset=True)
    if not update_dict:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No fields to update"
        )
    
    update_dict["updated_at"] = datetime.utcnow()
    
    # Update user
    result = await db.patients.update_one(
        {"_id": ObjectId(current_user["uid"])},
        {"$set": update_dict}
    )
    
    if result.matched_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Get updated user
    user = await db.patients.find_one({"_id": ObjectId(current_user["uid"])})
    user["uid"] = str(user["_id"])
    del user["_id"]
    del user["password_hash"]
    
    return PatientResponse(**user)
