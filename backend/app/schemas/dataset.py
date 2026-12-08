from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional

class DatasetImportRequest(BaseModel):
    dataset_slug: str = Field(default="jisnusarav/fruitninja-dataset", description="Kaggle dataset slug")
    extract_dir: Optional[str] = Field(default=None, description="Target raw data directory")

class LocalDatasetImportRequest(BaseModel):
    source_folder: str = Field(default="final_dataset", description="Local folder name containing downloaded frames")

class DatasetSummaryResponse(BaseModel):
    is_imported: bool = False
    is_validated: bool = False
    raw_dir: str = ""
    processed_dir: str = ""
    total_images: int = 0
    total_labels: int = 0
    total_fruits: int = 0
    total_bombs: int = 0
    annotation_format: str = "Unknown"
    license: str = "Unknown"
    split_counts: Dict[str, int] = {}
    validation_status: str = "pending"
    errors_count: int = 0
    warning_messages: List[str] = []

class BoundingBox(BaseModel):
    class_id: int
    class_name: str
    x_center: float
    y_center: float
    width: float
    height: float
    confidence: Optional[float] = None

class DatasetPreviewItem(BaseModel):
    image_id: str
    image_url: str
    split: str
    width: int
    height: int
    boxes: List[BoundingBox]
    has_bomb: bool
    is_valid: bool
    error_reason: Optional[str] = None

class ValidationReportResponse(BaseModel):
    passed: bool
    total_images: int
    total_labels: int
    fruit_instances: int
    bomb_instances: int
    invalid_box_count: int
    corrupt_image_count: int
    missing_label_count: int
    split_sequence_count: int
    license: str
    quality_gate_errors: List[str]
    report_file: str
