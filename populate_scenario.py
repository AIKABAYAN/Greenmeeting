
from backend.database import SessionLocal
from backend import models, crud, schemas
import random
from datetime import datetime, timedelta

db = SessionLocal()

# Reset database for fresh scenario
models.Base.metadata.drop_all(bind=db.get_bind())
models.Base.metadata.create_all(bind=db.get_bind())

# Universal testing credentials
UNIV_PASS = "a"
UNIV_PIN = "1111"

# Data for randomization
hotels = ["The Ritz-Carlton Mega Kuningan", "Hotel Mulia Senayan", "Grand Hyatt Jakarta", "Fairmont Jakarta", "JW Marriott Hotel Jakarta"]
industries = ["Teknologi", "Finansial", "Food & Beverage", "Logistik", "Kesehatan"]
staff_names = ["Budi Scanner", "Susi Operator", "Andi Gatekeeper", "Rina Staff"]

# 1. Create Super Admin
super_admin = crud.create_admin_user(db, schemas.AdminUserCreate(
    email="admin@admin.com",
    password=UNIV_PASS,
    full_name="Platform Master",
    company_id="platform"
))
super_admin.is_super_admin = True
db.commit()

print(f"Created Super Admin: admin@admin.com / {UNIV_PASS}")

# 2. Create 5 Tenants
for i in range(1, 6):
    company_name = f"Company {i} Ent"
    subdomain = f"company{i}"
    
    company = crud.create_company(db, schemas.CompanyCreate(
        company_name=company_name, subdomain=subdomain
    ))
    
    crud.create_admin_user(db, schemas.AdminUserCreate(
        email=f"tenant{i}@tenant{i}.com", password=UNIV_PASS,
        full_name=f"Admin {company_name}", company_id=company.id
    ))
    
    for j in range(1, 3):
        event = crud.create_event(db, schemas.EventCreate(
            title=f"Mega Summit {company_name} - Part {j}",
            event_slug=f"summit-{i}-{j}",
            location=random.choice(hotels),
            location_url="https://maps.google.com"
        ), company_id=company.id)
        
        tiers = [crud.create_tier(db, schemas.TierCreate(tier_name=t), event_id=event.id) for t in ["Member", "VIP", "VVIP"]]
        
        # 3. Create Staff (PIN: 1111)
        for s in range(2):
            s_phone = f"0899{i}{j}{s:05}"
            new_staff = models.Staff(
                company_id=company.id,
                event_id=event.id,
                full_name=random.choice(staff_names),
                phone_number=s_phone,
                pin=UNIV_PIN
            )
            db.add(new_staff)

        # 4. Create Attendees (PIN: 1111)
        for k in range(1, 11):
            phone = f"08{i}{j}{k:07}"
            crud.create_user(db, schemas.UserCreate(
                full_name=f"Attendee {k} at {event.title}",
                nickname="User",
                email=f"user{k}@c{i}e{j}.com",
                phone_number=phone,
                jabatan="Professional",
                industry=random.choice(industries),
                tier_id=random.choice(tiers).id
            ), company_id=company.id, event_id=event.id)
            
            # Manually update PIN to 1111 because crud.create_user generates random PIN
            user = db.query(models.User).filter(models.User.phone_number == phone).first()
            user.pin = UNIV_PIN

db.commit()
db.close()

print("\n--- NEW UNIVERSAL SCENARIO ---")
print(f"All Admin/Tenant Passwords: {UNIV_PASS}")
print(f"All Staff/Attendee PINs: {UNIV_PIN}")
print(f"Example Staff Phone: 08991100000")
print(f"Example Attendee Phone: 08110000001")
print("\nDatabase reset and repopulated.")
