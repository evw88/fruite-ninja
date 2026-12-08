import time
import math
import cv2
import numpy as np
from pathlib import Path
from typing import List, Dict, Any, Optional, Tuple
from PIL import Image
import io

from backend.app.schemas.inference import (
    DetectedEntity,
    SwipeWayPoint,
    ProposedSwipeRoute,
    InferenceImageResponse
)

class InferenceService:
    def __init__(self):
        self.model = None
        self.weights_path: Optional[str] = None

    def load_model(self, weights_path: Optional[str] = None):
        from ultralytics import YOLO
        if not weights_path:
            # Look for best available weights
            candidates = list(Path("ml/runs/detect").rglob("best.pt"))
            if candidates:
                weights_path = str(candidates[-1])
            else:
                weights_path = "yolov8n.pt"

        if self.weights_path != weights_path or self.model is None:
            print(f"🧠 Loading YOLO model weights from: {weights_path}")
            self.model = YOLO(weights_path)
            self.weights_path = weights_path

    def predict_image(
        self,
        image_bytes: bytes,
        fruit_conf: float = 0.60,
        bomb_conf: float = 0.40,
        bomb_clearance: float = 120.0,
        mode: str = "dry-run"
    ) -> InferenceImageResponse:
        self.load_model()

        start_time = time.time()
        # Read image
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if img is None:
            raise ValueError("Failed to decode input image.")

        h, w, _ = img.shape

        # Run inference
        results = self.model(img, verbose=False)[0]
        inference_time_ms = (time.time() - start_time) * 1000

        detections: List[DetectedEntity] = []
        fruit_entities: List[DetectedEntity] = []
        bomb_entities: List[DetectedEntity] = []

        entity_id = 0
        for box in results.boxes:
            cls_id = int(box.cls[0].item())
            conf = float(box.conf[0].item())
            xyxy = box.xyxy[0].tolist()

            # Filter thresholds
            if cls_id == 1 and conf < bomb_conf:
                continue
            if cls_id == 0 and conf < fruit_conf:
                continue

            cx = (xyxy[0] + xyxy[2]) / 2
            cy = (xyxy[1] + xyxy[3]) / 2
            bw = xyxy[2] - xyxy[0]
            bh = xyxy[3] - xyxy[1]
            radius = max(bw, bh) / 2

            entity_id += 1
            entity = DetectedEntity(
                id=entity_id,
                class_id=cls_id,
                class_name="bomb" if cls_id == 1 else "fruit",
                confidence=round(conf, 3),
                bbox=[round(x, 1) for x in xyxy],
                center=[round(cx, 1), round(cy, 1)],
                radius=round(radius, 1),
                predicted_center_150ms=[round(cx, 1), round(cy + 15, 1)] # downward velocity heuristic
            )

            detections.append(entity)
            if cls_id == 1:
                bomb_entities.append(entity)
            else:
                fruit_entities.append(entity)

        # Plan swipe route
        route = self._plan_safe_swipe_route(
            fruit_entities,
            bomb_entities,
            bomb_clearance,
            inference_time_ms
        )

        return InferenceImageResponse(
            width=w,
            height=h,
            inference_time_ms=round(inference_time_ms, 2),
            detections=detections,
            fruits_count=len(fruit_entities),
            bombs_count=len(bomb_entities),
            proposed_route=route,
            mode=mode
        )

    def _plan_safe_swipe_route(
        self,
        fruits: List[DetectedEntity],
        bombs: List[DetectedEntity],
        bomb_clearance: float,
        latency_ms: float
    ) -> Optional[ProposedSwipeRoute]:
        if not fruits:
            return None

        # Sort fruits by confidence descending
        sorted_fruits = sorted(fruits, key=lambda f: f.confidence, reverse=True)
        # Select up to 3 candidate fruits for combo
        targets = sorted_fruits[:3]
        target_ids = [f.id for f in targets]

        waypoints: List[SwipeWayPoint] = []
        for f in targets:
            waypoints.append(SwipeWayPoint(
                x=f.center[0],
                y=f.center[1],
                target_fruit_id=f.id
            ))

        # Check safety: verify distance from every point along proposed route segments to every bomb
        is_safe = True
        rejection_reason = None

        if latency_ms > 85.0:
            is_safe = False
            rejection_reason = f"Latency threshold exceeded ({latency_ms:.1f}ms > 85ms). Frame data stale."
        else:
            for b in bombs:
                bx, by = b.center
                for i in range(len(waypoints) - 1):
                    p1 = (waypoints[i].x, waypoints[i].y)
                    p2 = (waypoints[i+1].x, waypoints[i+1].y)
                    dist = self._point_to_line_segment_dist((bx, by), p1, p2)
                    if dist < bomb_clearance:
                        is_safe = False
                        rejection_reason = f"Route passes too close to Bomb #{b.id} (distance: {dist:.1f}px < clearance: {bomb_clearance}px)."
                        break
                if not is_safe:
                    break

        return ProposedSwipeRoute(
            is_safe=is_safe,
            rejection_reason=rejection_reason,
            target_fruit_ids=target_ids if is_safe else [],
            waypoints=waypoints,
            bomb_clearance_px=bomb_clearance
        )

    def _point_to_line_segment_dist(self, p: Tuple[float, float], a: Tuple[float, float], b: Tuple[float, float]) -> float:
        px, py = p
        ax, ay = a
        bx, by = b
        l2 = (bx - ax)**2 + (by - ay)**2
        if l2 == 0:
            return math.hypot(px - ax, py - ay)
        t = max(0, min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / l2))
        proj_x = ax + t * (bx - ax)
        proj_y = ay + t * (by - ay)
        return math.hypot(px - proj_x, py - proj_y)

inference_service = InferenceService()
