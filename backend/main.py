import hashlib
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base, SessionLocal
from models.domain_models import User
from presentation.routes import router
from audit_log.tracker import LogEntry, global_log_tracker

Base.metadata.create_all(bind=engine)

def hash_password(plain: str) -> str:
    return hashlib.sha256(plain.encode("utf-8")).hexdigest()

def seed_default_owner():
    db = SessionLocal()
    try:
        owner = db.query(User).filter(User.username == "admin").first()
        if not owner:
            owner = User(
                nama="Pemilik Kos Utama",
                username="admin",
                email="pemilik@kos.com",
                no_hp="081234567890",
                password_hash=hash_password("admin123"),
                role="admin",
                room_id=None,
            )
            db.add(owner)
            db.commit()
    finally:
        db.close()

seed_default_owner()

app = FastAPI(title="Sistem Manajemen Kos API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.middleware("http")
async def audit_log_middleware(request: Request, call_next):
    response = await call_next(request)
    client_ip = request.client.host if request.client else "127.0.0.1"
    entry = LogEntry(
        ip_address=client_ip,
        endpoint=f"{request.method} {request.url.path}",
        status_code=response.status_code,
    )
    db = SessionLocal()
    try:
        global_log_tracker.record_log(entry, db=db)
    finally:
        db.close()
    return response

app.include_router(router)
