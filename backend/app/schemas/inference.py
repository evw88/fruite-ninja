from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional

class DetectedEntity(BaseModel):
    id: int
    class_id: int # 0=fruit, 1=bomb
    class_name: str # 'fruit' | 'bomb'
    confidence: float
    bbox: List[float] # [x1, y1, x2, y2]
    center: List[float] # [cx, cy]
    radius: float
    predicted_center_150ms: Optional[List[float]] = None

class SwipeWayPoint(BaseModel):
    x: float
    y: float
    target_fruit_id: Optional[int] = None

class ProposedSwipeRoute(BaseModel):
    is_safe: bool
    rejection_reason: Optional[str] = None
    target_fruit_ids: List[int]
    waypoints: List[SwipeWayPoint]
    bomb_clearance_px: float

class InferenceImageResponse(BaseModel):
    width: int
    height: int
    inference_time_ms: float
    detections: List[DetectedEntity]
    fruits_count: int
    bombs_count: int
    proposed_route: Optional[ProposedSwipeRoute] = None
    mode: str # 'disabled' | 'dry-run' | 'enabled'
