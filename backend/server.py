from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timedelta
import hashlib
import secrets

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()

# Simple token storage (in production, use JWT or similar)
active_tokens = {}

# ==================== MODELS ====================

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    phone: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    phone: str
    created_at: datetime

class TokenResponse(BaseModel):
    access_token: str
    user: UserResponse

class ServiceRequest(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    service_type: str  # flat_tire, jump_start, fuel_delivery, lockout
    address: str
    city: str
    state: str
    zip_code: str
    vehicle_make: str
    vehicle_model: str
    vehicle_year: str
    vehicle_color: str
    additional_notes: Optional[str] = ""
    status: str = "pending"  # pending, assigned, in_progress, completed, cancelled
    driver_name: Optional[str] = None
    driver_phone: Optional[str] = None
    eta_minutes: Optional[int] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class ServiceRequestCreate(BaseModel):
    service_type: str
    address: str
    city: str
    state: str
    zip_code: str
    vehicle_make: str
    vehicle_model: str
    vehicle_year: str
    vehicle_color: str
    additional_notes: Optional[str] = ""

class StatusUpdate(BaseModel):
    status: str
    driver_name: Optional[str] = None
    driver_phone: Optional[str] = None
    eta_minutes: Optional[int] = None

# ==================== HELPERS ====================

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def generate_token() -> str:
    return secrets.token_urlsafe(32)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    if token not in active_tokens:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    user_id = active_tokens[token]
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    # Check if email exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user_id = str(uuid.uuid4())
    user = {
        "id": user_id,
        "email": user_data.email,
        "password_hash": hash_password(user_data.password),
        "name": user_data.name,
        "phone": user_data.phone,
        "created_at": datetime.utcnow()
    }
    await db.users.insert_one(user)
    
    # Generate token
    token = generate_token()
    active_tokens[token] = user_id
    
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user_id,
            email=user_data.email,
            name=user_data.name,
            phone=user_data.phone,
            created_at=user["created_at"]
        )
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if user["password_hash"] != hash_password(credentials.password):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Generate token
    token = generate_token()
    active_tokens[token] = user["id"]
    
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user["id"],
            email=user["email"],
            name=user["name"],
            phone=user["phone"],
            created_at=user["created_at"]
        )
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(user=Depends(get_current_user)):
    return UserResponse(
        id=user["id"],
        email=user["email"],
        name=user["name"],
        phone=user["phone"],
        created_at=user["created_at"]
    )

@api_router.post("/auth/logout")
async def logout(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    if token in active_tokens:
        del active_tokens[token]
    return {"message": "Logged out successfully"}

# ==================== SERVICE REQUEST ROUTES ====================

@api_router.post("/requests", response_model=ServiceRequest)
async def create_request(request_data: ServiceRequestCreate, user=Depends(get_current_user)):
    # Validate service type
    valid_services = ["flat_tire", "jump_start", "fuel_delivery", "lockout"]
    if request_data.service_type not in valid_services:
        raise HTTPException(status_code=400, detail="Invalid service type")
    
    # Check for active requests
    active_request = await db.requests.find_one({
        "user_id": user["id"],
        "status": {"$in": ["pending", "assigned", "in_progress"]}
    })
    if active_request:
        raise HTTPException(status_code=400, detail="You already have an active request")
    
    # Create request
    service_request = ServiceRequest(
        user_id=user["id"],
        **request_data.dict()
    )
    await db.requests.insert_one(service_request.dict())
    
    # Simulate driver assignment after a short delay (in production, this would be handled differently)
    # For demo purposes, we'll auto-assign a driver
    import asyncio
    asyncio.create_task(simulate_driver_assignment(service_request.id))
    
    return service_request

async def simulate_driver_assignment(request_id: str):
    """Simulate driver assignment after 5 seconds"""
    import asyncio
    await asyncio.sleep(5)
    
    # Random driver names for simulation
    drivers = [
        {"name": "Mike Johnson", "phone": "(555) 123-4567"},
        {"name": "Sarah Williams", "phone": "(555) 234-5678"},
        {"name": "David Brown", "phone": "(555) 345-6789"},
        {"name": "Emily Davis", "phone": "(555) 456-7890"},
    ]
    import random
    driver = random.choice(drivers)
    eta = random.randint(10, 30)
    
    await db.requests.update_one(
        {"id": request_id, "status": "pending"},
        {"$set": {
            "status": "assigned",
            "driver_name": driver["name"],
            "driver_phone": driver["phone"],
            "eta_minutes": eta,
            "updated_at": datetime.utcnow()
        }}
    )

@api_router.get("/requests", response_model=List[ServiceRequest])
async def get_requests(user=Depends(get_current_user)):
    requests = await db.requests.find({"user_id": user["id"]}).sort("created_at", -1).to_list(100)
    return [ServiceRequest(**req) for req in requests]

@api_router.get("/requests/active", response_model=Optional[ServiceRequest])
async def get_active_request(user=Depends(get_current_user)):
    request = await db.requests.find_one({
        "user_id": user["id"],
        "status": {"$in": ["pending", "assigned", "in_progress"]}
    })
    if request:
        return ServiceRequest(**request)
    return None

@api_router.get("/requests/{request_id}", response_model=ServiceRequest)
async def get_request(request_id: str, user=Depends(get_current_user)):
    request = await db.requests.find_one({"id": request_id, "user_id": user["id"]})
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    return ServiceRequest(**request)

@api_router.patch("/requests/{request_id}/cancel")
async def cancel_request(request_id: str, user=Depends(get_current_user)):
    request = await db.requests.find_one({"id": request_id, "user_id": user["id"]})
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    if request["status"] not in ["pending", "assigned"]:
        raise HTTPException(status_code=400, detail="Cannot cancel request in current status")
    
    await db.requests.update_one(
        {"id": request_id},
        {"$set": {"status": "cancelled", "updated_at": datetime.utcnow()}}
    )
    return {"message": "Request cancelled successfully"}

# Admin route to update status (for demo/testing)
@api_router.patch("/requests/{request_id}/status")
async def update_request_status(request_id: str, status_update: StatusUpdate):
    valid_statuses = ["pending", "assigned", "in_progress", "completed", "cancelled"]
    if status_update.status not in valid_statuses:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    update_data = {"status": status_update.status, "updated_at": datetime.utcnow()}
    if status_update.driver_name:
        update_data["driver_name"] = status_update.driver_name
    if status_update.driver_phone:
        update_data["driver_phone"] = status_update.driver_phone
    if status_update.eta_minutes:
        update_data["eta_minutes"] = status_update.eta_minutes
    
    result = await db.requests.update_one(
        {"id": request_id},
        {"$set": update_data}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Request not found")
    return {"message": "Status updated successfully"}

# ==================== HEALTH CHECK ====================

@api_router.get("/")
async def root():
    return {"message": "Rushing Roadside API", "status": "healthy"}

@api_router.get("/health")
async def health():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}

# Include the router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
