from fastapi import APIRouter, Depends, HTTPException, status
from src.models.family import FamilyMemberCreate, FamilyMemberUpdate, FamilyMemberResponse
from src.middleware.auth import get_current_user
from src.config.database import get_database
from bson import ObjectId
from datetime import datetime
from typing import List

router = APIRouter(prefix="/family", tags=["Family"])

@router.get("", response_model=List[FamilyMemberResponse])
async def get_family_members(current_user: dict = Depends(get_current_user)):
    db = await get_database()
    members = await db.family_members.find({"owner_user_id": current_user["uid"]}).to_list(length=None)
    
    result = []
    for member in members:
        member["id"] = str(member["_id"])
        del member["_id"]
        result.append(FamilyMemberResponse(**member))
    
    return result

@router.post("", response_model=FamilyMemberResponse, status_code=status.HTTP_201_CREATED)
async def create_family_member(
    member: FamilyMemberCreate,
    current_user: dict = Depends(get_current_user)
):
    db = await get_database()
    
    member_dict = member.model_dump()
    member_dict["owner_user_id"] = current_user["uid"]
    member_dict["created_at"] = datetime.utcnow()
    
    result = await db.family_members.insert_one(member_dict)
    member_dict["id"] = str(result.inserted_id)
    
    # Create index
    await db.family_members.create_index("owner_user_id")
    
    return FamilyMemberResponse(**member_dict)

@router.put("/{member_id}", response_model=FamilyMemberResponse)
async def update_family_member(
    member_id: str,
    update_data: FamilyMemberUpdate,
    current_user: dict = Depends(get_current_user)
):
    db = await get_database()
    
    # Validate ObjectId
    try:
        obj_id = ObjectId(member_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid member ID"
        )
    
    # Check ownership
    existing = await db.family_members.find_one({"_id": obj_id, "owner_user_id": current_user["uid"]})
    if not existing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Family member not found"
        )
    
    # Update
    update_dict = update_data.model_dump(exclude_unset=True)
    if not update_dict:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No fields to update"
        )
    
    await db.family_members.update_one(
        {"_id": obj_id},
        {"$set": update_dict}
    )
    
    # Get updated member
    member = await db.family_members.find_one({"_id": obj_id})
    member["id"] = str(member["_id"])
    del member["_id"]
    
    return FamilyMemberResponse(**member)

@router.delete("/{member_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_family_member(
    member_id: str,
    current_user: dict = Depends(get_current_user)
):
    db = await get_database()
    
    # Validate ObjectId
    try:
        obj_id = ObjectId(member_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid member ID"
        )
    
    # Delete
    result = await db.family_members.delete_one({"_id": obj_id, "owner_user_id": current_user["uid"]})
    if result.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Family member not found"
        )
    
    # CASCADE DELETE: Delete associated medications, reminders, logs
    await db.medications.delete_many({"member_id": member_id, "uid": current_user["uid"]})
    await db.reminders.delete_many({"member_id": member_id, "uid": current_user["uid"]})
    await db.logs.delete_many({"uid": current_user["uid"], "reminder_id": {"$exists": True}})