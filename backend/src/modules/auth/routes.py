from fastapi import APIRouter, HTTPException, status
from src.models.patient import PatientCreate, PatientLogin, TokenResponse, PatientResponse
from src.config.database import get_database
from passlib.context import CryptContext
import jwt
from datetime import datetime, timedelta
from src.config.settings import JWT_SECRET, JWT_ALGORITHM, JWT_EXPIRATION_HOURS
from bson import ObjectId

router = APIRouter(prefix="/auth", tags=["Authentication"])
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(uid: str) -> str:
    expire = datetime.utcnow() + timedelta(hours=JWT_EXPIRATION_HOURS)
    payload = {"uid": uid, "exp": expire}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register(patient: PatientCreate):
    db = await get_database()
    
    # Check if user already exists
    existing_user = await db.patients.find_one({"email": patient.email})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Create new patient
    patient_dict = patient.model_dump(exclude={"password"})
    patient_dict["password_hash"] = hash_password(patient.password)
    patient_dict["created_at"] = datetime.utcnow()
    patient_dict["updated_at"] = datetime.utcnow()
    
    result = await db.patients.insert_one(patient_dict)
    uid = str(result.inserted_id)
    
    # Create indexes
    await db.patients.create_index("email", unique=True)
    
    # Generate token
    token = create_access_token(uid)
    
    # Prepare response
    patient_dict["uid"] = uid
    del patient_dict["password_hash"]
    
    return TokenResponse(
        access_token=token,
        user=PatientResponse(**patient_dict)
    )

@router.post("/login", response_model=TokenResponse)
async def login(credentials: PatientLogin):
    db = await get_database()
    
    # Find user
    user = await db.patients.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    uid = str(user["_id"])
    token = create_access_token(uid)
    
    # Prepare response
    user["uid"] = uid
    del user["_id"]
    del user["password_hash"]
    
    return TokenResponse(
        access_token=token,
        user=PatientResponse(**user)
    )
