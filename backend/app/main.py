import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.config import settings
from app.database import Base, engine
from app.auth.router import router as auth_router
from app.routers import upload, report, prescription, interactions, chat, health, admin, ai
from app.routers.profile import router as profile_router
from app.routers.notifications import router as notifications_router
from app.routers.reminders import router as reminders_router
from app.routers import report_enhanced, prescription_enhanced, advanced_analysis

app = FastAPI(
    title="MediSense AI API",
    description="Production healthcare intelligence platform",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Route registration
app.include_router(auth_router)
app.include_router(upload.router)
app.include_router(report.router)
app.include_router(report_enhanced.router)
app.include_router(prescription.router)
app.include_router(prescription_enhanced.router)
app.include_router(interactions.router)
app.include_router(chat.router)
app.include_router(health.router)
app.include_router(admin.router)
app.include_router(ai.router)
app.include_router(profile_router)
app.include_router(notifications_router)
app.include_router(reminders_router)
app.include_router(advanced_analysis.router)

# Mount static folder for avatar picture storage
os.makedirs(os.path.join("static", "avatars"), exist_ok=True)
app.mount("/static", StaticFiles(directory="static"), name="static")


@app.on_event("startup")
def startup():
    try:
        Base.metadata.create_all(bind=engine)
        from app.database import upgrade_schema

        upgrade_schema(engine)
        _seed_admin()
    except Exception:
        pass


def _seed_admin():
    from sqlalchemy.orm import Session
    from app.database import SessionLocal
    from app.models import User
    from app.auth.security import hash_password

    db = SessionLocal()
    try:
        if not db.query(User).filter(User.email == "admin@medisense.ai").first():
            db.add(
                User(
                    name="Admin",
                    email="admin@medisense.ai",
                    password_hash=hash_password("Admin123!"),
                    role="admin",
                    email_verified=True,
                )
            )
            db.commit()
    finally:
        db.close()


@app.get("/")
def root():
    return {"service": "MediSense AI", "version": "2.0.0", "mock": settings.use_mock_ai}


@app.get("/health")
def health_check():
    return {"status": "healthy"}
