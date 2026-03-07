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
from datetime import datetime
import hashlib
import secrets

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Square configuration
SQUARE_ACCESS_TOKEN = os.environ.get('SQUARE_ACCESS_TOKEN', '')
SQUARE_LOCATION_ID = os.environ.get('SQUARE_LOCATION_ID', '')
SQUARE_ENVIRONMENT = os.environ.get('SQUARE_ENVIRONMENT', 'sandbox')

# Service pricing
SERVICE_PRICE = 85  # $85 per service

# Create the main app
app = FastAPI(
    title="Rushing Roadside API",
    description="Multi-app ecosystem API for Customer, Driver, and Admin applications",
    version="2.0.0"
)

# Create routers for different app contexts
api_router = APIRouter(prefix="/api")
driver_router = APIRouter(prefix="/api/driver", tags=["Driver App"])
admin_router = APIRouter(prefix="/api/admin", tags=["Admin App"])

# Security
security = HTTPBearer()

# Token storage with role information
active_tokens = {}  # {token: {"user_id": id, "role": role}}

# ==================== USER ROLES ====================
class UserRole:
    CUSTOMER = "customer"
    DRIVER = "driver"
    ADMIN = "admin"

# ==================== MODELS ====================

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    phone: str
    role: str = UserRole.CUSTOMER

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    phone: str
    role: str
    created_at: datetime

class TokenResponse(BaseModel):
    access_token: str
    user: UserResponse

# Driver Models
class DriverLicense(BaseModel):
    license_number: str
    state: str
    expiration_date: str
    license_class: str = "C"  # Class C, CDL, etc.

class DriverInsurance(BaseModel):
    provider: str
    policy_number: str
    expiration_date: str
    coverage_amount: str = ""

class DriverVehicle(BaseModel):
    make: str
    model: str
    year: str
    color: str
    license_plate: str
    vin: Optional[str] = ""

class DriverPaymentInfo(BaseModel):
    account_holder_name: str
    bank_name: str
    account_type: str = "checking"  # checking or savings
    routing_number: str
    account_number_last4: str  # Only store last 4 for security
    account_number_encrypted: Optional[str] = ""  # In production, encrypt this

class DriverBackgroundInfo(BaseModel):
    date_of_birth: str
    ssn_last4: str  # Only store last 4 for security
    ssn_encrypted: Optional[str] = ""  # In production, encrypt this
    address_street: str
    address_city: str
    address_state: str
    address_zip: str
    consent_background_check: bool = False
    consent_date: Optional[datetime] = None

class DriverProfile(BaseModel):
    user_id: str
    # License info
    license_number: str = ""
    license_state: str = ""
    license_expiration: str = ""
    license_class: str = "C"
    # Insurance info
    insurance_provider: str = ""
    insurance_policy_number: str = ""
    insurance_expiration: str = ""
    insurance_coverage: str = ""
    # Vehicle info
    vehicle_make: str = ""
    vehicle_model: str = ""
    vehicle_year: str = ""
    vehicle_color: str = ""
    license_plate: str = ""
    vehicle_vin: str = ""
    # Payment info
    payment_account_holder: str = ""
    payment_bank_name: str = ""
    payment_account_type: str = "checking"
    payment_routing_number: str = ""
    payment_account_last4: str = ""
    # Background check info
    bg_date_of_birth: str = ""
    bg_ssn_last4: str = ""
    bg_address_street: str = ""
    bg_address_city: str = ""
    bg_address_state: str = ""
    bg_address_zip: str = ""
    bg_consent: bool = False
    bg_consent_date: Optional[datetime] = None
    bg_check_status: str = "pending"  # pending, in_progress, approved, denied
    # Status
    registration_complete: bool = False
    is_approved: bool = False
    is_available: bool = False
    current_location_lat: Optional[float] = None
    current_location_lng: Optional[float] = None
    rating: float = 5.0
    total_jobs: int = 0
    completed_jobs: int = 0
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class DriverProfileUpdate(BaseModel):
    vehicle_make: Optional[str] = None
    vehicle_model: Optional[str] = None
    vehicle_year: Optional[str] = None
    vehicle_color: Optional[str] = None
    license_plate: Optional[str] = None
    is_available: Optional[bool] = None

class DriverLicenseUpdate(BaseModel):
    license_number: str
    license_state: str
    license_expiration: str
    license_class: str = "C"

class DriverInsuranceUpdate(BaseModel):
    insurance_provider: str
    insurance_policy_number: str
    insurance_expiration: str
    insurance_coverage: str = ""

class DriverVehicleUpdate(BaseModel):
    vehicle_make: str
    vehicle_model: str
    vehicle_year: str
    vehicle_color: str
    license_plate: str
    vehicle_vin: str = ""

class DriverPaymentUpdate(BaseModel):
    payment_account_holder: str
    payment_bank_name: str
    payment_account_type: str = "checking"
    payment_routing_number: str
    payment_account_number: str  # Will only store last 4

class DriverBackgroundUpdate(BaseModel):
    bg_date_of_birth: str
    bg_ssn: str  # Will only store last 4
    bg_address_street: str
    bg_address_city: str
    bg_address_state: str
    bg_address_zip: str
    bg_consent: bool

class DriverLocationUpdate(BaseModel):
    latitude: float
    longitude: float

