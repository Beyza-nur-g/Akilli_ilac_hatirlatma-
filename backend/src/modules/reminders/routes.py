from fastapi import APIRouter, Depends, HTTPException, status
from src.models.reminder import ReminderCreate, ReminderUpdate, ReminderResponse
from src.middleware.auth import get_current_user
from src.config.database import get_database
from bson import ObjectId
from datetime import datetime
from typing import List

router = APIRouter(prefix="/reminders", tags=["Reminders"])

@router.get("", response_model=List[ReminderResponse])
async def get_reminders(current_user: dict = Depends(get_current_user)):
    db = await get_database()
    reminders = await db.reminders.find({"uid": current_user["uid"]}).to_list(length=None)
    
    result = []
    for reminder in reminders:
        reminder["id"] = str(reminder["_id"])
        del reminder["_id"]
        result.append(ReminderResponse(**reminder))
    
    return result

@router.post("", response_model=ReminderResponse, status_code=status.HTTP_201_CREATED)
async def create_reminder(
    reminder: ReminderCreate,
    current_user: dict = Depends(get_current_user)
):
    db = await get_database()
    
    # Verify medication exists and belongs to user
    try:
        med_id = ObjectId(reminder.medication_id)
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid medication ID"
        )
    
    medication = await db.medications.find_one({"_id": med_id, "uid": current_user["uid"]})
    if not medication:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Medication not found"
        )
    
    # Create reminder
    reminder_dict = reminder.model_dump()
    reminder_dict["uid"] = current_user["uid"]
    reminder_dict["created_at"] = datetime.utcnow()
    reminder_dict["updated_at"] = datetime.utcnow()
    
    result = await db.reminders.insert_one(reminder_dict)
    reminder_dict["id"] = str(result.inserted_id)
    
    # Create indexes
    await db.reminders.create_index("uid")
    await db.reminders.create_index("medication_id")
    await db.reminders.create_index("enabled")
    
    return ReminderResponse(**reminder_dict)

@router.put("/{reminder_id}", response_model=ReminderResponse)
async def update_reminder(
    reminder_id: str,
    update_data: ReminderUpdate,
    current_user: dict = Depends(get_current_user)
):
    db = await get_database()
    
    # Validate ObjectId
    try:
        obj_id = ObjectId(reminder_id)
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid reminder ID"
        )
    
    # Check ownership
    existing = await db.reminders.find_one({"_id": obj_id, "uid": current_user["uid"]})
    if not existing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reminder not found"
        )
    
    # Update
    update_dict = update_data.model_dump(exclude_unset=True)
    if not update_dict:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No fields to update"
        )
    
    update_dict["updated_at"] = datetime.utcnow()
    
    await db.reminders.update_one(
        {"_id": obj_id},
        {"$set": update_dict}
    )
    
    # Get updated reminder
    reminder = await db.reminders.find_one({"_id": obj_id})
    reminder["id"] = str(reminder["_id"])
    del reminder["_id"]
    
    return ReminderResponse(**reminder)

@router.post("/{reminder_id}/toggle", response_model=ReminderResponse)
async def toggle_reminder(
    reminder_id: str,
    current_user: dict = Depends(get_current_user)
):
    db = await get_database()
    
    # Validate ObjectId
    try:
        obj_id = ObjectId(reminder_id)
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid reminder ID"
        )
    
    # Get reminder
    reminder = await db.reminders.find_one({"_id": obj_id, "uid": current_user["uid"]})
    if not reminder:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reminder not found"
        )
    
    # Toggle enabled status
    new_status = not reminder.get("enabled", True)
    await db.reminders.update_one(
        {"_id": obj_id},
        {"$set": {"enabled": new_status, "updated_at": datetime.utcnow()}}
    )
    
    # Get updated reminder
    reminder = await db.reminders.find_one({"_id": obj_id})
    reminder["id"] = str(reminder["_id"])
    del reminder["_id"]
    
    return ReminderResponse(**reminder)

@router.delete("/{reminder_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_reminder(
    reminder_id: str,
    current_user: dict = Depends(get_current_user)
):
    db = await get_database()
    
    # Validate ObjectId
    try:
        obj_id = ObjectId(reminder_id)
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid reminder ID"
        )
    
    # Delete
    result = await db.reminders.delete_one({"_id": obj_id, "uid": current_user["uid"]})
    if result.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reminder not found"
        )
