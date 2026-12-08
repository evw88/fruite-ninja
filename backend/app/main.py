import os
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from backend.app.routers import health, dataset, training, model, inference

# Ensure essential local directories exist
Path("ml/data/raw").mkdir(parents=True, exist_ok=True)
Path("ml/data/processed").mkdir(parents=True, exist_ok=True)
Path("ml/runs/detect").mkdir(parents=True, exist_ok=True)
Path("models/onnx").mkdir(parents=True, exist_ok=True)
Path("models/tflite").mkdir(parents=True, exist_ok=True)

app = FastAPI(
    title="FruitVision Agent API",
    description="Backend API for local Fruit Ninja vision research, dataset management, YOLO training, and swipe planning.",
    version="1.0.0"
)

# Enable CORS for local React development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount local static directories
app.mount("/static/dataset", StaticFiles(directory="ml/data"), name="dataset")
app.mount("/static/models", StaticFiles(directory="models"), name="models")
app.mount("/static/runs", StaticFiles(directory="ml/runs/detect"), name="runs")

# Register API Routers under /api
app.include_router(health.router, prefix="/api")
app.include_router(dataset.router, prefix="/api")
app.include_router(training.router, prefix="/api")
app.include_router(model.router, prefix="/api")
app.include_router(inference.router, prefix="/api")

@app.get("/")
def root():
    return {
        "name": "FruitVision Agent API",
        "status": "online",
        "docs": "/docs",
        "endpoints": [
            "/api/health",
            "/api/dataset/summary",
            "/api/dataset/preview",
            "/api/dataset/validate",
            "/api/training/status",
            "/api/training/logs",
            "/api/training/metrics",
            "/api/model/list",
            "/api/inference/image"
        ]
    }
