"""
Main FastAPI Application Entry Point
Intelligent Elder Care Monitoring and Predictive Health Risk Management System
"""

import os
import sys
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

# Add parent path to sys.path so imports work smoothly whether executed from backend/ or root
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.config import settings
from app.database import engine, SessionLocal, Base, db_type
from app.services.seed_data import seed_database
from app.routes import (
    auth, sensors, residents, alerts, ml, devices, 
    reports, family, doctor, admin, care_wellbeing,
    sos, handovers, appointments, messages
)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup sequence: Create database tables and seed sample data
    print("=" * 60)
    print(f"  STARTING {settings.PROJECT_NAME}")
    print(f"  Active Database Engine: {db_type}")
    print("=" * 60)
    
    try:
        Base.metadata.create_all(bind=engine)
        print("[Database] All tables initialized successfully.")
        db = SessionLocal()
        seed_database(db)
        db.close()
    except Exception as e:
        print(f"[Database Error during startup] {e}")
        
    yield
    print("[Shutdown] Elder Care Backend stopping gracefully.")

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="IoT and Machine Learning Based Intelligent Elder Care Monitoring Backend API",
    lifespan=lifespan
)

# CORS Configuration for React Frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In development allow all origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API Routers
app.include_router(auth.router, prefix=settings.API_PREFIX)
app.include_router(sensors.router) # /api/sensor-data and /api/sensors/...
app.include_router(residents.router, prefix=settings.API_PREFIX)
app.include_router(alerts.router, prefix=settings.API_PREFIX)
app.include_router(ml.router, prefix=settings.API_PREFIX)
app.include_router(devices.router) # /devices
app.include_router(devices.router, prefix=settings.API_PREFIX) # /api/devices
app.include_router(reports.router, prefix=settings.API_PREFIX)
app.include_router(family.router, prefix=settings.API_PREFIX)
app.include_router(doctor.router, prefix=settings.API_PREFIX)
app.include_router(admin.router, prefix=settings.API_PREFIX)
app.include_router(care_wellbeing.router, prefix=settings.API_PREFIX)
app.include_router(sos.router, prefix=settings.API_PREFIX)
app.include_router(handovers.router, prefix=settings.API_PREFIX)
app.include_router(appointments.router, prefix=settings.API_PREFIX)
app.include_router(messages.router, prefix=settings.API_PREFIX)

@app.get("/")
def root_status():
    return {
        "project": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "database": db_type,
        "status": "online",
        "docs_url": "/docs",
        "api_endpoints": {
            "esp32_sensor_ingestion": "POST /api/sensor-data",
            "live_sensors": "GET /api/sensors/latest",
            "residents": "GET /api/residents",
            "alerts": "GET /api/alerts",
            "ml_risk": "GET /api/ml/status",
            "hardware_devices": "GET /api/devices",
            "reports": "GET /api/reports"
        }
    }

@app.get("/api/health")
def health_check():
    return {"status": "healthy", "database": db_type}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
