
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.upload_routes import router as upload_router
from app.routes import router as paper_router
from app.ai_routes import router as ai_router

app = FastAPI(
    title="ResearchPilot API",
    description="AI-powered research intelligence platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(paper_router)
app.include_router(upload_router)
app.include_router(ai_router)


@app.get("/")
def home():
    return {        "message": "Welcome to ResearchPilot!",
        "status": "Backend is running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "ResearchPilot Backend"
    }
