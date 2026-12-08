from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from backend.app.schemas.inference import InferenceImageResponse
from backend.app.services.inference_service import inference_service

router = APIRouter(prefix="/inference", tags=["Inference"])

@router.post("/image", response_model=InferenceImageResponse)
async def infer_image(
    file: UploadFile = File(...),
    fruit_conf: float = Form(0.60),
    bomb_conf: float = Form(0.40),
    bomb_clearance: float = Form(120.0),
    mode: str = Form("dry-run")
):
    try:
        contents = await file.read()
        res = inference_service.predict_image(
            image_bytes=contents,
            fruit_conf=fruit_conf,
            bomb_conf=bomb_conf,
            bomb_clearance=bomb_clearance,
            mode=mode
        )
        return res
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Inference error: {str(e)}")
