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
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()

# Simple token storage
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
    label: str = "Home"  # Home, Work, Other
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
    service_type: str
    price: int = SERVICE_PRICE
    address: str
    city: str
    state: str
    zip_code: str
    vehicle_make: str
    vehicle_model: str
    vehicle_year: str
    vehicle_color: str
    additional_notes: Optional[str] = ""
    status: str = "pending"
    payment_status: str = "unpaid"  # unpaid, paid, refunded
    payment_id: Optional[str] = None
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

# Payment Models
class PaymentCreate(BaseModel):
    request_id: str
    source_id: str  # Square payment token/nonce
    idempotency_key: str

class PaymentCardCreate(BaseModel):
    card_nonce: str  # From Square Web Payments SDK
    cardholder_name: str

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
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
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
    
    # Create empty customer profile
    profile = CustomerProfile(user_id=user_id)
    await db.customer_profiles.insert_one(profile.dict())
    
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

@api_router.put("/auth/me")
async def update_user(
    name: Optional[str] = None,
    phone: Optional[str] = None,
    user=Depends(get_current_user)
):
    update_data = {}
    if name:
        update_data["name"] = name
    if phone:
        update_data["phone"] = phone
    
    if update_data:
        await db.users.update_one(
            {"id": user["id"]},
            {"$set": update_data}
        )
    
    updated_user = await db.users.find_one({"id": user["id"]})
    return UserResponse(
        id=updated_user["id"],
        email=updated_user["email"],
        name=updated_user["name"],
        phone=updated_user["phone"],
        created_at=updated_user["created_at"]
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
        # Create profile if doesn't exist
        profile = CustomerProfile(user_id=user["id"])
        await db.customer_profiles.insert_one(profile.dict())
        profile = profile.dict()
    
    # Remove MongoDB _id field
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
    
    # If this is default, unset other defaults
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

@api_router.put("/profile/vehicles/{vehicle_id}/default")
async def set_default_vehicle(vehicle_id: str, user=Depends(get_current_user)):
    # Unset all defaults first
    await db.customer_profiles.update_one(
        {"user_id": user["id"]},
        {"$set": {"vehicles.$[].is_default": False}}
    )
    
    # Set the specified vehicle as default
    await db.customer_profiles.update_one(
        {"user_id": user["id"], "vehicles.id": vehicle_id},
        {"$set": {"vehicles.$.is_default": True, "updated_at": datetime.utcnow()}}
    )
    
    return {"message": "Default vehicle updated"}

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

@api_router.put("/profile/addresses/{address_id}/default")
async def set_default_address(address_id: str, user=Depends(get_current_user)):
    await db.customer_profiles.update_one(
        {"user_id": user["id"]},
        {"$set": {"addresses.$[].is_default": False}}
    )
    
    await db.customer_profiles.update_one(
        {"user_id": user["id"], "addresses.id": address_id},
        {"$set": {"addresses.$.is_default": True, "updated_at": datetime.utcnow()}}
    )
    
    return {"message": "Default address updated"}

# ==================== SERVICE PRICING ====================

@api_router.get("/services/pricing")
async def get_service_pricing():
    """Get pricing for all services"""
    return {
        "services": [
            {"id": "flat_tire", "name": "Flat Tire Change", "price": SERVICE_PRICE, "description": "Professional tire change service"},
            {"id": "jump_start", "name": "Jump Start", "price": SERVICE_PRICE, "description": "Battery jump start service"},
            {"id": "fuel_delivery", "name": "Fuel Delivery", "price": SERVICE_PRICE, "description": "Emergency fuel delivery"},
            {"id": "lockout", "name": "Lockout Assistance", "price": SERVICE_PRICE, "description": "Vehicle lockout service"},
        ],
        "currency": "USD"
    }

# ==================== PAYMENT ROUTES ====================

@api_router.get("/payments/config")
async def get_payment_config():
    """Get Square payment configuration for frontend"""
    return {
        "application_id": os.environ.get('SQUARE_APPLICATION_ID', ''),
        "location_id": SQUARE_LOCATION_ID,
        "environment": SQUARE_ENVIRONMENT
    }

@api_router.post("/payments/process")
async def process_payment(payment: PaymentCreate, user=Depends(get_current_user)):
    """Process a payment for a service request"""
    # Get the service request
    request = await db.requests.find_one({"id": payment.request_id, "user_id": user["id"]})
    if not request:
        raise HTTPException(status_code=404, detail="Service request not found")
    
    if request.get("payment_status") == "paid":
        raise HTTPException(status_code=400, detail="This request has already been paid")
    
    # Check for idempotency
    existing_payment = await db.payments.find_one({"idempotency_key": payment.idempotency_key})
    if existing_payment:
        return {
            "success": True,
            "message": "Payment already processed",
            "payment_id": existing_payment.get("square_payment_id")
        }
    
    try:
        # Initialize Square client
        from square.client import Client
        
        square_client = Client(
            access_token=SQUARE_ACCESS_TOKEN,
            environment=SQUARE_ENVIRONMENT
        )
        
        # Create payment
        amount_cents = SERVICE_PRICE * 100  # Convert to cents
        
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
            
            # Store payment record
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
            
            # Update service request
            await db.requests.update_one(
                {"id": payment.request_id},
                {
                    "$set": {
                        "payment_status": "paid",
                        "payment_id": square_payment.get("id"),
                        "updated_at": datetime.utcnow()
                    }
                }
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
    """Get payment history for current user"""
    payments = await db.payments.find({"user_id": user["id"]}).sort("created_at", -1).to_list(100)
    
    for payment in payments:
        if "_id" in payment:
            del payment["_id"]
    
    return {"payments": payments}

# ==================== SERVICE REQUEST ROUTES ====================

@api_router.post("/requests", response_model=ServiceRequest)
async def create_request(request_data: ServiceRequestCreate, user=Depends(get_current_user)):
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
    
    service_request = ServiceRequest(
        user_id=user["id"],
        price=SERVICE_PRICE,
        **request_data.dict()
    )
    await db.requests.insert_one(service_request.dict())
    
    # Simulate driver assignment
    import asyncio
    asyncio.create_task(simulate_driver_assignment(service_request.id))
    
    return service_request

async def simulate_driver_assignment(request_id: str):
    """Simulate driver assignment after 5 seconds"""
    import asyncio
    await asyncio.sleep(5)
    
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

# ==================== HEALTH CHECK ====================

@api_router.get("/")
async def root():
    return {"message": "Rushing Roadside API", "status": "healthy", "service_price": SERVICE_PRICE}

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
