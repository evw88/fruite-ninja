import asyncio
from fastapi import APIRouter, HTTPException, Query
from sse_starlette.sse import EventSourceResponse
from backend.app.schemas.training import (
    TrainingConfig,
    TrainingStatusResponse,
    MetricsResponse
)
from backend.app.services.training_service import training_service

router = APIRouter(prefix="/training", tags=["Training"])

@router.post("/start")
def start_training(config: TrainingConfig):
    res = training_service.start_training(config)
    if not res.get("success"):
        raise HTTPException(status_code=400, detail=res.get("message"))
    return res

@router.post("/stop")
def stop_training():
    res = training_service.stop_training()
    return res

@router.get("/status", response_model=TrainingStatusResponse)
def get_status():
    return training_service.get_status()

@router.get("/logs-snapshot")
def get_logs_snapshot():
    return {"logs": training_service.logs[-100:] if training_service.logs else []}

@router.get("/logs")
async def stream_logs():
    """SSE endpoint streaming live training stdout/stderr lines"""
    async def event_generator():
        last_index = 0
        while True:
            logs = list(training_service.logs)
            if len(logs) > last_index:
                for line in logs[last_index:]:
                    yield {"event": "log", "data": line}
                last_index = len(logs)

            # Check if training stopped/completed
            status = training_service.status
            if status in ["completed", "failed", "stopped"] and last_index >= len(logs):
                yield {"event": "status", "data": status}
                break

            await asyncio.sleep(0.5)

    return EventSourceResponse(event_generator())

@router.get("/metrics", response_model=MetricsResponse)
def get_metrics():
    return training_service.get_metrics()
