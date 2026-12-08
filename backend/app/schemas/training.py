from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional

class TrainingConfig(BaseModel):
    model_name: str = Field(default="yolov8n.pt", description="Base YOLO model architecture")
    epochs: int = Field(default=50, ge=1, le=300)
    batch_size: int = Field(default=8, ge=1, le=128)
    image_size: int = Field(default=640, ge=320, le=1280)
    patience: int = Field(default=20, ge=1, le=100)
    device: str = Field(default="auto", description="cpu, 0, or auto")
    workers: int = Field(default=2, ge=0, le=16)
    data_yaml: str = Field(default="ml/data/dataset.yaml")
    seed: int = Field(default=42)

class TrainingStatusResponse(BaseModel):
    status: str # idle | running | completed | failed | stopped
    job_id: Optional[str] = None
    current_epoch: int = 0
    total_epochs: int = 0
    progress_pct: float = 0.0
    start_time: Optional[float] = None
    elapsed_seconds: float = 0.0
    best_map50: float = 0.0
    best_bomb_recall: float = 0.0
    is_safe: bool = False
    weights_path: Optional[str] = None
    onnx_path: Optional[str] = None
    tflite_path: Optional[str] = None
    error_message: Optional[str] = None

class EpochMetric(BaseModel):
    epoch: int
    train_loss: float
    val_loss: float
    fruit_precision: float
    fruit_recall: float
    fruit_map50: float
    bomb_precision: float
    bomb_recall: float
    bomb_map50: float
    overall_map50: float
    overall_map50_95: float

class MetricsResponse(BaseModel):
    job_id: str
    is_completed: bool
    is_safe: bool
    safety_summary: str
    epochs: List[EpochMetric]
    best_metrics: Dict[str, float]
    confusion_matrix_url: Optional[str] = None
    pr_curve_url: Optional[str] = None
    results_png_url: Optional[str] = None
