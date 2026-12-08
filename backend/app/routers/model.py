import os
from pathlib import Path
from typing import List, Dict, Any
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from ml.scripts.export_models import export_all_models

router = APIRouter(prefix="/model", tags=["Model"])

class ExportRequest(BaseModel):
    weights_path: str = "ml/runs/detect/fruit_vision_run/weights/best.pt"
    imgsz: int = 640

@router.post("/export")
def export_model(req: ExportRequest):
    w_path = Path(req.weights_path)
    if not w_path.exists():
        # Fallback to last available best.pt
        best_pt_candidates = list(Path("ml/runs/detect").rglob("best.pt"))
        if best_pt_candidates:
            w_path = best_pt_candidates[-1]
        else:
            raise HTTPException(status_code=404, detail=f"Weights file '{req.weights_path}' not found.")

    try:
        export_all_models(
            weights_path=str(w_path),
            onnx_out_dir="models/onnx",
            tflite_out_dir="models/tflite",
            imgsz=req.imgsz
        )
        return {
            "success": True,
            "message": "Model exported successfully to ONNX and TFLite",
            "onnx": "/static/models/onnx/fruit_vision_yolo.onnx",
            "tflite": "/static/models/tflite/fruit_vision_yolo.tflite"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Export failed: {str(e)}")

@router.get("/list")
def list_models():
    models = []
    
    # PT models
    for pt in Path("ml/runs/detect").rglob("*.pt"):
        models.append({
            "name": pt.name,
            "type": "PyTorch",
            "path": str(pt),
            "size_mb": round(pt.stat().st_size / (1024 * 1024), 2),
            "modified": pt.stat().st_mtime
        })

    # ONNX models
    for onx in Path("models/onnx").rglob("*.onnx"):
        models.append({
            "name": onx.name,
            "type": "ONNX",
            "path": str(onx),
            "url": f"/static/models/onnx/{onx.name}",
            "size_mb": round(onx.stat().st_size / (1024 * 1024), 2),
            "modified": onx.stat().st_mtime
        })

    # TFLite models
    for tfl in Path("models/tflite").rglob("*.tflite"):
        models.append({
            "name": tfl.name,
            "type": "TFLite",
            "path": str(tfl),
            "url": f"/static/models/tflite/{tfl.name}",
            "size_mb": round(tfl.stat().st_size / (1024 * 1024), 2),
            "modified": tfl.stat().st_mtime
        })

    return models
