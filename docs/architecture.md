# FruitVision Agent • Architecture Specification

The **FruitVision Agent** platform is a self-contained local research framework for training computer-vision models on a custom Fruit Ninja–style browser simulator, planning obstacle-avoiding swipe trajectories, and controlling the local game instance under strict safety clearance guarantees.

---

## High-Level System Architecture

```
                               ┌──────────────────────────────────────────┐
                               │       Local Browser Simulator            │
                               │   (Phaser 3 + Canvas, 1280x720)          │
                               │     window.__fruitLab Global API         │
                               └────────────────────┬─────────────────────┘
                                                    │
                                   Frame Stream / Annotation API
                                                    │
                                                    ▼
┌───────────────────────────┐          ┌──────────────────────────────────┐
│   Kaggle / Local Raw Data │          │   Sequence-Aware Dataset Engine  │
│ jisnusarav/fruitninja-    │ ───────► │  • Leakage Prevention (80/10/10) │
│ dataset                   │          │  • Format Normalization (YOLO)   │
└───────────────────────────┘          │  • 8x8px Box & Corrupt Filter    │
                                       └────────────────┬─────────────────┘
                                                        │
                                                        ▼
┌───────────────────────────┐          ┌──────────────────────────────────┐
│   React 18 Dashboard      │ ◄─────── │    FastAPI 0.110 Backend (Py3.14)│
│ • Dataset Visual Review   │   REST   │  • Subprocess Training Manager   │
│ • Training Controls       │   + SSE  │  • YOLO Ultralytics Pipeline     │
│ • Real-time Logs & Metrics│          │  • Strict Safety Gate Audit      │
│ • ONNX Browser Inference  │          │  • ONNX & TFLite Exporters       │
└─────────────┬─────────────┘          └────────────────┬─────────────────┘
              │                                         │
              ▼                                         ▼
┌───────────────────────────┐          ┌──────────────────────────────────┐
│  In-Browser ONNX Runtime  │          │  Trajectory & Safety Planner     │
│  Zero-latency local canvas│          │  • Parabolic Motion Estimator    │
│  detections (Fruit/Bomb)  │          │  • 120px Bomb Clearance Envelope │
│                           │          │  • <85ms Latency Safety Barrier  │
└───────────────────────────┘          └──────────────────────────────────┘
```

---

## Component Breakdown

### 1. Local Simulator (`apps/simulator`)
- **Engine**: Phaser 3.88 + HTML5 Canvas + TypeScript.
- **Resolution**: 1280×720 logical canvas; scaled responsively via `Phaser.Scale.FIT`.
- **Physics**: Real-time ballistic parabolic trajectory with gravity $g = 880\text{ px/s}^2$.
- **Procedural Assets**: Dynamic Canvas/SVG generation (no copyrighted assets):
  - 8 fruit species (Watermelon, Orange, Apple, Banana, Strawberry, Coconut, Kiwi, Pineapple).
  - Whole fruit + 2 sliced rotating halves per species + juice splatter particles.
  - Black metallic bomb with brass fuse collar, burning animated spark particles, and explosion flash.
- **Global API (`window.__fruitLab`)**:
  - `getState()`: current game state, score, missed strikes, fps, active objects.
  - `reset(seed?)`: seed-deterministic resets for reproducible evaluations.
  - `getAnnotations()`: returns exact world-space bounding boxes and normalized YOLO coordinates.
  - `setAutoplay(enabled)`: algorithmic local slicer.

### 2. Dataset Processing Pipeline (`ml/scripts/validate_dataset.py`)
- **Primary Source**: Kaggle dataset `jisnusarav/fruitninja-dataset`.
- **Temporal Video-Frame Leakage Guard**:
  - Consecutive game recording frames are grouped into scene sequences.
  - Split sequentially (80% train, 10% val, 10% test) to prevent cross-split leakage.
- **Format Normalization**:
  - Converts Pascal VOC XML, COCO JSON, or custom annotations to standardized YOLO Detection format:
    $$\text{class\_id } x_\text{center } y_\text{center } \text{width } \text{height}$$
  - Class Mapping: `0 = fruit` (all fruit species merged), `1 = bomb`.
- **Quality Gate**:
  - Checks for at least 100 verified bomb instances.
  - Removes boxes $< 8\times 8$ pixels.
  - Rejects dataset if invalid label ratio $> 2\%$.

### 3. Training & Safety Evaluation Pipeline (`ml/scripts/`)
- **Training (`train.py`)**:
  - Ultralytics YOLO nano (`yolov8n.pt`).
  - No horizontal flipping (`fliplr=0.0`) to maintain gravity orientation fidelity.
  - Per-class metric tracking (Fruit vs Bomb mAP50, Precision, Recall).
- **Safety Gate (`evaluate.py`)**:
  - Policy requirement: **Bomb Recall $\ge 99.0\%$** and **0 Bomb False Negatives** on held-out test data.
  - If safety fails, exits with non-zero code and locks autonomy in Dry-Run mode.

### 4. Model Export (`export_models.py`)
- **ONNX Format**: Exported with fixed/dynamic shape for client-side browser execution with `onnxruntime-web`.
- **TensorFlow Lite**: Exported float32 / INT8 quantized for embedded and mobile deployment.

### 5. Trajectory & Safety Planner
- **Motion Prediction**: Projects future center of fruits at $t + 150\text{ms}$ based on estimated trajectory.
- **Bomb Clearance Envelope**: Enforces a radial clearance buffer ($\ge 120\text{px}$) between any point along proposed swipe segments and detected bombs.
- **Latency Barrier**: If detector latency exceeds $85\text{ms}$, frame data is classified as stale and swipe dispatch is aborted.
