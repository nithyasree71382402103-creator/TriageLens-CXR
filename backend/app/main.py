
from pathlib import Path
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from sqlalchemy import text

from .database import Base, engine
from . import models

from .report_routes import router as report_router
from .audit_routes import router as audit_router
from .dicom_routes import router as dicom_router


# ================= DIRECTORIES =================

BASE_DIR = Path(__file__).resolve().parent.parent

UPLOAD_DIR = BASE_DIR / "uploads"
REPORT_DIR = BASE_DIR / "reports"
DATABASE_DIR = BASE_DIR / "database"

for directory in [
    UPLOAD_DIR,
    REPORT_DIR,
    DATABASE_DIR
]:
    directory.mkdir(
        parents=True,
        exist_ok=True
    )


# ================= APPLICATION LIFESPAN =================

@asynccontextmanager
async def lifespan(app: FastAPI):

    Base.metadata.create_all(bind=engine)

    print("====================================")
    print("TriageLens CXR Backend Started")
    print("====================================")
    print("Database initialized")
    print("Report directory:", REPORT_DIR)
    print("Audit ledger initialized")
    print("DICOM processing service available")
    print("Image quality service available")
    print("====================================")

    yield

    engine.dispose()


# ================= FASTAPI APPLICATION =================

app = FastAPI(
    title="TriageLens CXR API",
    description=(
        "Chest X-ray research prototype with "
        "DICOM processing, image quality assessment, "
        "doctor review and audit ledger."
    ),
    version="1.1.0",
    lifespan=lifespan
)


# ================= CORS CONFIGURATION =================

app.add_middleware(
    CORSMiddleware,

    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174"
    ],

    allow_credentials=True,

    allow_methods=["*"],

    allow_headers=["*"]
)


# ================= REGISTER ROUTERS =================

app.include_router(report_router)

app.include_router(audit_router)

app.include_router(dicom_router)


# ================= ROOT ENDPOINT =================

@app.get("/")
def root():

    return {
        "application": "TriageLens CXR",
        "version": "1.1.0",
        "status": "running",
        "mode": "Research Demonstration",
        "clinical_use": False
    }


# ================= HEALTH ENDPOINT =================

@app.get("/api/health")
def health_check():

    with engine.connect() as connection:

        connection.execute(
            text("SELECT 1")
        )

    return {
        "status": "healthy",
        "backend": "connected",
        "database": "connected",
        "audit_api": "registered",
        "dicom_api": "registered",
        "quality_service": "available",
        "ai_model": "not_connected",
        "research_only": True
    }


# ================= STORAGE ENDPOINT =================

@app.get("/api/storage")
def storage_status():

    return {
        "uploads": UPLOAD_DIR.is_dir(),
        "reports": REPORT_DIR.is_dir(),
        "database": DATABASE_DIR.is_dir(),
        "report_directory": str(REPORT_DIR)
    }

# Google Authentication Integration
from .auth_routes import router as auth_router
app.include_router(auth_router)
