# FruitVision Agent • Research Platform

A self-contained local computer-vision and autonomous gameplay research platform. Trains a YOLO object detection model to detect flying fruits and lethal bombs in a custom local Fruit Ninja–style simulator, predicts parabolic motion trajectories, enforces strict obstacle-clearance boundaries, and interfaces exclusively with a local game instance.

> [!IMPORTANT]
> **Strict Localhost & Safety Guarantee**:
> This platform runs exclusively against `http://localhost` and self-contained procedural assets. It does NOT interact with, automate, capture, or scrape any third-party websites, games, or external services. All automation is disabled by default and restricted to dry-run overlays until safety gates pass.

---

## Project Structure

```
fruit-vision-agent/
├── README.md
├── package.json
├── .gitignore
├── apps/
│   └── simulator/              # Local Phaser 3 + Canvas Fruit Game Simulator
│       ├── index.html
│       ├── package.json
│       ├── tsconfig.json
│       ├── vite.config.ts
│       └── src/
│           ├── main.ts         # Bootstrap & window.__fruitLab exposure
│           ├── types.ts        # TypeScript schemas & annotations
│           ├── config.ts       # Physics & spawner configurations
│           ├── scenes/         # BootScene (procedural textures), GameScene
│           ├── objects/        # Fruit, Bomb, BladeTrail
│           └── utils/          # PRNG, procedural drawing, math
├── frontend/                   # React 18 + Tailwind + ONNX Runtime Web Dashboard
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts
│   └── src/
│       ├── App.tsx             # React Router navigation
│       ├── pages/              # Import, Preview, Training, Metrics, Evaluation, Inference, Simulator
│       ├── components/         # Navbar, BoundingBoxOverlay, LogStreamViewer, StatusBadge
│       ├── lib/                # API client, Browser ONNX detector
│       └── types/              # Frontend TypeScript definitions
├── backend/                    # Python 3.14 + FastAPI Server
│   ├── requirements.txt
│   └── app/
│       ├── main.py             # FastAPI entrypoint & static mounts
│       ├── routers/            # health, dataset, training, model, inference
│       ├── services/           # dataset_service, training_service, inference_service
│       └── schemas/            # Pydantic models
├── ml/                         # ML Pipeline & Dataset Engine
│   ├── data/                   # raw & processed YOLO dataset splits
│   ├── scripts/
│   │   ├── validate_dataset.py # Temporal leakage prevention & quality gate
│   │   ├── train.py            # Ultralytics YOLO training
│   │   ├── evaluate.py         # 99% Bomb recall safety gate audit
│   │   └── export_models.py    # ONNX & TFLite model exporters
│   └── runs/                   # Training weights, logs, and PR curves
├── models/                     # Exported models
│   ├── onnx/                   # ONNX models for browser inference
│   └── tflite/                 # TFLite models for Android/edge
└── docs/
    ├── architecture.md         # System design & coordinate transformations
    └── training-guide.md       # Dataset synthesis, hyperparameters, safety guide
```

---

## Quickstart Setup Guide (Windows PowerShell)

### 1. Prerequisites
- Node.js 18+ & npm
- Python 3.11+ (or Python 3.14)

### 2. Install Dependencies

```powershell
# 1. Install Simulator dependencies
cd "apps/simulator"
npm install
cd ../..

# 2. Install React Frontend dependencies
cd "frontend"
npm install
cd ../..

# 3. Setup Python Virtual Environment
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r backend/requirements.txt
```

---

## Running the Services

Start the 3 local services in separate terminal windows:

### Terminal 1: Local Game Simulator (Port 5173)
```powershell
cd "apps/simulator"
npm run dev
# URL: http://127.0.0.1:5173
```

### Terminal 2: FastAPI ML Backend (Port 8000)
```powershell
.\.venv\Scripts\uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
# API Docs: http://127.0.0.1:8000/docs
```

### Terminal 3: React Research Dashboard (Port 3000)
```powershell
cd "frontend"
npm run dev
# Dashboard: http://localhost:3000
```

---

## End-to-End ML Workflow

### Step 1: Kaggle Dataset Import & Quality Gate Validation
```powershell
# Import Kaggle dataset
kaggle datasets download -d jisnusarav/fruitninja-dataset -p ml/data/raw --unzip

# Run temporal sequence-aware validation (80/10/10 split)
.\.venv\Scripts\python ml/scripts/validate_dataset.py ml/data/raw ml/data/processed
```

### Step 2: YOLO Nano Model Training
```powershell
.\.venv\Scripts\python ml/scripts/train.py --data ml/data/processed/dataset.yaml --model yolov8n.pt --epochs 50 --imgsz 640 --batch 8
```

### Step 3: Safety Gate Evaluation
```powershell
.\.venv\Scripts\python ml/scripts/evaluate.py --weights ml/runs/detect/fruit_vision_run/weights/best.pt --data ml/data/processed/dataset.yaml --split test
```

### Step 4: Export to ONNX & TFLite
```powershell
.\.venv\Scripts\python ml/scripts/export_models.py --weights ml/runs/detect/fruit_vision_run/weights/best.pt
```

---

## Required API Routes

| Method | Route | Description |
|---|---|---|
| `GET` | `/api/health` | Health check & environment diagnostics |
| `POST` | `/api/dataset/import` | Kaggle dataset import trigger |
| `GET` | `/api/dataset/summary` | Dataset file & annotation statistics |
| `GET` | `/api/dataset/preview` | Paginated bounding box visualizer |
| `POST` | `/api/dataset/validate` | Sequence-based validation & YOLO conversion |
| `POST` | `/api/training/start` | Launch background training subprocess |
| `POST` | `/api/training/stop` | Terminate training job |
| `GET` | `/api/training/status` | Current training progress & telemetry |
| `GET` | `/api/training/logs` | SSE live log stream |
| `GET` | `/api/training/metrics` | Parsed epoch metrics & loss curves |
| `POST` | `/api/model/export` | Export PyTorch model to ONNX & TFLite |
| `GET` | `/api/model/list` | List available models |
| `POST` | `/api/inference/image` | Run detection & safe path planner on image |

---

## Safety Constraints

- **Autonomous Control**: Locked in **DRY-RUN** mode by default.
- **Emergency Stop**: Instantly halts all simulation and swipe dispatching.
- **Bomb Clearance Envelope**: Enforces a $\ge 120\text{px}$ barrier around all detected bombs.
- **Stale Data Guard**: Aborts swipe execution if detector latency exceeds $85\text{ms}$.
- **Quality Gate**: Requires Bomb Recall $\ge 99.0\%$ on held-out test data before enabling live automation.
