from fastapi import APIRouter
import sys
import platform

router = APIRouter(tags=["Health"])

@router.get("/health")
def get_health():
    return {
        "status": "healthy",
        "service": "fruit-vision-agent-backend",
        "python_version": sys.version,
        "platform": platform.platform()
    }
