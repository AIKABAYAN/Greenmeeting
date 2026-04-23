from pydantic import BaseModel, EmailStr
from typing import List, Optional, Any

class CompanyBase(BaseModel):
    company_name: str
    subdomain: Optional[str] = None
    is_active: bool = True

class CompanyCreate(CompanyBase):
    pass

class Company(CompanyBase):
    id: str

    class Config:
        from_attributes = True

class AdminUserBase(BaseModel):
    email: EmailStr
    full_name: str

class AdminUserCreate(AdminUserBase):
    password: str
    company_id: str

class AdminUser(AdminUserBase):
    id: str
    company_id: str
    is_active: bool

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None
    company_id: Optional[str] = None

class EventBase(BaseModel):
    title: str
    event_slug: Optional[str] = None
    location: Optional[str] = None
    location_url: Optional[str] = None
    branding_config: Optional[Any] = None

class EventCreate(EventBase):
    pass

class Event(EventBase):
    id: str
    company_id: str

    class Config:
        from_attributes = True

class TierBase(BaseModel):
    tier_name: str

class TierCreate(TierBase):
    pass

class Tier(TierBase):
    id: str
    event_id: str

    class Config:
        from_attributes = True

class UserBase(BaseModel):
    full_name: str
    nickname: Optional[str] = None
    email: Optional[EmailStr] = None
    phone_number: Optional[str] = None
    jabatan: Optional[str] = None
    industry: Optional[str] = None

class UserCreate(UserBase):
    tier_id: str

class User(UserBase):
    id: str
    company_id: str
    event_id: str
    tier_id: str
    qr_hash: str
    is_present: bool
    pin: Optional[str] = None

    class Config:
        from_attributes = True



class AttendeeLogin(BaseModel):
    phone_number: str
    pin: str

class VoucherBase(BaseModel):
    name: str
    quota: int
    eligible_tiers: Optional[List[str]] = []

class VoucherCreate(VoucherBase):
    pass

class Voucher(VoucherBase):
    id: str
    event_id: str

    class Config:
        from_attributes = True

class Redemption(BaseModel):
    id: str
    user_id: str
    voucher_id: str
    staff_id: Optional[str] = None
    redeemed_at: str

    class Config:
        from_attributes = True

class UserWithRedemptions(User):
    redemptions: List[Redemption] = []

class CheckInRequest(BaseModel):
    qr_hash: str

class RedeemRequest(BaseModel):
    qr_hash: Optional[str] = None
    user_id: Optional[str] = None
    voucher_id: str

class CertificateBase(BaseModel):
    title: str
    template_url: Optional[str] = None

class CertificateCreate(CertificateBase):
    pass

class Certificate(CertificateBase):
    id: str
    event_id: str
    issued_date: str

    class Config:
        from_attributes = True

class SessionBase(BaseModel):
    title: str
    start_time: str
    location: Optional[str] = None

class SessionCreate(SessionBase):
    pass

class Session(SessionBase):
    id: str
    event_id: str

    class Config:
        from_attributes = True

class ResourceBase(BaseModel):
    title: str
    file_url: str

class ResourceCreate(ResourceBase):
    pass

class Resource(ResourceBase):
    id: str
    event_id: str

    class Config:
        from_attributes = True

class StaffBase(BaseModel):
    full_name: str
    phone_number: str
    pin: str

class StaffCreate(StaffBase):
    event_id: str
    company_id: str

class Staff(StaffBase):
    id: str
    event_id: str
    company_id: str
    is_active: bool

    class Config:
        from_attributes = True

class StaffLogin(BaseModel):
    phone_number: str
    pin: str
