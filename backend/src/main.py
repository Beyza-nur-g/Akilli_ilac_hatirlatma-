from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from src.config.database import connect_to_mongo, close_mongo_connection
from src.config.settings import API_PREFIX, CORS_ORIGINS
from src.modules.auth.routes import router as auth_router
from src.modules.patient.routes import router as patient_router
from src.modules.medications.routes import router as medications_router
from src.modules.reminders.routes import router as reminders_router
from src.modules.logs.routes import router as logs_router
from src.modules.family.routes import router as family_router
from src.modules.chat.routes import router as chat_router
from src.modules.ocr.routes import router as ocr_router
from src.modules.measurements.routes import router as measurements_router

app = FastAPI(
    title="İlaç Hatırlatma API",
    description="Akıllı İlaç Hatırlatma ve Yan Etki Asistanı Backend - Production Ready",
    version="2.0.0"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Events
@app.on_event("startup")
async def startup_event():
    await connect_to_mongo()

@app.on_event("shutdown")
async def shutdown_event():
    await close_mongo_connection()

# Health check
@app.get("/api/health")
async def health_check():
    return {"status": "ok", "message": "İlaç Hatırlatma API çalışıyor"}

# Routes
app.include_router(auth_router, prefix=API_PREFIX)
app.include_router(patient_router, prefix=API_PREFIX)
app.include_router(medications_router, prefix=API_PREFIX)
app.include_router(reminders_router, prefix=API_PREFIX)
app.include_router(logs_router, prefix=API_PREFIX)
app.include_router(family_router, prefix=API_PREFIX)
app.include_router(chat_router, prefix=API_PREFIX)
app.include_router(ocr_router, prefix=API_PREFIX)
app.include_router(measurements_router, prefix=API_PREFIX)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("src.main:app", host="0.0.0.0", port=8001, reload=True)
