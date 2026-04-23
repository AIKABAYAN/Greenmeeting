from sqlalchemy import Column, String, Boolean, ForeignKey, Integer, JSON
from sqlalchemy.orm import relationship
import uuid
import datetime
from .database import Base

def generate_uuid():
    return str(uuid.uuid4())

class Company(Base):
    __tablename__ = "companies"
    id = Column(String, primary_key=True, default=generate_uuid)
    company_name = Column(String(255), nullable=False)
    subdomain = Column(String(100), unique=True, index=True)
    is_active = Column(Boolean, default=True)
    
    events = relationship("Event", back_populates="company")
    users = relationship("User", back_populates="company")
    admin_users = relationship("AdminUser", back_populates="company")

class AdminUser(Base):
    __tablename__ = "admin_users"
    id = Column(String, primary_key=True, default=generate_uuid)
    company_id = Column(String, ForeignKey("companies.id"))
    email = Column(String(255), unique=True, index=True)
    hashed_password = Column(String)
    full_name = Column(String(255))
    is_active = Column(Boolean, default=True)
    is_super_admin = Column(Boolean, default=False)

    company = relationship("Company", back_populates="admin_users")

class Event(Base):
    __tablename__ = "events"
    id = Column(String, primary_key=True, default=generate_uuid)
    company_id = Column(String, ForeignKey("companies.id"))
    title = Column(String(255), nullable=False)
    event_slug = Column(String(100), index=True)
    location = Column(String(255), nullable=True)
    location_url = Column(String(500), nullable=True)
    branding_config = Column(JSON, nullable=True) # {logo_url, theme_color}
    
    company = relationship("Company", back_populates="events")
    tiers = relationship("Tier", back_populates="event")
    users = relationship("User", back_populates="event")
    vouchers = relationship("Voucher", back_populates="event")
    certificates = relationship("Certificate", back_populates="event")
    sessions = relationship("Session", back_populates="event")
    resources = relationship("Resource", back_populates="event")
    attendances = relationship("Attendance", back_populates="event")

class Tier(Base):
    __tablename__ = "tiers"
    id = Column(String, primary_key=True, default=generate_uuid)
    event_id = Column(String, ForeignKey("events.id"))
    tier_name = Column(String(50), nullable=False)
    
    event = relationship("Event", back_populates="tiers")
    users = relationship("User", back_populates="tier")

class User(Base):
    __tablename__ = "users"
    id = Column(String, primary_key=True, default=generate_uuid)
    company_id = Column(String, ForeignKey("companies.id"))
    event_id = Column(String, ForeignKey("events.id"))
    tier_id = Column(String, ForeignKey("tiers.id"))
    full_name = Column(String(255), nullable=False)
    nickname = Column(String(100))
    email = Column(String(255), index=True)
    phone_number = Column(String(20), index=True)
    jabatan = Column(String(100), nullable=True)
    industry = Column(String(100), nullable=True)
    pin = Column(String(10), nullable=True) # For attendee login
    qr_hash = Column(String(255), unique=True, index=True)
    is_present = Column(Boolean, default=False)
    last_checkin = Column(String, nullable=True) # ISO format timestamp
    
    company = relationship("Company", back_populates="users")
    event = relationship("Event", back_populates="users")
    tier = relationship("Tier", back_populates="users")
    tier = relationship("Tier", back_populates="users")
    redemptions = relationship("Redemption", back_populates="user")
    attendances = relationship("Attendance", back_populates="user")

class Voucher(Base):
    __tablename__ = "vouchers"
    id = Column(String, primary_key=True, default=generate_uuid)
    company_id = Column(String, ForeignKey("companies.id"))
    event_id = Column(String, ForeignKey("events.id"))
    name = Column(String(100), nullable=False)
    quota = Column(Integer, default=0)
    eligible_tiers = Column(JSON) # e.g. ["uuid1", "uuid2"]
    
    event = relationship("Event", back_populates="vouchers")
    redemptions = relationship("Redemption", back_populates="voucher")

class Redemption(Base):
    __tablename__ = "redemptions"
    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id"))
    voucher_id = Column(String, ForeignKey("vouchers.id"))
    staff_id = Column(String, nullable=True) # can be string or FK, keeping simple string for now
    redeemed_at = Column(String, default=lambda: datetime.datetime.utcnow().isoformat())
    
    user = relationship("User", back_populates="redemptions")
    voucher = relationship("Voucher", back_populates="redemptions")

class Certificate(Base):
    __tablename__ = "certificates"
    id = Column(String, primary_key=True, default=generate_uuid)
    event_id = Column(String, ForeignKey("events.id"))
    title = Column(String(255), nullable=False)
    template_url = Column(String(500), nullable=True) # Static background
    issued_date = Column(String, default=lambda: datetime.datetime.utcnow().isoformat())
    
    event = relationship("Event", back_populates="certificates")

class Session(Base):
    __tablename__ = "sessions"
    id = Column(String, primary_key=True, default=generate_uuid)
    event_id = Column(String, ForeignKey("events.id"))
    title = Column(String(255), nullable=False)
    start_time = Column(String, nullable=False) # ISO format or simple HH:mm
    location = Column(String(100), nullable=True)
    
    event = relationship("Event", back_populates="sessions")

class Resource(Base):
    __tablename__ = "resources"
    id = Column(String, primary_key=True, default=generate_uuid)
    event_id = Column(String, ForeignKey("events.id"))
    title = Column(String(255), nullable=False)
    file_url = Column(String(500), nullable=False)
    
    event = relationship("Event", back_populates="resources")

class Attendance(Base):
    __tablename__ = "attendances"
    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id"))
    event_id = Column(String, ForeignKey("events.id"))
    checkin_at = Column(String, default=lambda: datetime.datetime.utcnow().isoformat())
    
    user = relationship("User", back_populates="attendances")
    event = relationship("Event", back_populates="attendances")

class Staff(Base):
    __tablename__ = "staffs"
    id = Column(String, primary_key=True, default=generate_uuid)
    company_id = Column(String, ForeignKey("companies.id"))
    event_id = Column(String, ForeignKey("events.id"))
    full_name = Column(String(255), nullable=False)
    phone_number = Column(String(20), unique=True, index=True)
    pin = Column(String(10), nullable=False)
    is_active = Column(Boolean, default=True)
    
    company = relationship("Company")
    event = relationship("Event")


