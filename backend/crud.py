from sqlalchemy.orm import Session
from . import models, schemas, auth
import hashlib
import uuid
import json
import random

def get_admin_user_by_email(db: Session, email: str):
    return db.query(models.AdminUser).filter(models.AdminUser.email == email).first()

def create_admin_user(db: Session, admin_user: schemas.AdminUserCreate):
    hashed_pass = auth.get_password_hash(admin_user.password)
    db_admin = models.AdminUser(
        email=admin_user.email,
        hashed_password=hashed_pass,
        full_name=admin_user.full_name,
        company_id=admin_user.company_id
    )
    db.add(db_admin)
    db.commit()
    db.refresh(db_admin)
    return db_admin

def get_company(db: Session, company_id: str):
    return db.query(models.Company).filter(models.Company.id == company_id).first()

def get_company_by_subdomain(db: Session, subdomain: str):
    return db.query(models.Company).filter(models.Company.subdomain == subdomain).first()

def create_company(db: Session, company: schemas.CompanyCreate):
    db_company = models.Company(**company.model_dump())
    db.add(db_company)
    db.commit()
    db.refresh(db_company)
    return db_company

def get_events(db: Session, company_id: str, skip: int = 0, limit: int = 100):
    return db.query(models.Event).filter(models.Event.company_id == company_id).offset(skip).limit(limit).all()

def create_event(db: Session, event: schemas.EventCreate, company_id: str):
    db_event = models.Event(**event.model_dump(), company_id=company_id)
    db.add(db_event)
    db.commit()
    db.refresh(db_event)
    return db_event

def update_event(db: Session, event_id: str, event_data: schemas.EventBase):
    db_event = db.query(models.Event).filter(models.Event.id == event_id).first()
    if db_event:
        for key, value in event_data.model_dump().items():
            setattr(db_event, key, value)
        db.commit()
        db.refresh(db_event)
    return db_event

def create_tier(db: Session, tier: schemas.TierCreate, event_id: str):
    db_tier = models.Tier(**tier.model_dump(), event_id=event_id)
    db.add(db_tier)
    db.commit()
    db.refresh(db_tier)
    return db_tier

def get_tiers(db: Session, event_id: str):
    return db.query(models.Tier).filter(models.Tier.event_id == event_id).all()

def create_user(db: Session, user: schemas.UserCreate, company_id: str, event_id: str):
    qr_content = f"{user.full_name}-{user.email}-{uuid.uuid4()}"
    qr_hash = hashlib.sha256(qr_content.encode()).hexdigest()
    
    # Generate random 4-digit PIN
    pin = str(random.randint(1000, 9999))
    
    db_user = models.User(
        **user.model_dump(),
        company_id=company_id,
        event_id=event_id,
        qr_hash=qr_hash,
        pin=pin
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

def get_users(db: Session, event_id: str):
    return db.query(models.User).filter(models.User.event_id == event_id).all()

def get_user_by_qr(db: Session, qr_hash: str):
    return db.query(models.User).filter(models.User.qr_hash == qr_hash).first()

def create_voucher(db: Session, voucher: schemas.VoucherCreate, event_id: str):
    db_voucher = models.Voucher(
        event_id=event_id,
        name=voucher.name,
        quota=voucher.quota,
        eligible_tiers=voucher.eligible_tiers
    )
    db.add(db_voucher)
    db.commit()
    db.refresh(db_voucher)
    return db_voucher

def get_vouchers(db: Session, event_id: str):
    return db.query(models.Voucher).filter(models.Voucher.event_id == event_id).all()

def check_in_user(db: Session, qr_hash: str):
    user = db.query(models.User).filter(models.User.qr_hash == qr_hash).first()
    if user:
        user.is_present = True
        db.commit()
        db.refresh(user)
    return user

def redeem_voucher(db: Session, voucher_id: str, qr_hash: str = None, user_id: str = None):
    if user_id:
        user = db.query(models.User).filter(models.User.id == user_id).first()
    else:
        user = db.query(models.User).filter(models.User.qr_hash == qr_hash).first()
        
    if not user:
        return {"error": "User not found"}
    
    voucher = db.query(models.Voucher).filter(models.Voucher.id == voucher_id).first()
    if not voucher:
        return {"error": "Voucher not found"}
        
    if user.event_id != voucher.event_id:
        return {"error": "Voucher not valid for this event"}
    
    if voucher.eligible_tiers:
        # Assuming eligible_tiers is saved as a list of tier IDs
        if user.tier_id not in voucher.eligible_tiers:
            return {"error": "User tier not eligible for this voucher"}
            
    if voucher.quota <= 0:
        return {"error": "Voucher quota exceeded"}
        
    # Check if already redeemed
    existing_redemption = db.query(models.Redemption).filter(
        models.Redemption.user_id == user.id,
        models.Redemption.voucher_id == voucher.id
    ).first()
    
    if existing_redemption:
        return {"error": "Voucher already redeemed by this user"}
        
    # Process redemption (Using simple approach, should lock for concurrency in production)
    voucher.quota -= 1
    
    redemption = models.Redemption(
        user_id=user.id,
        voucher_id=voucher.id
    )
    db.add(redemption)
    db.commit()
    db.refresh(redemption)
    
    return redemption

def create_certificate(db: Session, cert: schemas.CertificateCreate, event_id: str):
    db_cert = models.Certificate(**cert.model_dump(), event_id=event_id)
    db.add(db_cert)
    db.commit()
    db.refresh(db_cert)
    return db_cert

def get_certificates(db: Session, event_id: str):
    return db.query(models.Certificate).filter(models.Certificate.event_id == event_id).all()

def create_session(db: Session, session: schemas.SessionCreate, event_id: str):
    db_session = models.Session(**session.model_dump(), event_id=event_id)
    db.add(db_session)
    db.commit()
    db.refresh(db_session)
    return db_session

def get_sessions(db: Session, event_id: str):
    return db.query(models.Session).filter(models.Session.event_id == event_id).order_by(models.Session.start_time).all()

def create_resource(db: Session, resource: schemas.ResourceBase, event_id: str):
    db_res = models.Resource(**resource.model_dump(), event_id=event_id)
    db.add(db_res)
    db.commit()
    db.refresh(db_res)
    return db_res

def get_resources(db: Session, event_id: str):
    return db.query(models.Resource).filter(models.Resource.event_id == event_id).all()

def delete_voucher(db: Session, voucher_id: str):
    voucher = db.query(models.Voucher).filter(models.Voucher.id == voucher_id).first()
    if voucher:
        # Delete related redemptions first to satisfy foreign key constraints
        db.query(models.Redemption).filter(models.Redemption.voucher_id == voucher_id).delete()
        db.delete(voucher)
        db.commit()
        return True
    return False
