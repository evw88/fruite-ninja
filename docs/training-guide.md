# FruitVision Agent • Training & Safety Guide

This guide covers dataset preparation, YOLO training, safety evaluation protocols, and edge deployment for `fruit-vision-agent`.

---

## 1. Dataset Preparation

### Kaggle Dataset Download
The platform uses `jisnusarav/fruitninja-dataset` as its initial baseline:
```powershell
pip install kaggle
kaggle datasets download -d jisnusarav/fruitninja-dataset -p ml/data/raw --unzip
```

### Validation & Conversion Workflow
Run the dataset validation script:
```powershell
.\.venv\Scripts\python ml/scripts/validate_dataset.py ml/data/raw ml/data/processed
```

What the validator does:
1. **Format Detection**: Auto-detects VOC XML, COCO JSON, or YOLO TXT annotations.
2. **Temporal Leakage Prevention**: Groups adjacent video frames into sequences and performs sequence-level splitting:
   - 80% Training sequences
   - 10% Validation sequences
   - 10% Test sequences
3. **Class Normalization**:
   - `0 = fruit` (all fruit varieties merged)
   - `1 = bomb`
4. **Quality Filtering**: Removes bounding boxes $< 8\times 8\text{px}$ and unreadable images.
5. **Quality Gate**: Asserts $\ge 100$ bomb instances and $< 2\%$ invalid labels.
6. **Artifact Output**:
   - `ml/data/processed/dataset.yaml`
   - `ml/data/processed/splits.json`
   - `ml/data/processed/conversion_report.json`
   - `ml/data/processed/validation_errors.csv`
   - `ml/data/processed/visual_review.html` (interactive HTML review gallery)

---

## 2. YOLO Model Training

Train the lightweight YOLO nano detector:
```powershell
.\.venv\Scripts\python ml/scripts/train.py --data ml/data/processed/dataset.yaml --model yolov8n.pt --epochs 50 --imgsz 640 --batch 8 --patience 20
```

### Hyperparameters:
| Parameter | Default | Description |
|---|---|---|
| `--model` | `yolov8n.pt` | Lightweight nano detector |
| `--epochs` | `50` | Maximum training iterations |
| `--imgsz` | `640` | Resolution for feature extraction |
| `--batch` | `8` | Batch size (tuned for CPU/GPU) |
| `--patience` | `20` | Early stopping threshold |
| `--fliplr` | `0.0` | Disabled to preserve parabolic gravity physics |

---

## 3. Strict Safety Gate Audit

Run held-out safety evaluation:
```powershell
.\.venv\Scripts\python ml/scripts/evaluate.py --weights ml/runs/detect/fruit_vision_run/weights/best.pt --data ml/data/processed/dataset.yaml --split test
```

### Safety Criteria:
- **Bomb Recall Requirement**: $\ge 99.0\%$.
- **Bomb False Negatives**: Must be **0** on the safety verification split.
- **Fail-Safe Action**: If the safety audit fails, the script exits with code `1`, and the autonomy system is locked in **DRY-RUN** mode.

---

## 4. Model Export (ONNX & TFLite)

Export the verified weights:
```powershell
.\.venv\Scripts\python ml/scripts/export_models.py --weights ml/runs/detect/fruit_vision_run/weights/best.pt
```

Outputs:
- `models/onnx/fruit_vision_yolo.onnx`: Used directly in React frontend via ONNX Runtime Web.
- `models/tflite/fruit_vision_yolo.tflite`: INT8 / Float32 quantized model for Android / edge inference.

---

## 5. Troubleshooting & FAQ

- **Kaggle API Error**: Ensure `~/.kaggle/kaggle.json` exists with valid API token.
- **Out of Memory during Training**: Lower `--batch` to `4` or `--imgsz` to `480`.
- **High Bomb False Positives**: Adjust bomb confidence threshold in the Inference Playground.
