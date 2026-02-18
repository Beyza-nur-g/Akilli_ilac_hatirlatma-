from fastapi import APIRouter, Depends, HTTPException, status
from src.models.medication import MedicationCreate, MedicationUpdate, MedicationResponse
from src.middleware.auth import get_current_user
from src.config.database import get_database
from bson import ObjectId
from datetime import datetime
from typing import List

router = APIRouter(prefix="/medications", tags=["Medications"])

@router.get("", response_model=List[MedicationResponse])
async def get_medications(current_user: dict = Depends(get_current_user)):
    db = await get_database()
    medications = await db.medications.find({"uid": current_user["uid"]}).to_list(length=None)
    
    result = []
    for med in medications:
        med["id"] = str(med["_id"])
        del med["_id"]
        result.append(MedicationResponse(**med))
    
    return result

@router.post("", response_model=MedicationResponse, status_code=status.HTTP_201_CREATED)
async def create_medication(
    medication: MedicationCreate,
    current_user: dict = Depends(get_current_user)
):
    db = await get_database()
    
    med_dict = medication.model_dump()
    med_dict["uid"] = current_user["uid"]
    med_dict["created_at"] = datetime.utcnow()
    med_dict["updated_at"] = datetime.utcnow()
    
    result = await db.medications.insert_one(med_dict)
    med_dict["id"] = str(result.inserted_id)
    
    # Create index on uid
    await db.medications.create_index("uid")
    
    return MedicationResponse(**med_dict)

@router.put("/{medication_id}", response_model=MedicationResponse)
async def update_medication(
    medication_id: str,
    update_data: MedicationUpdate,
    current_user: dict = Depends(get_current_user)
):
    db = await get_database()
    
    # Validate ObjectId
    try:
        obj_id = ObjectId(medication_id)
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid medication ID"
        )
    
    # Check ownership
    existing = await db.medications.find_one({"_id": obj_id, "uid": current_user["uid"]})
    if not existing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Medication not found"
        )
    
    # Update
    update_dict = update_data.model_dump(exclude_unset=True)
    if not update_dict:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No fields to update"
        )
    
    update_dict["updated_at"] = datetime.utcnow()
    
    await db.medications.update_one(
        {"_id": obj_id},
        {"$set": update_dict}
    )
    
    # Get updated medication
    med = await db.medications.find_one({"_id": obj_id})
    med["id"] = str(med["_id"])
    del med["_id"]
    
    return MedicationResponse(**med)

@router.delete("/{medication_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_medication(
    medication_id: str,
    current_user: dict = Depends(get_current_user)
):
    db = await get_database()
    
    # Validate ObjectId
    try:
        obj_id = ObjectId(medication_id)
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid medication ID"
        )
    
    # Delete
    result = await db.medications.delete_one({"_id": obj_id, "uid": current_user["uid"]})
    if result.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Medication not found"
        )
    
    # Delete associated reminders
    await db.reminders.delete_many({"medication_id": medication_id, "uid": current_user["uid"]})
