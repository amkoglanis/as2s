from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import requests

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Secret
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# ============== MODELS ==============

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    telegram_username: Optional[str] = None
    whatsapp_number: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class PasswordChange(BaseModel):
    old_password: str
    new_password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    full_name: str
    telegram_username: Optional[str] = None
    telegram_bot_token: Optional[str] = None
    telegram_chat_id: Optional[str] = None
    whatsapp_number: Optional[str] = None
    balance: float = 0.0
    is_admin: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class FBAccount(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    category_name: str  # e.g., "50 Dolar Limitli Hesaplar"
    fb_id: str
    email: str
    password: str
    cookie: str
    price: float  # TL
    is_sold: bool = False
    sold_to: Optional[str] = None
    sold_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class FBAccountCreate(BaseModel):
    category_name: str
    fb_id: str
    email: str
    password: str
    cookie: str
    price: float

class AdCampaign(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    user_email: str
    account_id: str
    campaign_type: str  # website, whatsapp, lead
    daily_budget: float  # TL per day
    duration_days: int
    target_country: Optional[str] = None
    target_url: Optional[str] = None
    whatsapp_number: Optional[str] = None
    ad_title: str
    ad_description: str
    target_age_group: str
    form_questions: Optional[str] = None  # For lead ads
    ad_image_url: Optional[str] = None
    ad_video_url: Optional[str] = None
    status: str = "pending"  # pending, reviewing, approved, active, completed, rejected
    # Statistics
    impressions: int = 0
    clicks: int = 0
    leads: int = 0
    spent: float = 0.0
    lead_data: Optional[str] = None  # JSON string of leads
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    reviewed_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

class AdCampaignCreate(BaseModel):
    account_id: str
    campaign_type: str
    daily_budget: float
    duration_days: int
    target_country: Optional[str] = None
    target_url: Optional[str] = None
    whatsapp_number: Optional[str] = None
    ad_title: str
    ad_description: str
    target_age_group: str
    form_questions: Optional[str] = None
    ad_image_url: Optional[str] = None
    ad_video_url: Optional[str] = None

class AdCampaignUpdate(BaseModel):
    status: Optional[str] = None
    impressions: Optional[int] = None
    clicks: Optional[int] = None
    leads: Optional[int] = None
    spent: Optional[float] = None

class LeadDataAdd(BaseModel):
    lead_info: str  # JSON formatted lead data

class SupportTicket(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    user_email: str
    subject: str
    status: str = "open"  # open, closed
    messages: List[dict] = []  # [{sender: 'user'/'admin', message: 'text', timestamp: 'iso'}]
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: Optional[datetime] = None

class SupportTicketCreate(BaseModel):
    subject: str
    message: str

class SupportTicketReply(BaseModel):
    message: str

class PaymentRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    amount_usdt: float
    amount_tl: float
    usdt_rate: float
    status: str = "pending"  # pending, approved, rejected
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    reviewed_at: Optional[datetime] = None

class PaymentRequestCreate(BaseModel):
    amount_usdt: float

class AdminSettings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = "admin_settings"
    telegram_bot_token: Optional[str] = None
    telegram_chat_id: Optional[str] = None
    usdt_wallet_address: Optional[str] = None
    usdt_qr_code_base64: Optional[str] = None  # Base64 encoded image
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AdminSettingsUpdate(BaseModel):
    telegram_bot_token: Optional[str] = None
    telegram_chat_id: Optional[str] = None
    usdt_wallet_address: Optional[str] = None
    usdt_qr_code_base64: Optional[str] = None

# ============== HELPER FUNCTIONS ==============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, is_admin: bool) -> str:
    payload = {
        'user_id': user_id,
        'is_admin': is_admin,
        'exp': datetime.now(timezone.utc) + timedelta(days=30)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def verify_token(token: str):
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token süresi doldu")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Geçersiz token")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    payload = verify_token(token)
    user = await db.users.find_one({"id": payload['user_id']}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")
    return User(**user)

async def get_admin_user(user: User = Depends(get_current_user)):
    if not user.is_admin:
        raise HTTPException(status_code=403, detail="Yetkiniz yok")
    return user

def get_usdt_try_rate():
    try:
        response = requests.get('https://api.binance.com/api/v3/ticker/price?symbol=USDTTRY', timeout=5)
        data = response.json()
        return float(data['price'])
    except:
        return 34.50  # Fallback rate

def try_to_usd(try_amount):
    rate = get_usdt_try_rate()
    return round(try_amount / rate, 2)

async def send_telegram_notification(message: str):
    settings = await db.admin_settings.find_one({"id": "admin_settings"}, {"_id": 0})
    if settings and settings.get('telegram_bot_token') and settings.get('telegram_chat_id'):
        try:
            url = f"https://api.telegram.org/bot{settings['telegram_bot_token']}/sendMessage"
            requests.post(url, json={
                'chat_id': settings['telegram_chat_id'],
                'text': message
            }, timeout=5)
        except:
            pass

async def send_user_telegram_notification(user_id: str, message: str):
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if user and user.get('telegram_bot_token') and user.get('telegram_chat_id'):
        try:
            url = f"https://api.telegram.org/bot{user['telegram_bot_token']}/sendMessage"
            requests.post(url, json={
                'chat_id': user['telegram_chat_id'],
                'text': message
            }, timeout=5)
        except:
            pass

# ============== AUTH ROUTES ==============

@api_router.post("/auth/register")
async def register(data: UserRegister):
    existing = await db.users.find_one({"email": data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Bu email zaten kayıtlı")
    
    user = User(
        email=data.email,
        full_name=data.full_name,
        telegram_username=data.telegram_username,
        whatsapp_number=data.whatsapp_number
    )
    
    doc = user.model_dump()
    doc['password'] = hash_password(data.password)
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.users.insert_one(doc)
    token = create_token(user.id, user.is_admin)
    
    return {"token": token, "user": user}

@api_router.post("/auth/login")
async def login(data: UserLogin):
    user_doc = await db.users.find_one({"email": data.email}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Email veya şifre hatalı")
    
    if not verify_password(data.password, user_doc['password']):
        raise HTTPException(status_code=401, detail="Email veya şifre hatalı")
    
    user = User(**user_doc)
    token = create_token(user.id, user.is_admin)
    
    return {"token": token, "user": user}

@api_router.get("/auth/me", response_model=User)
async def get_me(user: User = Depends(get_current_user)):
    return user

@api_router.put("/auth/update-telegram")
async def update_telegram(
    telegram_bot_token: str = None, 
    telegram_chat_id: str = None,
    user: User = Depends(get_current_user)
):
    update_data = {}
    if telegram_bot_token:
        update_data['telegram_bot_token'] = telegram_bot_token
    if telegram_chat_id:
        update_data['telegram_chat_id'] = telegram_chat_id
    
    if update_data:
        await db.users.update_one(
            {"id": user.id},
            {"$set": update_data}
        )
    
    return {"message": "Telegram bilgileri güncellendi"}

@api_router.post("/auth/change-password")
async def change_password(data: PasswordChange, user: User = Depends(get_current_user)):
    # Get user with password
    user_doc = await db.users.find_one({"id": user.id}, {"_id": 0})
    
    # Verify old password
    if not verify_password(data.old_password, user_doc['password']):
        raise HTTPException(status_code=400, detail="Mevcut şifre hatalı")
    
    # Hash new password
    new_hashed = hash_password(data.new_password)
    
    # Update
    await db.users.update_one(
        {"id": user.id},
        {"$set": {"password": new_hashed}}
    )
    
    return {"message": "Şifreniz başarıyla değiştirildi"}

# ============== FB ACCOUNTS ROUTES ==============

@api_router.get("/accounts/categories")
async def get_account_categories(user: User = Depends(get_current_user)):
    # Get unique categories with stock count
    pipeline = [
        {"$match": {"is_sold": False}},
        {"$group": {
            "_id": "$category_name",
            "stock": {"$sum": 1},
            "min_price": {"$min": "$price"}
        }},
        {"$project": {
            "category_name": "$_id",
            "stock": 1,
            "price": "$min_price",
            "_id": 0
        }}
    ]
    categories = await db.fb_accounts.aggregate(pipeline).to_list(1000)
    return categories

@api_router.get("/accounts/category/{category_name}")
async def get_accounts_by_category(category_name: str, user: User = Depends(get_current_user)):
    accounts = await db.fb_accounts.find({
        "category_name": category_name,
        "is_sold": False
    }, {"_id": 0, "password": 0, "cookie": 0}).to_list(1000)
    for acc in accounts:
        if isinstance(acc.get('created_at'), str):
            acc['created_at'] = datetime.fromisoformat(acc['created_at'])
    return accounts

@api_router.post("/accounts/purchase/{account_id}")
async def purchase_account(account_id: str, user: User = Depends(get_current_user)):
    account = await db.fb_accounts.find_one({"id": account_id, "is_sold": False}, {"_id": 0})
    if not account:
        raise HTTPException(status_code=404, detail="Hesap bulunamadı veya zaten satılmış")
    
    if user.balance < account['price']:
        raise HTTPException(status_code=400, detail="Yetersiz bakiye")
    
    # Update account
    await db.fb_accounts.update_one(
        {"id": account_id},
        {"$set": {
            "is_sold": True,
            "sold_to": user.id,
            "sold_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    # Update user balance
    new_balance = user.balance - account['price']
    await db.users.update_one(
        {"id": user.id},
        {"$set": {"balance": new_balance}}
    )
    
    return {"message": "Hesap başarıyla satın alındı", "new_balance": new_balance}

@api_router.get("/accounts/purchased")
async def get_purchased_accounts(user: User = Depends(get_current_user)):
    accounts = await db.fb_accounts.find({"sold_to": user.id}, {"_id": 0}).to_list(1000)
    for acc in accounts:
        if isinstance(acc.get('created_at'), str):
            acc['created_at'] = datetime.fromisoformat(acc['created_at'])
        if isinstance(acc.get('sold_at'), str):
            acc['sold_at'] = datetime.fromisoformat(acc['sold_at'])
    return accounts

@api_router.delete("/accounts/purchased/{account_id}")
async def delete_purchased_account(account_id: str, user: User = Depends(get_current_user)):
    # Check if user owns this account
    account = await db.fb_accounts.find_one({"id": account_id, "sold_to": user.id}, {"_id": 0})
    if not account:
        raise HTTPException(status_code=404, detail="Hesap bulunamadı")
    
    # Check if there are campaigns using this account
    campaign_count = await db.campaigns.count_documents({"account_id": account_id})
    if campaign_count > 0:
        raise HTTPException(status_code=400, detail="Bu hesapla oluşturulmuş reklamlar var, silinemez")
    
    # Delete account
    await db.fb_accounts.delete_one({"id": account_id})
    
    return {"message": "Hesap silindi"}

# ============== AD CAMPAIGNS ROUTES ==============

@api_router.post("/campaigns/create")
async def create_campaign(data: AdCampaignCreate, user: User = Depends(get_current_user)):
    # Check if user owns the account
    account = await db.fb_accounts.find_one({"id": data.account_id, "sold_to": user.id}, {"_id": 0})
    if not account:
        raise HTTPException(status_code=404, detail="Hesap bulunamadı")
    
    # Calculate total budget
    total_budget = data.daily_budget * data.duration_days
    
    # Check balance
    if user.balance < total_budget:
        raise HTTPException(status_code=400, detail="Yetersiz bakiye")
    
    campaign = AdCampaign(
        user_id=user.id,
        user_email=user.email,
        account_id=data.account_id,
        campaign_type=data.campaign_type,
        daily_budget=data.daily_budget,
        duration_days=data.duration_days,
        target_country=data.target_country,
        target_url=data.target_url,
        whatsapp_number=data.whatsapp_number,
        ad_title=data.ad_title,
        ad_description=data.ad_description,
        target_age_group=data.target_age_group,
        form_questions=data.form_questions,
        ad_image_url=data.ad_image_url,
        ad_video_url=data.ad_video_url
    )
    
    doc = campaign.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.campaigns.insert_one(doc)
    
    # Deduct balance
    new_balance = user.balance - total_budget
    await db.users.update_one(
        {"id": user.id},
        {"$set": {"balance": new_balance}}
    )
    
    # Send Telegram notification
    await send_telegram_notification(
        f"🔔 Yeni Reklam Talebi\n\n"
        f"Kullanıcı ID: {user.id}\n"
        f"Email: {user.email}\n"
        f"Tür: {data.campaign_type}\n"
        f"Günlük Bütçe: {data.daily_budget} TL\n"
        f"Süre: {data.duration_days} gün\n"
        f"Toplam: {total_budget} TL\n"
        f"Başlık: {data.ad_title}"
    )
    
    return {"message": "Reklam talebiniz alındı. Onay bekleniyor.", "campaign_id": campaign.id}

@api_router.get("/campaigns/my")
async def get_my_campaigns(user: User = Depends(get_current_user)):
    campaigns = await db.campaigns.find({"user_id": user.id}, {"_id": 0}).to_list(1000)
    for camp in campaigns:
        if isinstance(camp.get('created_at'), str):
            camp['created_at'] = datetime.fromisoformat(camp['created_at'])
        if camp.get('reviewed_at') and isinstance(camp.get('reviewed_at'), str):
            camp['reviewed_at'] = datetime.fromisoformat(camp['reviewed_at'])
    return campaigns

@api_router.delete("/campaigns/{campaign_id}")
async def delete_campaign(campaign_id: str, user: User = Depends(get_current_user)):
    campaign = await db.campaigns.find_one({"id": campaign_id, "user_id": user.id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Kampanya bulunamadı")
    
    # Refund if campaign not approved yet
    if campaign['status'] in ['pending', 'reviewing']:
        total_budget = campaign['daily_budget'] * campaign['duration_days']
        await db.users.update_one(
            {"id": user.id},
            {"$inc": {"balance": total_budget}}
        )
    
    await db.campaigns.delete_one({"id": campaign_id})
    
    return {"message": "Kampanya silindi"}

# ============== PAYMENT ROUTES ==============

@api_router.get("/payment/settings")
async def get_payment_settings():
    settings = await db.admin_settings.find_one({"id": "admin_settings"}, {"_id": 0})
    if not settings:
        return {
            "usdt_wallet_address": None,
            "usdt_qr_code_base64": None,
            "usdt_try_rate": get_usdt_try_rate()
        }
    return {
        "usdt_wallet_address": settings.get('usdt_wallet_address'),
        "usdt_qr_code_base64": settings.get('usdt_qr_code_base64'),
        "usdt_try_rate": get_usdt_try_rate()
    }

@api_router.post("/payment/request")
async def create_payment_request(data: PaymentRequestCreate, user: User = Depends(get_current_user)):
    if data.amount_usdt < 50:
        raise HTTPException(status_code=400, detail="Minimum 50 USDT yükleme yapabilirsiniz")
    
    usdt_rate = get_usdt_try_rate()
    amount_tl = data.amount_usdt * usdt_rate
    
    payment = PaymentRequest(
        user_id=user.id,
        amount_usdt=data.amount_usdt,
        amount_tl=amount_tl,
        usdt_rate=usdt_rate
    )
    
    doc = payment.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.payment_requests.insert_one(doc)
    
    # Send Telegram notification
    await send_telegram_notification(
        f"💰 Yeni Ödeme Talebi\n\n"
        f"Email: {user.email}\n"
        f"Miktar: {data.amount_usdt} USDT\n"
        f"TL Karşılığı: {amount_tl:.2f} TL"
    )
    
    return {"message": "Ödeme talebiniz alındı"}

@api_router.get("/payment/my-requests")
async def get_my_payment_requests(user: User = Depends(get_current_user)):
    requests_list = await db.payment_requests.find({"user_id": user.id}, {"_id": 0}).to_list(1000)
    for req in requests_list:
        if isinstance(req.get('created_at'), str):
            req['created_at'] = datetime.fromisoformat(req['created_at'])
        if req.get('reviewed_at') and isinstance(req.get('reviewed_at'), str):
            req['reviewed_at'] = datetime.fromisoformat(req['reviewed_at'])
    return requests_list

# ============== SUPPORT TICKET ROUTES ==============

@api_router.post("/support/create")
async def create_support_ticket(data: SupportTicketCreate, user: User = Depends(get_current_user)):
    ticket = SupportTicket(
        user_id=user.id,
        user_email=user.email,
        subject=data.subject,
        messages=[{
            'sender': 'user',
            'message': data.message,
            'timestamp': datetime.now(timezone.utc).isoformat()
        }]
    )
    
    doc = ticket.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    
    await db.support_tickets.insert_one(doc)
    
    # Send Telegram notification to admin
    await send_telegram_notification(
        f"🎫 Yeni Destek Talebi\n\n"
        f"Kullanıcı ID: {user.id}\n"
        f"Email: {user.email}\n"
        f"Konu: {data.subject}\n"
        f"Mesaj: {data.message}"
    )
    
    return {"message": "Destek talebiniz alındı", "ticket_id": ticket.id}

@api_router.get("/support/my-tickets")
async def get_my_tickets(user: User = Depends(get_current_user)):
    tickets = await db.support_tickets.find({"user_id": user.id}, {"_id": 0}).to_list(1000)
    for ticket in tickets:
        if isinstance(ticket.get('created_at'), str):
            ticket['created_at'] = datetime.fromisoformat(ticket['created_at'])
        if ticket.get('updated_at') and isinstance(ticket.get('updated_at'), str):
            ticket['updated_at'] = datetime.fromisoformat(ticket['updated_at'])
    return tickets

@api_router.post("/support/{ticket_id}/reply")
async def user_reply_ticket(ticket_id: str, data: SupportTicketReply, user: User = Depends(get_current_user)):
    ticket = await db.support_tickets.find_one({"id": ticket_id, "user_id": user.id}, {"_id": 0})
    if not ticket:
        raise HTTPException(status_code=404, detail="Talep bulunamadı")
    
    # Add message to conversation
    new_message = {
        'sender': 'user',
        'message': data.message,
        'timestamp': datetime.now(timezone.utc).isoformat()
    }
    
    await db.support_tickets.update_one(
        {"id": ticket_id},
        {
            "$push": {"messages": new_message},
            "$set": {
                "updated_at": datetime.now(timezone.utc).isoformat(),
                "status": "open"
            }
        }
    )
    
    # Notify admin
    await send_telegram_notification(
        f"💬 Destek Talebine Yeni Mesaj\n\n"
        f"Kullanıcı: {user.email}\n"
        f"Konu: {ticket['subject']}\n"
        f"Mesaj: {data.message}"
    )
    
    return {"message": "Mesajınız gönderildi"}

# ============== ADMIN ROUTES ==============

@api_router.post("/admin/accounts", response_model=FBAccount)
async def create_fb_account(data: FBAccountCreate, admin: User = Depends(get_admin_user)):
    account = FBAccount(**data.model_dump())
    doc = account.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.fb_accounts.insert_one(doc)
    return account

@api_router.get("/admin/accounts")
async def get_all_accounts(admin: User = Depends(get_admin_user)):
    accounts = await db.fb_accounts.find({}, {"_id": 0}).to_list(1000)
    for acc in accounts:
        if isinstance(acc.get('created_at'), str):
            acc['created_at'] = datetime.fromisoformat(acc['created_at'])
        if acc.get('sold_at') and isinstance(acc.get('sold_at'), str):
            acc['sold_at'] = datetime.fromisoformat(acc['sold_at'])
    return accounts

@api_router.delete("/admin/accounts/{account_id}")
async def delete_account(account_id: str, admin: User = Depends(get_admin_user)):
    result = await db.fb_accounts.delete_one({"id": account_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Hesap bulunamadı")
    return {"message": "Hesap silindi"}

@api_router.get("/admin/campaigns")
async def get_all_campaigns(admin: User = Depends(get_admin_user)):
    campaigns = await db.campaigns.find({}, {"_id": 0}).to_list(1000)
    for camp in campaigns:
        if isinstance(camp.get('created_at'), str):
            camp['created_at'] = datetime.fromisoformat(camp['created_at'])
        if camp.get('reviewed_at') and isinstance(camp.get('reviewed_at'), str):
            camp['reviewed_at'] = datetime.fromisoformat(camp['reviewed_at'])
    return campaigns

@api_router.post("/admin/campaigns/{campaign_id}/approve")
async def approve_campaign(campaign_id: str, admin: User = Depends(get_admin_user)):
    campaign = await db.campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Kampanya bulunamadı")
    
    await db.campaigns.update_one(
        {"id": campaign_id},
        {"$set": {
            "status": "approved",
            "reviewed_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    # Send notification to user
    await send_user_telegram_notification(
        campaign['user_id'],
        f"✅ Reklamınız Onaylandı!\n\n"
        f"Başlık: {campaign['ad_title']}\n"
        f"Durum: Onaylandı - Değerlendirmede\n"
        f"Reklamınız yakında yayına alınacaktır."
    )
    
    return {"message": "Kampanya onaylandı"}

@api_router.post("/admin/campaigns/{campaign_id}/update-status")
async def update_campaign_status(campaign_id: str, data: AdCampaignUpdate, admin: User = Depends(get_admin_user)):
    campaign = await db.campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Kampanya bulunamadı")
    
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    update_data['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.campaigns.update_one(
        {"id": campaign_id},
        {"$set": update_data}
    )
    
    # Send status notification
    status_messages = {
        "reviewing": "🔄 Reklamınız değerlendirmeye alındı",
        "approved": "✅ Reklamınız onaylandı",
        "active": "🚀 Reklamınız yayında!",
        "completed": "✔️ Reklamınız tamamlandı",
        "rejected": "❌ Reklamınız reddedildi"
    }
    
    if data.status and data.status in status_messages:
        await send_user_telegram_notification(
            campaign['user_id'],
            f"{status_messages[data.status]}\n\n"
            f"Reklam: {campaign['ad_title']}"
        )
    
    return {"message": "Kampanya güncellendi"}

@api_router.post("/admin/campaigns/{campaign_id}/add-lead")
async def add_lead_data(campaign_id: str, data: LeadDataAdd, admin: User = Depends(get_admin_user)):
    campaign = await db.campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Kampanya bulunamadı")
    
    # Append lead data
    import json
    existing_leads = campaign.get('lead_data', None)
    
    try:
        if existing_leads:
            leads_list = json.loads(existing_leads)
        else:
            leads_list = []
    except:
        leads_list = []
    
    # Parse new lead data
    try:
        new_lead = json.loads(data.lead_info)
        leads_list.append(new_lead)
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="Geçersiz JSON formatı")
    
    await db.campaigns.update_one(
        {"id": campaign_id},
        {"$set": {
            "lead_data": json.dumps(leads_list, ensure_ascii=False),
            "leads": len(leads_list),
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    # Notify user
    await send_user_telegram_notification(
        campaign['user_id'],
        f"📊 Yeni Potansiyel Müşteri!\n\n"
        f"Reklam: {campaign['ad_title']}\n"
        f"Toplam Potansiyel: {len(leads_list)}"
    )
    
    return {"message": "Lead eklendi", "total_leads": len(leads_list)}

@api_router.post("/admin/campaigns/{campaign_id}/reject")
async def reject_campaign(campaign_id: str, admin: User = Depends(get_admin_user)):
    campaign = await db.campaigns.find_one({"id": campaign_id}, {"_id": 0})
    if not campaign:
        raise HTTPException(status_code=404, detail="Kampanya bulunamadı")
    
    await db.campaigns.update_one(
        {"id": campaign_id},
        {"$set": {
            "status": "rejected",
            "reviewed_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    # Refund user
    total_budget = campaign['daily_budget'] * campaign['duration_days']
    user = await db.users.find_one({"id": campaign['user_id']}, {"_id": 0})
    if user:
        new_balance = user['balance'] + total_budget
        await db.users.update_one(
            {"id": campaign['user_id']},
            {"$set": {"balance": new_balance}}
        )
    
    return {"message": "Kampanya reddedildi ve bakiye iade edildi"}

@api_router.get("/admin/payment-requests")
async def get_all_payment_requests(admin: User = Depends(get_admin_user)):
    requests_list = await db.payment_requests.find({}, {"_id": 0}).to_list(1000)
    for req in requests_list:
        if isinstance(req.get('created_at'), str):
            req['created_at'] = datetime.fromisoformat(req['created_at'])
        if req.get('reviewed_at') and isinstance(req.get('reviewed_at'), str):
            req['reviewed_at'] = datetime.fromisoformat(req['reviewed_at'])
    return requests_list

@api_router.post("/admin/payment-requests/{request_id}/approve")
async def approve_payment_request(request_id: str, admin: User = Depends(get_admin_user)):
    payment = await db.payment_requests.find_one({"id": request_id}, {"_id": 0})
    if not payment:
        raise HTTPException(status_code=404, detail="Talep bulunamadı")
    
    await db.payment_requests.update_one(
        {"id": request_id},
        {"$set": {
            "status": "approved",
            "reviewed_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    # Add balance to user
    user = await db.users.find_one({"id": payment['user_id']}, {"_id": 0})
    if user:
        new_balance = user['balance'] + payment['amount_tl']
        await db.users.update_one(
            {"id": payment['user_id']},
            {"$set": {"balance": new_balance}}
        )
    
    return {"message": "Ödeme onaylandı"}

@api_router.post("/admin/payment-requests/{request_id}/reject")
async def reject_payment_request(request_id: str, admin: User = Depends(get_admin_user)):
    payment = await db.payment_requests.find_one({"id": request_id}, {"_id": 0})
    if not payment:
        raise HTTPException(status_code=404, detail="Talep bulunamadı")
    
    await db.payment_requests.update_one(
        {"id": request_id},
        {"$set": {
            "status": "rejected",
            "reviewed_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {"message": "Ödeme reddedildi"}

@api_router.get("/admin/settings", response_model=AdminSettings)
async def get_admin_settings(admin: User = Depends(get_admin_user)):
    settings = await db.admin_settings.find_one({"id": "admin_settings"}, {"_id": 0})
    if not settings:
        default_settings = AdminSettings()
        doc = default_settings.model_dump()
        doc['updated_at'] = doc['updated_at'].isoformat()
        await db.admin_settings.insert_one(doc)
        return default_settings
    if isinstance(settings.get('updated_at'), str):
        settings['updated_at'] = datetime.fromisoformat(settings['updated_at'])
    return AdminSettings(**settings)

@api_router.put("/admin/settings")
async def update_admin_settings(data: AdminSettingsUpdate, admin: User = Depends(get_admin_user)):
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    update_data['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.admin_settings.update_one(
        {"id": "admin_settings"},
        {"$set": update_data},
        upsert=True
    )
    
    return {"message": "Ayarlar güncellendi"}

@api_router.get("/admin/stats")
async def get_admin_stats(admin: User = Depends(get_admin_user)):
    total_users = await db.users.count_documents({"is_admin": False})
    total_accounts = await db.fb_accounts.count_documents({})
    sold_accounts = await db.fb_accounts.count_documents({"is_sold": True})
    pending_campaigns = await db.campaigns.count_documents({"status": "pending"})
    pending_payments = await db.payment_requests.count_documents({"status": "pending"})
    open_tickets = await db.support_tickets.count_documents({"status": "open"})
    
    return {
        "total_users": total_users,
        "total_accounts": total_accounts,
        "sold_accounts": sold_accounts,
        "pending_campaigns": pending_campaigns,
        "pending_payments": pending_payments,
        "open_tickets": open_tickets
    }

@api_router.get("/admin/users")
async def get_all_users(admin: User = Depends(get_admin_user)):
    users = await db.users.find({"is_admin": False}, {"_id": 0, "password": 0}).to_list(1000)
    for u in users:
        if isinstance(u.get('created_at'), str):
            u['created_at'] = datetime.fromisoformat(u['created_at'])
    return users

@api_router.get("/admin/users/{user_id}")
async def get_user_by_id(user_id: str, admin: User = Depends(get_admin_user)):
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")
    if isinstance(user.get('created_at'), str):
        user['created_at'] = datetime.fromisoformat(user['created_at'])
    return user

@api_router.get("/admin/support-tickets")
async def get_all_support_tickets(admin: User = Depends(get_admin_user)):
    tickets = await db.support_tickets.find({}, {"_id": 0}).to_list(1000)
    for ticket in tickets:
        if isinstance(ticket.get('created_at'), str):
            ticket['created_at'] = datetime.fromisoformat(ticket['created_at'])
        if ticket.get('replied_at') and isinstance(ticket.get('replied_at'), str):
            ticket['replied_at'] = datetime.fromisoformat(ticket['replied_at'])
    return tickets

@api_router.post("/admin/support-tickets/{ticket_id}/reply")
async def reply_support_ticket(ticket_id: str, data: SupportTicketReply, admin: User = Depends(get_admin_user)):
    ticket = await db.support_tickets.find_one({"id": ticket_id}, {"_id": 0})
    if not ticket:
        raise HTTPException(status_code=404, detail="Talep bulunamadı")
    
    # Add message to conversation
    new_message = {
        'sender': 'admin',
        'message': data.message,
        'timestamp': datetime.now(timezone.utc).isoformat()
    }
    
    await db.support_tickets.update_one(
        {"id": ticket_id},
        {
            "$push": {"messages": new_message},
            "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
        }
    )
    
    # Send notification to user
    await send_user_telegram_notification(
        ticket['user_id'],
        f"📩 Destek Talebinize Yanıt\n\n"
        f"Konu: {ticket['subject']}\n"
        f"Yanıt: {data.message}"
    )
    
    return {"message": "Yanıt gönderildi"}

# ============== MIDDLEWARE ==============

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
