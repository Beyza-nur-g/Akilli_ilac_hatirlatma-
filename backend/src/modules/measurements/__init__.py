from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File
from src.models.measurement import (
    MeasurementTypeCreate, MeasurementTypeResponse,
    MeasurementCreate, MeasurementResponse, MeasurementWithType
)
from src.middleware.auth import get_current_user
from src.config.database import get_database
from bson import ObjectId
from datetime import datetime
from typing import List, Optional

router = APIRouter(prefix="/measurements", tags=["Measurements"])

# Measurement Types
@router.get("/types", response_model=List[MeasurementTypeResponse])
async def get_measurement_types(current_user: dict = Depends(get_current_user)):
    db = await get_database()
    types = await db.measurement_types.find({"uid": current_user["uid"]}).to_list(length=None)
    
    result = []
    for mt in types:
        mt["id"] = str(mt["_id"])
        del mt["_id"]
        result.append(MeasurementTypeResponse(**mt))
    
    return result

@router.post("/types", response_model=MeasurementTypeResponse, status_code=status.HTTP_201_CREATED)
async def create_measurement_type(
    measurement_type: MeasurementTypeCreate,
    current_user: dict = Depends(get_current_user)
):
    db = await get_database()
    
    mt_dict = measurement_type.model_dump()
    mt_dict["uid"] = current_user["uid"]
    mt_dict["created_at"] = datetime.utcnow()
    
    result = await db.measurement_types.insert_one(mt_dict)
    mt_dict["id"] = str(result.inserted_id)
    
    await db.measurement_types.create_index("uid")
    
    return MeasurementTypeResponse(**mt_dict)

@router.delete("/types/{type_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_measurement_type(
    type_id: str,
    current_user: dict = Depends(get_current_user)
):
    db = await get_database()
    
    try:
        obj_id = ObjectId(type_id)
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid type ID"
        )
    
    result = await db.measurement_types.delete_one({"_id": obj_id, "uid": current_user["uid"]})
    if result.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Measurement type not found"
        )
    
    # Delete associated measurements
    await db.measurements.delete_many({"measurement_type_id": type_id, "uid": current_user["uid"]})

# Measurements
@router.get("", response_model=List[MeasurementWithType])
async def get_measurements(
    member_id: Optional[str] = Query(None),
    type_id: Optional[str] = Query(None),
    from_date: Optional[str] = Query(None),
    to_date: Optional[str] = Query(None),
    current_user: dict = Depends(get_current_user)
):
    db = await get_database()
    
    query = {"uid": current_user["uid"]}
    if member_id:
        query["member_id"] = member_id
    if type_id:
        query["measurement_type_id"] = type_id
    
    if from_date or to_date:
        query["measured_at"] = {}
        if from_date:
            query["measured_at"]["$gte"] = datetime.fromisoformat(from_date)
        if to_date:
            query["measured_at"]["$lte"] = datetime.fromisoformat(to_date + "T23:59:59")
    
    measurements = await db.measurements.find(query).sort("measured_at", -1).to_list(length=None)
    
    # Get all measurement types
    types = await db.measurement_types.find({"uid": current_user["uid"]}).to_list(length=None)
    types_dict = {str(t["_id"]): t for t in types}
    
    result = []
    for m in measurements:
        m["id"] = str(m["_id"])
        del m["_id"]
        
        # Add type info
        mt = types_dict.get(m["measurement_type_id"])
        if mt:
            m["type_name"] = mt["name"]
            m["type_unit"] = mt["unit"]
            m["type_icon"] = mt.get("icon", "fitness")
            
            # Check if within normal range
            is_normal = True
            if mt.get("target_min") is not None and m["value"] < mt["target_min"]:
                is_normal = False
            if mt.get("target_max") is not None and m["value"] > mt["target_max"]:
                is_normal = False
            m["is_normal"] = is_normal
        else:
            m["type_name"] = "Unknown"
            m["type_unit"] = ""
            m["type_icon"] = "fitness"
            m["is_normal"] = True
        
        result.append(MeasurementWithType(**m))
    
    return result

@router.post("", response_model=MeasurementResponse, status_code=status.HTTP_201_CREATED)
async def create_measurement(
    measurement: MeasurementCreate,
    current_user: dict = Depends(get_current_user)
):
    db = await get_database()
    
    # Verify measurement type exists
    try:
        type_id = ObjectId(measurement.measurement_type_id)
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid measurement type ID"
        )
    
    mt = await db.measurement_types.find_one({"_id": type_id, "uid": current_user["uid"]})
    if not mt:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Measurement type not found"
        )
    
    m_dict = measurement.model_dump()
    m_dict["uid"] = current_user["uid"]
    m_dict["created_at"] = datetime.utcnow()
    if not m_dict.get("measured_at"):
        m_dict["measured_at"] = datetime.utcnow()
    
    result = await db.measurements.insert_one(m_dict)
    m_dict["id"] = str(result.inserted_id)
    
    await db.measurements.create_index("uid")
    await db.measurements.create_index("measurement_type_id")
    await db.measurements.create_index("member_id")
    await db.measurements.create_index("measured_at")
    
    return MeasurementResponse(**m_dict)

@router.delete("/{measurement_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_measurement(
    measurement_id: str,
    current_user: dict = Depends(get_current_user)
):
    db = await get_database()
    
    try:
        obj_id = ObjectId(measurement_id)
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid measurement ID"
        )
    
    result = await db.measurements.delete_one({"_id": obj_id, "uid": current_user["uid"]})
    if result.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Measurement not found"
        )
