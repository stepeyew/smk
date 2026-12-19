from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base, SessionLocal
from presentation.routes import router
from audit_log.tracker import LogEntry, global_log_tracker

# Buat tabel di PostgreSQL otomatis jika belum ada (juga bisa via Alembic)
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Sistem Manajemen Kos API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Middleware otomatis mencatat setiap request ke MemoryLogTracker & PostgreSQL
@app.middleware("http")
async def audit_log_middleware(request: Request, call_next):
    response = await call_next(request)
    client_ip = request.client.host if request.client else "127.0.0.1"
    entry = LogEntry(
        ip_address=client_ip,
        endpoint=f"{request.method} {request.url.path}",
        status_code=response.status_code
    )
    db = SessionLocal()
    try:
        global_log_tracker.record_log(entry, db=db)
    finally:
        db.close()
    return response

app.include_router(router)
