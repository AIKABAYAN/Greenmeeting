from fastapi import FastAPI, Depends, HTTPException, File, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from typing import List
import csv
import io
from jose import JWTError, jwt
import datetime

from . import crud, models, schemas, auth as auth_utils
from .database import SessionLocal, engine

# Create DB tables
models.Base.metadata.create_all(bind=engine)

# Create Initial Super Admin
db = SessionLocal()
try:
    if not db.query(models.AdminUser).filter(models.AdminUser.email == "admin").first():
        hashed_pass = auth_utils.get_password_hash("admin")
        super_admin = models.AdminUser(
            email="admin",
            hashed_password=hashed_pass,
            full_name="Platform Admin",
            is_super_admin=True
        )
        db.add(super_admin)
        db.commit()
finally:
    db.close()

# Dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")

def get_current_admin(db: Session = Depends(get_db), token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, auth_utils.SECRET_KEY, algorithms=[auth_utils.ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
        token_data = schemas.TokenData(email=email)
    except JWTError:
        raise credentials_exception
    user = crud.get_admin_user_by_email(db, email=token_data.email)
    if user is None:
        raise credentials_exception
    return user

def get_current_super_admin(db: Session = Depends(get_db), token: str = Depends(oauth2_scheme)):
    user = get_current_admin(db, token)
    if not user.is_super_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Super Admin privileges required")
    return user

app = FastAPI(title="Green Meeting SaaS Platform (EcoPass)")

# CORS config
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict to domains
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def read_root():
    return {"message": "Welcome to Green Meeting SaaS API"}

@app.post("/auth/register", response_model=schemas.AdminUser)
def register_admin(admin: schemas.AdminUserCreate, db: Session = Depends(get_db)):
    db_user = crud.get_admin_user_by_email(db, email=admin.email)
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    return crud.create_admin_user(db=db, admin_user=admin)

@app.post("/auth/login", response_model=schemas.Token)
def login_for_access_token(db: Session = Depends(get_db), form_data: OAuth2PasswordRequestForm = Depends()):
    user = crud.get_admin_user_by_email(db, email=form_data.username)
    if not user or not auth_utils.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = auth_utils.create_access_token(data={
        "sub": user.email, 
        "company_id": user.company_id,
        "is_super_admin": user.is_super_admin
    })
    return {"access_token": access_token, "token_type": "bearer"}

@app.post("/companies", response_model=schemas.Company)
def create_company(company: schemas.CompanyCreate, db: Session = Depends(get_db), current_super: models.AdminUser = Depends(get_current_super_admin)):
    print(f"Creating company: {company.company_name}")
    db_company = crud.get_company_by_subdomain(db, subdomain=company.subdomain)
    if db_company:
        raise HTTPException(status_code=400, detail="Subdomain already registered")
    return crud.create_company(db=db, company=company)

@app.get("/companies", response_model=List[schemas.Company])
def read_companies(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), current_super: models.AdminUser = Depends(get_current_super_admin)):
    print("Fetching companies...")
    return db.query(models.Company).offset(skip).limit(limit).all()

@app.get("/companies/{company_id}", response_model=schemas.Company)
def read_company(company_id: str, db: Session = Depends(get_db)):
    db_company = crud.get_company(db, company_id=company_id)
    if db_company is None:
        raise HTTPException(status_code=404, detail="Company not found")
    return db_company

@app.post("/companies/{company_id}/events", response_model=schemas.Event)
def create_event_for_company(
    company_id: str, event: schemas.EventCreate, db: Session = Depends(get_db)
):
    return crud.create_event(db=db, event=event, company_id=company_id)

@app.get("/companies/{company_id}/events", response_model=List[schemas.Event])
def read_events(company_id: str, skip: int = 0, limit: int = 100, db: Session = Depends(get_db), current_admin: models.AdminUser = Depends(get_current_admin)):
    if current_admin.company_id != company_id:
        raise HTTPException(status_code=403, detail="Not authorized for this company")
    events = crud.get_events(db, company_id=company_id, skip=skip, limit=limit)
    return events

@app.post("/events/{event_id}/tiers", response_model=schemas.Tier)
def create_tier_for_event(
    event_id: str, tier: schemas.TierCreate, db: Session = Depends(get_db)
):
    return crud.create_tier(db=db, tier=tier, event_id=event_id)

@app.get("/events/{event_id}/tiers", response_model=List[schemas.Tier])
def read_tiers(event_id: str, db: Session = Depends(get_db)):
    tiers = crud.get_tiers(db, event_id=event_id)
    return tiers

@app.post("/events/{event_id}/vouchers", response_model=schemas.Voucher)
def create_voucher_for_event(
    event_id: str, voucher: schemas.VoucherCreate, db: Session = Depends(get_db)
):
    return crud.create_voucher(db=db, voucher=voucher, event_id=event_id)

@app.get("/events/{event_id}/vouchers", response_model=List[schemas.Voucher])
def read_vouchers(event_id: str, db: Session = Depends(get_db)):
    return crud.get_vouchers(db, event_id=event_id)

@app.delete("/vouchers/{voucher_id}")
def delete_voucher_endpoint(voucher_id: str, db: Session = Depends(get_db), current_admin: models.AdminUser = Depends(get_current_admin)):
    success = crud.delete_voucher(db, voucher_id=voucher_id)
    if not success:
        raise HTTPException(status_code=404, detail="Voucher not found")
    return {"message": "Voucher deleted successfully"}

@app.post("/events/{event_id}/certificates", response_model=schemas.Certificate)
def create_certificate_for_event(
    event_id: str, certificate: schemas.CertificateCreate, db: Session = Depends(get_db)
):
    return crud.create_certificate(db=db, cert=certificate, event_id=event_id)

@app.get("/events/{event_id}/certificates", response_model=List[schemas.Certificate])
def read_certificates(event_id: str, db: Session = Depends(get_db)):
    return crud.get_certificates(db, event_id=event_id)

@app.put("/events/{event_id}", response_model=schemas.Event)
def update_event_endpoint(
    event_id: str, event: schemas.EventBase, db: Session = Depends(get_db)
):
    return crud.update_event(db=db, event_id=event_id, event_data=event)

@app.post("/events/{event_id}/sessions", response_model=schemas.Session)
def create_session_endpoint(
    event_id: str, session: schemas.SessionCreate, db: Session = Depends(get_db)
):
    return crud.create_session(db=db, session=session, event_id=event_id)

@app.get("/events/{event_id}/sessions", response_model=List[schemas.Session])
def read_sessions(event_id: str, db: Session = Depends(get_db)):
    return crud.get_sessions(db, event_id=event_id)

@app.post("/events/{event_id}/resources", response_model=schemas.Resource)
def create_resource_endpoint(
    event_id: str, resource: schemas.ResourceBase, db: Session = Depends(get_db)
):
    return crud.create_resource(db=db, resource=resource, event_id=event_id)

@app.get("/events/{event_id}/resources", response_model=List[schemas.Resource])
def read_resources(event_id: str, db: Session = Depends(get_db)):
    return crud.get_resources(db, event_id=event_id)

@app.post("/companies/{company_id}/events/{event_id}/users/bulk")
async def bulk_upload_users(
    company_id: str, 
    event_id: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_admin: models.AdminUser = Depends(get_current_admin)
):
    if current_admin.company_id != company_id:
        raise HTTPException(status_code=403, detail="Not authorized for this company")
    # Process CSV
    content = await file.read()
    text = content.decode('utf-8')
    reader = csv.DictReader(io.StringIO(text))
    
    # Needs matching tier logic
    tiers = crud.get_tiers(db, event_id=event_id)
    tier_map = {t.tier_name.lower(): t.id for t in tiers}
    
    imported = 0
    errors = []
    
    for row in reader:
        # Expected Headers: full_name, nickname, email, tier_name, phone, jabatan, industry
        tier_name = row.get("tier_name", "").lower()
        if tier_name not in tier_map:
            errors.append(f"Row {row} skipped: Unknown tier {tier_name}")
            continue
            
        user_create = schemas.UserCreate(
            full_name=row.get("full_name", ""),
            nickname=row.get("nickname", None),
            email=row.get("email", ""),
            phone_number=row.get("phone", ""),
            jabatan=row.get("jabatan", ""),
            industry=row.get("industry", ""),
            tier_id=tier_map[tier_name]
        )
        try:
            crud.create_user(db, user=user_create, company_id=company_id, event_id=event_id)
            imported += 1
        except Exception as e:
            db.rollback()
            errors.append(f"Row {row} skipped: {str(e)}")
            
    return {"imported": imported, "errors": errors}

@app.post("/attendee/login", response_model=schemas.User)
def attendee_login(req: schemas.AttendeeLogin, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(
        models.User.phone_number == req.phone_number,
        models.User.pin == req.pin
    ).first()
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return user

@app.post("/staff-api/login", response_model=schemas.Staff)
def staff_login(req: schemas.StaffLogin, db: Session = Depends(get_db)):
    staff = db.query(models.Staff).filter(
        models.Staff.phone_number == req.phone_number,
        models.Staff.pin == req.pin,
        models.Staff.is_active == True
    ).first()
    if not staff:
        raise HTTPException(status_code=401, detail="Invalid phone number or PIN")
    return staff

@app.post("/events/{event_id}/staff", response_model=schemas.Staff)
def create_staff_for_event(event_id: str, staff: schemas.StaffBase, db: Session = Depends(get_db)):
    print(f"DEBUG: Checking event_id: {event_id}")
    # Get event to find company_id
    db_event = db.query(models.Event).filter(models.Event.id == event_id).first()
    if not db_event:
        raise HTTPException(status_code=404, detail="Event not found")
        
    db_staff = models.Staff(
        **staff.model_dump(),
        event_id=event_id,
        company_id=db_event.company_id
    )
    db.add(db_staff)
    db.commit()
    db.refresh(db_staff)
    return db_staff

@app.get("/events/{event_id}/staff", response_model=List[schemas.Staff])
def read_event_staff(event_id: str, db: Session = Depends(get_db)):
    return db.query(models.Staff).filter(models.Staff.event_id == event_id).all()

@app.delete("/staff-api/{staff_id}")
def delete_staff(staff_id: str, db: Session = Depends(get_db), current_admin: models.AdminUser = Depends(get_current_admin)):
    staff = db.query(models.Staff).filter(models.Staff.id == staff_id).first()
    if not staff:
        raise HTTPException(status_code=404, detail="Staff not found")
    
    # Optional: Verify admin belongs to the same company
    if staff.company_id != current_admin.company_id:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    db.delete(staff)
    db.commit()
    return {"message": "Staff deleted successfully"}

@app.get("/events/{event_id}/users")
def read_users(event_id: str, db: Session = Depends(get_db)):
    users = crud.get_users(db, event_id=event_id)
    # Enrich users with "is_present_today"
    today_str = datetime.datetime.utcnow().date().isoformat()
    for u in users:
        # Check if any attendance record for today (fallback validation)
        u.is_present = u.is_present or any(att.checkin_at.startswith(today_str) for att in u.attendances)
    return users

@app.get("/events/{event_id}/users/present")
def read_present_users(event_id: str, db: Session = Depends(get_db)):
    # Only return top 20 latest check-ins
    users = db.query(models.User).filter(
        models.User.event_id == event_id,
        models.User.is_present == True
    ).order_by(models.User.last_checkin.desc()).limit(20).all()
    return users

@app.get("/events/{event_id}/users/not-present")
def read_not_present_users(event_id: str, skip: int = 0, limit: int = 20, db: Session = Depends(get_db)):
    query = db.query(models.User).filter(
        models.User.event_id == event_id,
        models.User.is_present == False
    )
    total = query.count()
    users = query.offset(skip).limit(limit).all()
    return {"users": users, "total": total}

@app.get("/users/qr/{qr_hash}", response_model=schemas.User)
def get_user_by_qr(qr_hash: str, db: Session = Depends(get_db)):
    user = crud.get_user_by_qr(db, qr_hash=qr_hash)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@app.get("/users/{user_id}", response_model=schemas.User)
def get_user_by_id(user_id: str, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@app.post("/scanner/checkin")
def check_in(request: schemas.CheckInRequest, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.qr_hash == request.qr_hash).first()
    if not user:
        raise HTTPException(status_code=404, detail="Register terlebih dahulu")
    
    # Check if already checked in today (using Attendance table)
    now = datetime.datetime.utcnow()
    today_str = now.date().isoformat()
    
    existing_attendance = db.query(models.Attendance).filter(
        models.Attendance.user_id == user.id,
        models.Attendance.event_id == user.event_id
    ).all()
    
    already_done = False
    for att in existing_attendance:
        if att.checkin_at.startswith(today_str):
            already_done = True
            break
            
    if already_done:
        return {
            "message": f"{user.full_name}, Anda telah check-in", 
            "user": user.full_name, 
            "is_present": True,
            "event_id": user.event_id,
            "already_done": True
        }
            
    # Perform check-in (Create record in attendances)
    new_attendance = models.Attendance(
        user_id=user.id,
        event_id=user.event_id,
        checkin_at=now.isoformat()
    )
    db.add(new_attendance)
    
    user.is_present = True # Keep for legacy/total count
    user.last_checkin = now.isoformat()
    db.commit()
    db.refresh(user)
    
    return {
        "message": "Check-in successful", 
        "user": user.full_name, 
        "is_present": user.is_present,
        "event_id": user.event_id
    }

@app.post("/scanner/redeem")
def redeem(request: schemas.RedeemRequest, db: Session = Depends(get_db)):
    result = crud.redeem_voucher(
        db, 
        voucher_id=request.voucher_id, 
        qr_hash=request.qr_hash, 
        user_id=request.user_id
    )
    if isinstance(result, dict) and "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return {"message": "Redemption successful", "redemption_id": result.id}

@app.get("/users/{user_id}/redemptions", response_model=List[schemas.Redemption])
def read_user_redemptions(user_id: str, db: Session = Depends(get_db)):
    return db.query(models.Redemption).filter(models.Redemption.user_id == user_id).all()