# Customer Profile Models
class VehicleInfo(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    make: str
    model: str
    year: str
    color: str
    license_plate: Optional[str] = ""
    is_default: bool = False

class AddressInfo(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    street: str
    city: str
    state: str
    zip_code: str
    label: str = "Home"
    is_default: bool = False

class PaymentMethodInfo(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    card_last_four: str
    card_brand: str
    exp_month: int
    exp_year: int
    is_default: bool = False
    square_card_id: Optional[str] = None

class CustomerProfile(BaseModel):
    user_id: str
    vehicles: List[VehicleInfo] = []
    addresses: List[AddressInfo] = []
    payment_methods: List[PaymentMethodInfo] = []
    emergency_contact_name: Optional[str] = ""
    emergency_contact_phone: Optional[str] = ""
    notes: Optional[str] = ""
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class CustomerProfileUpdate(BaseModel):
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    notes: Optional[str] = None

class VehicleCreate(BaseModel):
    make: str
    model: str
    year: str
    color: str
    license_plate: Optional[str] = ""
    is_default: bool = False

class AddressCreate(BaseModel):
    street: str
    city: str
    state: str
    zip_code: str
    label: str = "Home"
    is_default: bool = False

# Service Request Models
class ServiceRequest(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    customer_name: Optional[str] = ""
    customer_phone: Optional[str] = ""
    service_type: str
    price: int = SERVICE_PRICE
    address: str
    city: str
    state: str
    zip_code: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    vehicle_make: str
    vehicle_model: str
    vehicle_year: str
    vehicle_color: str
    additional_notes: Optional[str] = ""
    status: str = "pending"  # pending, assigned, accepted, in_progress, completed, cancelled
    payment_status: str = "unpaid"  # unpaid, paid, refunded
    payment_id: Optional[str] = None
    driver_id: Optional[str] = None
    driver_name: Optional[str] = None
    driver_phone: Optional[str] = None
    driver_vehicle: Optional[str] = None
    eta_minutes: Optional[int] = None
    assigned_at: Optional[datetime] = None
    accepted_at: Optional[datetime] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    cancelled_at: Optional[datetime] = None
    cancellation_reason: Optional[str] = None
    rating: Optional[int] = None
    review: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class ServiceRequestCreate(BaseModel):
    service_type: str
    address: str
    city: str
    state: str
    zip_code: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    vehicle_make: str
    vehicle_model: str
    vehicle_year: str
    vehicle_color: str
    additional_notes: Optional[str] = ""

class StatusUpdate(BaseModel):
    status: str
    driver_id: Optional[str] = None
    driver_name: Optional[str] = None
    driver_phone: Optional[str] = None
    eta_minutes: Optional[int] = None
    cancellation_reason: Optional[str] = None

class RatingCreate(BaseModel):
    rating: int  # 1-5
    review: Optional[str] = ""

# Payment Models
class PaymentCreate(BaseModel):
    request_id: str
    source_id: str
    idempotency_key: str

# Admin Models
class AdminStats(BaseModel):
    total_customers: int
    total_drivers: int
    total_requests: int
    pending_requests: int
    active_requests: int
    completed_requests: int
    total_revenue: float
    available_drivers: int

# ==================== HELPERS ====================

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def generate_token() -> str:
    return secrets.token_urlsafe(32)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    if token not in active_tokens:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    token_data = active_tokens[token]
    user = await db.users.find_one({"id": token_data["user_id"]})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

async def get_current_driver(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    if token not in active_tokens:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    token_data = active_tokens[token]
    if token_data.get("role") != UserRole.DRIVER:
        raise HTTPException(status_code=403, detail="Driver access required")
    user = await db.users.find_one({"id": token_data["user_id"]})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

async def get_current_admin(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    if token not in active_tokens:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    token_data = active_tokens[token]
    if token_data.get("role") != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin access required")
    user = await db.users.find_one({"id": token_data["user_id"]})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

# ==================== AUTH ROUTES (Shared) ====================

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Validate role
    if user_data.role not in [UserRole.CUSTOMER, UserRole.DRIVER, UserRole.ADMIN]:
        raise HTTPException(status_code=400, detail="Invalid role")
    
    user_id = str(uuid.uuid4())
    user = {
        "id": user_id,
        "email": user_data.email,
        "password_hash": hash_password(user_data.password),
        "name": user_data.name,
        "phone": user_data.phone,
        "role": user_data.role,
        "created_at": datetime.utcnow()
    }
    await db.users.insert_one(user)
    
    # Create profile based on role
    if user_data.role == UserRole.CUSTOMER:
        profile = CustomerProfile(user_id=user_id)
        await db.customer_profiles.insert_one(profile.dict())
    elif user_data.role == UserRole.DRIVER:
        driver_profile = DriverProfile(user_id=user_id)
        await db.driver_profiles.insert_one(driver_profile.dict())
    
    token = generate_token()
    active_tokens[token] = {"user_id": user_id, "role": user_data.role}
    
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user_id,
            email=user_data.email,
            name=user_data.name,
            phone=user_data.phone,
            role=user_data.role,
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
    
    token = generate_token()
    active_tokens[token] = {"user_id": user["id"], "role": user.get("role", UserRole.CUSTOMER)}
    
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user["id"],
            email=user["email"],
            name=user["name"],
            phone=user["phone"],
            role=user.get("role", UserRole.CUSTOMER),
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
        role=user.get("role", UserRole.CUSTOMER),
        created_at=user["created_at"]
    )

@api_router.post("/auth/logout")
async def logout(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    if token in active_tokens:
        del active_tokens[token]
    return {"message": "Logged out successfully"}

# ==================== CUSTOMER PROFILE ROUTES ====================

@api_router.get("/profile")
async def get_profile(user=Depends(get_current_user)):
    profile = await db.customer_profiles.find_one({"user_id": user["id"]})
    if not profile:
        profile = CustomerProfile(user_id=user["id"])
        await db.customer_profiles.insert_one(profile.dict())
        profile = profile.dict()
    
    if "_id" in profile:
        del profile["_id"]
    return profile

@api_router.put("/profile")
async def update_profile(profile_update: CustomerProfileUpdate, user=Depends(get_current_user)):
    update_data = {"updated_at": datetime.utcnow()}
    
    if profile_update.emergency_contact_name is not None:
        update_data["emergency_contact_name"] = profile_update.emergency_contact_name
    if profile_update.emergency_contact_phone is not None:
        update_data["emergency_contact_phone"] = profile_update.emergency_contact_phone
    if profile_update.notes is not None:
        update_data["notes"] = profile_update.notes
    
    await db.customer_profiles.update_one(
        {"user_id": user["id"]},
        {"$set": update_data}
    )
    
    profile = await db.customer_profiles.find_one({"user_id": user["id"]})
    if "_id" in profile:
        del profile["_id"]
    return profile

# Vehicle management
@api_router.post("/profile/vehicles")
async def add_vehicle(vehicle: VehicleCreate, user=Depends(get_current_user)):
    vehicle_info = VehicleInfo(**vehicle.dict())
    
    if vehicle_info.is_default:
        await db.customer_profiles.update_one(
            {"user_id": user["id"]},
            {"$set": {"vehicles.$[].is_default": False}}
        )
    
    await db.customer_profiles.update_one(
        {"user_id": user["id"]},
        {
            "$push": {"vehicles": vehicle_info.dict()},
            "$set": {"updated_at": datetime.utcnow()}
        }
    )
    
    return {"message": "Vehicle added successfully", "vehicle": vehicle_info.dict()}

@api_router.delete("/profile/vehicles/{vehicle_id}")
async def delete_vehicle(vehicle_id: str, user=Depends(get_current_user)):
    await db.customer_profiles.update_one(
        {"user_id": user["id"]},
        {
            "$pull": {"vehicles": {"id": vehicle_id}},
            "$set": {"updated_at": datetime.utcnow()}
        }
    )
    return {"message": "Vehicle deleted successfully"}

# Address management
@api_router.post("/profile/addresses")
async def add_address(address: AddressCreate, user=Depends(get_current_user)):
    address_info = AddressInfo(**address.dict())
    
    if address_info.is_default:
        await db.customer_profiles.update_one(
            {"user_id": user["id"]},
            {"$set": {"addresses.$[].is_default": False}}
        )
    
    await db.customer_profiles.update_one(
        {"user_id": user["id"]},
        {
            "$push": {"addresses": address_info.dict()},
            "$set": {"updated_at": datetime.utcnow()}
        }
    )
    
    return {"message": "Address added successfully", "address": address_info.dict()}

@api_router.delete("/profile/addresses/{address_id}")
async def delete_address(address_id: str, user=Depends(get_current_user)):
    await db.customer_profiles.update_one(
        {"user_id": user["id"]},
        {
            "$pull": {"addresses": {"id": address_id}},
            "$set": {"updated_at": datetime.utcnow()}
        }
    )
    return {"message": "Address deleted successfully"}

# ==================== SERVICE PRICING ====================

@api_router.get("/services/pricing")
async def get_service_pricing():
    return {
        "services": [
            {"id": "flat_tire", "name": "Flat Tire Change", "price": SERVICE_PRICE, "description": "Professional tire change service"},
            {"id": "jump_start", "name": "Jump Start", "price": SERVICE_PRICE, "description": "Battery jump start service"},
            {"id": "fuel_delivery", "name": "Fuel Delivery", "price": SERVICE_PRICE, "description": "Emergency fuel delivery"},
            {"id": "lockout", "name": "Lockout Assistance", "price": SERVICE_PRICE, "description": "Vehicle lockout service"},
        ],
        "currency": "USD"
    }

# ==================== CUSTOMER SERVICE REQUEST ROUTES ====================

@api_router.post("/requests", response_model=ServiceRequest)
async def create_request(request_data: ServiceRequestCreate, user=Depends(get_current_user)):
    valid_services = ["flat_tire", "jump_start", "fuel_delivery", "lockout"]
    if request_data.service_type not in valid_services:
        raise HTTPException(status_code=400, detail="Invalid service type")
    
    active_request = await db.requests.find_one({
        "user_id": user["id"],
        "status": {"$in": ["pending", "assigned", "accepted", "in_progress"]}
    })
    if active_request:
        raise HTTPException(status_code=400, detail="You already have an active request")
    
    service_request = ServiceRequest(
        user_id=user["id"],
        customer_name=user["name"],
        customer_phone=user["phone"],
        price=SERVICE_PRICE,
        **request_data.dict()
    )
    await db.requests.insert_one(service_request.dict())
    
    return service_request

@api_router.get("/requests", response_model=List[ServiceRequest])
async def get_requests(user=Depends(get_current_user)):
    requests = await db.requests.find({"user_id": user["id"]}).sort("created_at", -1).to_list(100)
    return [ServiceRequest(**req) for req in requests]

@api_router.get("/requests/active", response_model=Optional[ServiceRequest])
async def get_active_request(user=Depends(get_current_user)):
    request = await db.requests.find_one({
        "user_id": user["id"],
        "status": {"$in": ["pending", "assigned", "accepted", "in_progress"]}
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
        {"$set": {
            "status": "cancelled",
            "cancelled_at": datetime.utcnow(),
            "cancellation_reason": "Cancelled by customer",
            "updated_at": datetime.utcnow()
        }}
    )
    return {"message": "Request cancelled successfully"}

@api_router.post("/requests/{request_id}/rate")
async def rate_request(request_id: str, rating_data: RatingCreate, user=Depends(get_current_user)):
    request = await db.requests.find_one({"id": request_id, "user_id": user["id"]})
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    if request["status"] != "completed":
        raise HTTPException(status_code=400, detail="Can only rate completed requests")
    
    if rating_data.rating < 1 or rating_data.rating > 5:
        raise HTTPException(status_code=400, detail="Rating must be between 1 and 5")
    
    await db.requests.update_one(
        {"id": request_id},
        {"$set": {
            "rating": rating_data.rating,
            "review": rating_data.review,
            "updated_at": datetime.utcnow()
        }}
    )
    
    # Update driver's average rating
    if request.get("driver_id"):
        driver_requests = await db.requests.find({
            "driver_id": request["driver_id"],
            "rating": {"$ne": None}
        }).to_list(1000)
        
        if driver_requests:
            avg_rating = sum(r["rating"] for r in driver_requests) / len(driver_requests)
            await db.driver_profiles.update_one(
                {"user_id": request["driver_id"]},
                {"$set": {"rating": round(avg_rating, 2)}}
            )
    
    return {"message": "Rating submitted successfully"}

# ==================== DRIVER APP ROUTES ====================

@driver_router.get("/profile")
async def get_driver_profile(user=Depends(get_current_driver)):
    profile = await db.driver_profiles.find_one({"user_id": user["id"]})
    if not profile:
        profile = DriverProfile(user_id=user["id"])
        await db.driver_profiles.insert_one(profile.dict())
        profile = profile.dict()
    
    if "_id" in profile:
        del profile["_id"]
    return profile

@driver_router.put("/profile")
async def update_driver_profile(profile_update: DriverProfileUpdate, user=Depends(get_current_driver)):
    update_data = {"updated_at": datetime.utcnow()}
    
    for field, value in profile_update.dict(exclude_none=True).items():
        update_data[field] = value
    
    await db.driver_profiles.update_one(
        {"user_id": user["id"]},
        {"$set": update_data}
    )
    
    profile = await db.driver_profiles.find_one({"user_id": user["id"]})
    if "_id" in profile:
        del profile["_id"]
    return profile

# Driver Registration Steps
@driver_router.put("/registration/license")
async def update_driver_license(data: DriverLicenseUpdate, user=Depends(get_current_driver)):
    """Step 1: Update driver's license information"""
    update_data = {
        "license_number": data.license_number,
        "license_state": data.license_state,
        "license_expiration": data.license_expiration,
        "license_class": data.license_class,
        "updated_at": datetime.utcnow()
    }
    
    await db.driver_profiles.update_one(
        {"user_id": user["id"]},
        {"$set": update_data}
    )
    
    return {"message": "License information saved", "step": "license"}

@driver_router.put("/registration/insurance")
async def update_driver_insurance(data: DriverInsuranceUpdate, user=Depends(get_current_driver)):
    """Step 2: Update driver's insurance information"""
    update_data = {
        "insurance_provider": data.insurance_provider,
        "insurance_policy_number": data.insurance_policy_number,
        "insurance_expiration": data.insurance_expiration,
        "insurance_coverage": data.insurance_coverage,
        "updated_at": datetime.utcnow()
    }
    
    await db.driver_profiles.update_one(
        {"user_id": user["id"]},
        {"$set": update_data}
    )
    
    return {"message": "Insurance information saved", "step": "insurance"}

@driver_router.put("/registration/vehicle")
async def update_driver_vehicle(data: DriverVehicleUpdate, user=Depends(get_current_driver)):
    """Step 3: Update driver's vehicle information"""
    update_data = {
        "vehicle_make": data.vehicle_make,
        "vehicle_model": data.vehicle_model,
        "vehicle_year": data.vehicle_year,
        "vehicle_color": data.vehicle_color,
        "license_plate": data.license_plate,
        "vehicle_vin": data.vehicle_vin,
        "updated_at": datetime.utcnow()
    }
    
    await db.driver_profiles.update_one(
        {"user_id": user["id"]},
        {"$set": update_data}
    )
    
    return {"message": "Vehicle information saved", "step": "vehicle"}

@driver_router.put("/registration/payment")
async def update_driver_payment(data: DriverPaymentUpdate, user=Depends(get_current_driver)):
    """Step 4: Update driver's payment information"""
    # Only store last 4 digits of account number for security
    account_last4 = data.payment_account_number[-4:] if len(data.payment_account_number) >= 4 else data.payment_account_number
    
    update_data = {
        "payment_account_holder": data.payment_account_holder,
        "payment_bank_name": data.payment_bank_name,
        "payment_account_type": data.payment_account_type,
        "payment_routing_number": data.payment_routing_number,
        "payment_account_last4": account_last4,
        "updated_at": datetime.utcnow()
    }
    
    await db.driver_profiles.update_one(
        {"user_id": user["id"]},
        {"$set": update_data}
    )
    
    return {"message": "Payment information saved", "step": "payment"}

@driver_router.put("/registration/background")
async def update_driver_background(data: DriverBackgroundUpdate, user=Depends(get_current_driver)):
    """Step 5: Update driver's background check information"""
    # Only store last 4 digits of SSN for security
    ssn_last4 = data.bg_ssn[-4:] if len(data.bg_ssn) >= 4 else data.bg_ssn
    
    update_data = {
        "bg_date_of_birth": data.bg_date_of_birth,
        "bg_ssn_last4": ssn_last4,
        "bg_address_street": data.bg_address_street,
        "bg_address_city": data.bg_address_city,
        "bg_address_state": data.bg_address_state,
        "bg_address_zip": data.bg_address_zip,
        "bg_consent": data.bg_consent,
        "bg_consent_date": datetime.utcnow() if data.bg_consent else None,
        "bg_check_status": "pending",
        "registration_complete": True,
        "updated_at": datetime.utcnow()
    }
    
    await db.driver_profiles.update_one(
        {"user_id": user["id"]},
        {"$set": update_data}
    )
    
    return {"message": "Background check information saved. Your application is under review.", "step": "complete"}

@driver_router.get("/registration/status")
async def get_registration_status(user=Depends(get_current_driver)):
    """Get driver's registration completion status"""
    profile = await db.driver_profiles.find_one({"user_id": user["id"]})
    
    if not profile:
        return {"status": "not_started", "next_step": "license"}
    
    steps_completed = {
        "license": bool(profile.get("license_number")),
        "insurance": bool(profile.get("insurance_provider")),
        "vehicle": bool(profile.get("vehicle_make")),
        "payment": bool(profile.get("payment_account_holder")),
        "background": bool(profile.get("bg_consent")),
    }
    
    # Determine next step
    next_step = None
    for step, completed in steps_completed.items():
        if not completed:
            next_step = step
            break
    
    return {
        "status": "complete" if all(steps_completed.values()) else "incomplete",
        "steps_completed": steps_completed,
        "next_step": next_step,
        "registration_complete": profile.get("registration_complete", False),
        "is_approved": profile.get("is_approved", False),
        "bg_check_status": profile.get("bg_check_status", "pending")
    }

@driver_router.post("/location")
async def update_driver_location(location: DriverLocationUpdate, user=Depends(get_current_driver)):
    await db.driver_profiles.update_one(
        {"user_id": user["id"]},
        {"$set": {
            "current_location_lat": location.latitude,
            "current_location_lng": location.longitude,
            "updated_at": datetime.utcnow()
        }}
    )
    return {"message": "Location updated"}

@driver_router.post("/availability")
async def toggle_availability(is_available: bool, user=Depends(get_current_driver)):
    await db.driver_profiles.update_one(
        {"user_id": user["id"]},
        {"$set": {"is_available": is_available, "updated_at": datetime.utcnow()}}
    )
    return {"message": f"Availability set to {is_available}"}

@driver_router.get("/requests/available")
async def get_available_requests(user=Depends(get_current_driver)):
    """Get pending requests that driver can accept"""
    requests = await db.requests.find({
        "status": "pending"
    }).sort("created_at", 1).to_list(50)
    
    return [ServiceRequest(**req) for req in requests]

@driver_router.get("/requests/assigned")
async def get_assigned_requests(user=Depends(get_current_driver)):
    """Get requests assigned to this driver"""
    requests = await db.requests.find({
        "driver_id": user["id"],
        "status": {"$in": ["assigned", "accepted", "in_progress"]}
    }).sort("created_at", -1).to_list(50)
    
    return [ServiceRequest(**req) for req in requests]

@driver_router.get("/requests/history")
async def get_driver_request_history(user=Depends(get_current_driver)):
    """Get completed/cancelled requests for this driver"""
    requests = await db.requests.find({
        "driver_id": user["id"],
        "status": {"$in": ["completed", "cancelled"]}
    }).sort("created_at", -1).to_list(100)
    
    return [ServiceRequest(**req) for req in requests]

@driver_router.post("/requests/{request_id}/accept")
async def accept_request(request_id: str, eta_minutes: int = 15, user=Depends(get_current_driver)):
    """Driver accepts a pending request"""
    request = await db.requests.find_one({"id": request_id})
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    if request["status"] != "pending":
        raise HTTPException(status_code=400, detail="Request is no longer available")
    
    # Get driver profile for vehicle info
    driver_profile = await db.driver_profiles.find_one({"user_id": user["id"]})
    driver_vehicle = ""
    if driver_profile:
        driver_vehicle = f"{driver_profile.get('vehicle_year', '')} {driver_profile.get('vehicle_make', '')} {driver_profile.get('vehicle_model', '')} ({driver_profile.get('vehicle_color', '')})"
    
    await db.requests.update_one(
        {"id": request_id},
        {"$set": {
            "status": "assigned",
            "driver_id": user["id"],
            "driver_name": user["name"],
            "driver_phone": user["phone"],
            "driver_vehicle": driver_vehicle.strip(),
            "eta_minutes": eta_minutes,
            "assigned_at": datetime.utcnow(),
            "accepted_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }}
    )
    
    # Update driver stats
    await db.driver_profiles.update_one(
        {"user_id": user["id"]},
        {"$inc": {"total_jobs": 1}}
    )
    
    return {"message": "Request accepted successfully"}

@driver_router.post("/requests/{request_id}/start")
async def start_service(request_id: str, user=Depends(get_current_driver)):
    """Driver marks service as started (arrived at location)"""
    request = await db.requests.find_one({"id": request_id, "driver_id": user["id"]})
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    if request["status"] not in ["assigned", "accepted"]:
        raise HTTPException(status_code=400, detail="Cannot start service in current status")
    
    await db.requests.update_one(
        {"id": request_id},
        {"$set": {
            "status": "in_progress",
            "started_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }}
    )
    
    return {"message": "Service started"}

@driver_router.post("/requests/{request_id}/complete")
async def complete_service(request_id: str, user=Depends(get_current_driver)):
    """Driver marks service as completed"""
    request = await db.requests.find_one({"id": request_id, "driver_id": user["id"]})
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    if request["status"] != "in_progress":
        raise HTTPException(status_code=400, detail="Service must be in progress to complete")
    
    await db.requests.update_one(
        {"id": request_id},
        {"$set": {
            "status": "completed",
            "completed_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }}
    )
    
    # Update driver stats
    await db.driver_profiles.update_one(
        {"user_id": user["id"]},
        {"$inc": {"completed_jobs": 1}}
    )
    
    return {"message": "Service completed"}

@driver_router.post("/requests/{request_id}/cancel")
async def driver_cancel_request(request_id: str, reason: str = "", user=Depends(get_current_driver)):
    """Driver cancels an assigned request"""
    request = await db.requests.find_one({"id": request_id, "driver_id": user["id"]})
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    if request["status"] not in ["assigned", "accepted"]:
        raise HTTPException(status_code=400, detail="Cannot cancel request in current status")
    
    await db.requests.update_one(
        {"id": request_id},
        {"$set": {
            "status": "pending",  # Return to pending so another driver can accept
            "driver_id": None,
            "driver_name": None,
            "driver_phone": None,
            "driver_vehicle": None,
            "eta_minutes": None,
            "assigned_at": None,
            "accepted_at": None,
            "cancellation_reason": f"Driver cancelled: {reason}",
            "updated_at": datetime.utcnow()
        }}
    )
    
    return {"message": "Request cancelled and returned to pending"}

@driver_router.get("/stats")
async def get_driver_stats(user=Depends(get_current_driver)):
    """Get driver statistics"""
    profile = await db.driver_profiles.find_one({"user_id": user["id"]})
    
    today = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    today_completed = await db.requests.count_documents({
        "driver_id": user["id"],
        "status": "completed",
        "completed_at": {"$gte": today}
    })
    
    today_earnings = today_completed * SERVICE_PRICE
    
    return {
        "total_jobs": profile.get("total_jobs", 0) if profile else 0,
        "completed_jobs": profile.get("completed_jobs", 0) if profile else 0,
        "rating": profile.get("rating", 5.0) if profile else 5.0,
        "is_available": profile.get("is_available", False) if profile else False,
        "today_completed": today_completed,
        "today_earnings": today_earnings
    }

# ==================== ADMIN APP ROUTES ====================

@admin_router.get("/stats", response_model=AdminStats)
async def get_admin_stats(user=Depends(get_current_admin)):
    """Get overall system statistics"""
    total_customers = await db.users.count_documents({"role": UserRole.CUSTOMER})
    total_drivers = await db.users.count_documents({"role": UserRole.DRIVER})
    total_requests = await db.requests.count_documents({})
    pending_requests = await db.requests.count_documents({"status": "pending"})
    active_requests = await db.requests.count_documents({"status": {"$in": ["assigned", "accepted", "in_progress"]}})
    completed_requests = await db.requests.count_documents({"status": "completed"})
    available_drivers = await db.driver_profiles.count_documents({"is_available": True})
    
    total_revenue = completed_requests * SERVICE_PRICE
    
    return AdminStats(
        total_customers=total_customers,
        total_drivers=total_drivers,
        total_requests=total_requests,
        pending_requests=pending_requests,
        active_requests=active_requests,
        completed_requests=completed_requests,
        total_revenue=total_revenue,
        available_drivers=available_drivers
    )

@admin_router.get("/customers")
async def get_all_customers(skip: int = 0, limit: int = 50, user=Depends(get_current_admin)):
    """Get all customers with pagination"""
    customers = await db.users.find({"role": UserRole.CUSTOMER}).skip(skip).limit(limit).to_list(limit)
    
    result = []
    for customer in customers:
        profile = await db.customer_profiles.find_one({"user_id": customer["id"]})
        request_count = await db.requests.count_documents({"user_id": customer["id"]})
        
        result.append({
            "id": customer["id"],
            "name": customer["name"],
            "email": customer["email"],
            "phone": customer["phone"],
            "created_at": customer["created_at"],
            "total_requests": request_count,
            "vehicles_count": len(profile.get("vehicles", [])) if profile else 0,
            "addresses_count": len(profile.get("addresses", [])) if profile else 0
        })
    
    return result

@admin_router.get("/customers/{customer_id}")
async def get_customer_details(customer_id: str, user=Depends(get_current_admin)):
    """Get detailed customer information"""
    customer = await db.users.find_one({"id": customer_id, "role": UserRole.CUSTOMER})
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    profile = await db.customer_profiles.find_one({"user_id": customer_id})
    requests = await db.requests.find({"user_id": customer_id}).sort("created_at", -1).to_list(100)
    
    return {
        "user": {
            "id": customer["id"],
            "name": customer["name"],
            "email": customer["email"],
            "phone": customer["phone"],
            "created_at": customer["created_at"]
        },
        "profile": profile if profile else {},
        "requests": [ServiceRequest(**r).dict() for r in requests]
    }

@admin_router.get("/drivers")
async def get_all_drivers(skip: int = 0, limit: int = 50, user=Depends(get_current_admin)):
    """Get all drivers with pagination"""
    drivers = await db.users.find({"role": UserRole.DRIVER}).skip(skip).limit(limit).to_list(limit)
    
    result = []
    for driver in drivers:
        profile = await db.driver_profiles.find_one({"user_id": driver["id"]})
        
        result.append({
            "id": driver["id"],
            "name": driver["name"],
            "email": driver["email"],
            "phone": driver["phone"],
            "created_at": driver["created_at"],
            "is_available": profile.get("is_available", False) if profile else False,
            "rating": profile.get("rating", 5.0) if profile else 5.0,
            "total_jobs": profile.get("total_jobs", 0) if profile else 0,
            "completed_jobs": profile.get("completed_jobs", 0) if profile else 0,
            "vehicle": f"{profile.get('vehicle_year', '')} {profile.get('vehicle_make', '')} {profile.get('vehicle_model', '')}" if profile else ""
        })
    
    return result

@admin_router.get("/drivers/{driver_id}")
async def get_driver_details(driver_id: str, user=Depends(get_current_admin)):
    """Get detailed driver information"""
    driver = await db.users.find_one({"id": driver_id, "role": UserRole.DRIVER})
    if not driver:
        raise HTTPException(status_code=404, detail="Driver not found")
    
    profile = await db.driver_profiles.find_one({"user_id": driver_id})
    requests = await db.requests.find({"driver_id": driver_id}).sort("created_at", -1).to_list(100)
    
    return {
        "user": {
            "id": driver["id"],
            "name": driver["name"],
            "email": driver["email"],
            "phone": driver["phone"],
            "created_at": driver["created_at"]
        },
        "profile": profile if profile else {},
        "requests": [ServiceRequest(**r).dict() for r in requests]
    }

@admin_router.get("/requests")
async def get_all_requests(
    status: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
    user=Depends(get_current_admin)
):
    """Get all requests with optional status filter"""
    query = {}
    if status:
        query["status"] = status
    
    requests = await db.requests.find(query).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    return [ServiceRequest(**r) for r in requests]

@admin_router.get("/requests/{request_id}")
async def get_request_details(request_id: str, user=Depends(get_current_admin)):
    """Get detailed request information"""
    request = await db.requests.find_one({"id": request_id})
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    customer = await db.users.find_one({"id": request["user_id"]})
    driver = None
    if request.get("driver_id"):
        driver = await db.users.find_one({"id": request["driver_id"]})
    
    return {
        "request": ServiceRequest(**request).dict(),
        "customer": {
            "id": customer["id"],
            "name": customer["name"],
            "email": customer["email"],
            "phone": customer["phone"]
        } if customer else None,
        "driver": {
            "id": driver["id"],
            "name": driver["name"],
            "email": driver["email"],
            "phone": driver["phone"]
        } if driver else None
    }

@admin_router.post("/requests/{request_id}/assign")
async def admin_assign_driver(request_id: str, driver_id: str, user=Depends(get_current_admin)):
    """Admin manually assigns a driver to a request"""
    request = await db.requests.find_one({"id": request_id})
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    driver = await db.users.find_one({"id": driver_id, "role": UserRole.DRIVER})
    if not driver:
        raise HTTPException(status_code=404, detail="Driver not found")
    
    driver_profile = await db.driver_profiles.find_one({"user_id": driver_id})
    driver_vehicle = ""
    if driver_profile:
        driver_vehicle = f"{driver_profile.get('vehicle_year', '')} {driver_profile.get('vehicle_make', '')} {driver_profile.get('vehicle_model', '')}"
    
    await db.requests.update_one(
        {"id": request_id},
        {"$set": {
            "status": "assigned",
            "driver_id": driver_id,
            "driver_name": driver["name"],
            "driver_phone": driver["phone"],
            "driver_vehicle": driver_vehicle.strip(),
            "assigned_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }}
    )
    
    await db.driver_profiles.update_one(
        {"user_id": driver_id},
        {"$inc": {"total_jobs": 1}}
    )
    
    return {"message": "Driver assigned successfully"}

@admin_router.post("/requests/{request_id}/status")
async def admin_update_status(request_id: str, status_update: StatusUpdate, user=Depends(get_current_admin)):
    """Admin updates request status"""
    request = await db.requests.find_one({"id": request_id})
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    
    valid_statuses = ["pending", "assigned", "accepted", "in_progress", "completed", "cancelled"]
    if status_update.status not in valid_statuses:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    update_data = {
        "status": status_update.status,
        "updated_at": datetime.utcnow()
    }
    
    if status_update.status == "completed":
        update_data["completed_at"] = datetime.utcnow()
    elif status_update.status == "cancelled":
        update_data["cancelled_at"] = datetime.utcnow()
        update_data["cancellation_reason"] = status_update.cancellation_reason or "Cancelled by admin"
    
    await db.requests.update_one({"id": request_id}, {"$set": update_data})
    
    return {"message": "Status updated successfully"}

@admin_router.delete("/customers/{customer_id}")
async def delete_customer(customer_id: str, user=Depends(get_current_admin)):
    """Soft delete a customer (deactivate)"""
    await db.users.update_one(
        {"id": customer_id},
        {"$set": {"is_active": False, "updated_at": datetime.utcnow()}}
    )
    return {"message": "Customer deactivated"}

@admin_router.delete("/drivers/{driver_id}")
async def delete_driver(driver_id: str, user=Depends(get_current_admin)):
    """Soft delete a driver (deactivate)"""
    await db.users.update_one(
        {"id": driver_id},
        {"$set": {"is_active": False, "updated_at": datetime.utcnow()}}
    )
    await db.driver_profiles.update_one(
        {"user_id": driver_id},
        {"$set": {"is_available": False}}
    )
    return {"message": "Driver deactivated"}

# ==================== PAYMENT ROUTES ====================

@api_router.get("/payments/config")
async def get_payment_config():
    return {
        "application_id": os.environ.get('SQUARE_APPLICATION_ID', ''),
        "location_id": SQUARE_LOCATION_ID,
        "environment": SQUARE_ENVIRONMENT
    }

@api_router.post("/payments/process")
async def process_payment(payment: PaymentCreate, user=Depends(get_current_user)):
    request = await db.requests.find_one({"id": payment.request_id, "user_id": user["id"]})
    if not request:
        raise HTTPException(status_code=404, detail="Service request not found")
    
    if request.get("payment_status") == "paid":
        raise HTTPException(status_code=400, detail="This request has already been paid")
    
    existing_payment = await db.payments.find_one({"idempotency_key": payment.idempotency_key})
    if existing_payment:
        return {
            "success": True,
            "message": "Payment already processed",
            "payment_id": existing_payment.get("square_payment_id")
        }
    
    try:
        from square.client import Client
        
        square_client = Client(
            access_token=SQUARE_ACCESS_TOKEN,
            environment=SQUARE_ENVIRONMENT
        )
        
        amount_cents = SERVICE_PRICE * 100
        
        result = square_client.payments.create_payment(
            body={
                "source_id": payment.source_id,
                "amount_money": {
                    "amount": amount_cents,
                    "currency": "USD"
                },
                "idempotency_key": payment.idempotency_key,
                "location_id": SQUARE_LOCATION_ID,
                "reference_id": payment.request_id
            }
        )
        
        if result.is_success():
            square_payment = result.body.get("payment", {})
            
            payment_record = {
                "id": str(uuid.uuid4()),
                "user_id": user["id"],
                "request_id": payment.request_id,
                "square_payment_id": square_payment.get("id"),
                "amount": SERVICE_PRICE,
                "currency": "USD",
                "status": square_payment.get("status"),
                "idempotency_key": payment.idempotency_key,
                "card_brand": square_payment.get("card_details", {}).get("card", {}).get("card_brand"),
                "card_last_four": square_payment.get("card_details", {}).get("card", {}).get("last_4"),
                "created_at": datetime.utcnow()
            }
            await db.payments.insert_one(payment_record)
            
            await db.requests.update_one(
                {"id": payment.request_id},
                {"$set": {
                    "payment_status": "paid",
                    "payment_id": square_payment.get("id"),
                    "updated_at": datetime.utcnow()
                }}
            )
            
            return {
                "success": True,
                "message": "Payment processed successfully",
                "payment_id": square_payment.get("id"),
                "status": square_payment.get("status")
            }
        else:
            error_message = "Payment failed"
            if result.errors:
                error_message = result.errors[0].get("detail", error_message)
            raise HTTPException(status_code=400, detail=error_message)
            
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Payment error: {str(e)}")
        raise HTTPException(status_code=500, detail="Payment processing failed")

@api_router.get("/payments/history")
async def get_payment_history(user=Depends(get_current_user)):
    payments = await db.payments.find({"user_id": user["id"]}).sort("created_at", -1).to_list(100)
    
    for payment in payments:
        if "_id" in payment:
            del payment["_id"]
    
    return {"payments": payments}

# ==================== HEALTH CHECK ====================

@api_router.get("/")
async def root():
    return {
        "message": "Rushing Roadside API",
        "version": "2.0.0",
        "status": "healthy",
        "service_price": SERVICE_PRICE,
        "apps": ["customer", "driver", "admin"]
    }

@api_router.get("/health")
async def health():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}

# Include all routers
app.include_router(api_router)
app.include_router(driver_router)
app.include_router(admin_router)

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
