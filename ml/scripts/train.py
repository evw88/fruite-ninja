import argparse
import json
import os
import shutil
import sys
from pathlib import Path
import torch
from ultralytics import YOLO

def train_yolo(
    data_yaml: str = "ml/data/processed/dataset.yaml",
    model_name: str = "yolov8n.pt",
    epochs: int = 50,
    imgsz: int = 640,
    batch: int = 8,
    patience: int = 20,
    device: str = "auto",
    workers: int = 0,
    project: str = "ml/runs/detect",
    name: str = "fruit_vision_run",
    seed: int = 42
):
    # Detect GPU
    if device == "auto":
        if torch.cuda.is_available():
            target_device = 0
            gpu_name = torch.cuda.get_device_name(0)
            print(f"🚀 NVIDIA GPU Detected: {gpu_name} (CUDA 12.x enabled, using Device 0)")
        else:
            target_device = "cpu"
            print("⚠️ CUDA GPU not detected, falling back to CPU.")
    else:
        target_device = device
        print(f"🎯 Target compute device set to: {target_device}")

    # Use resolved absolute project path so outputs go directly to ml/runs/detect/<name>
    abs_project = str(Path(project).resolve())
    print(f"Initializing YOLO training with {model_name} on {data_yaml} (workers={workers})...")
    
    # Initialize YOLO model
    model = YOLO(model_name)

    # Configure training arguments (workers=0 for instant zero-latency start on Windows)
    results = model.train(
        data=data_yaml,
        epochs=epochs,
        imgsz=imgsz,
        batch=batch,
        patience=patience,
        device=target_device,
        workers=workers,
        project=abs_project,
        name=name,
        seed=seed,
        fliplr=0.0,
        plots=True,
        save=True,
        val=True,
        exist_ok=True
    )

    actual_save_dir = Path(results.save_dir)
    target_run_dir = Path(project) / name
    target_run_dir.mkdir(parents=True, exist_ok=True)

    # Copy weights to target run dir if different
    target_weights_dir = target_run_dir / "weights"
    target_weights_dir.mkdir(parents=True, exist_ok=True)

    actual_best = actual_save_dir / "weights" / "best.pt"
    actual_last = actual_save_dir / "weights" / "last.pt"

    dest_best = target_weights_dir / "best.pt"
    dest_last = target_weights_dir / "last.pt"

    if actual_best.exists() and actual_best != dest_best:
        shutil.copy2(actual_best, dest_best)
    if actual_last.exists() and actual_last != dest_last:
        shutil.copy2(actual_last, dest_last)

    print("Training completed successfully!")
    print(f"Best weights saved to: {dest_best}")

    # Evaluate validation metrics
    val_metrics = model.val(data=data_yaml, split='val', device=target_device, workers=workers)
    
    map50_per_class = val_metrics.box.ap50 if hasattr(val_metrics.box, 'ap50') else []
    fruit_map50 = float(map50_per_class[0]) if len(map50_per_class) > 0 else 0.0
    bomb_map50 = float(map50_per_class[1]) if len(map50_per_class) > 1 else 0.0

    summary = {
        "best_weights": str(dest_best),
        "last_weights": str(dest_last),
        "overall_map50": float(val_metrics.box.map50),
        "overall_map50_95": float(val_metrics.box.map),
        "fruit_map50": fruit_map50,
        "bomb_map50": bomb_map50,
        "results_dir": str(target_run_dir)
    }

    with open(target_run_dir / "training_summary.json", 'w', encoding='utf-8') as f:
        json.dump(summary, f, indent=2)

    return summary

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train YOLO model for Fruit Vision Agent")
    parser.add_argument("--data", type=str, default="ml/data/processed/dataset.yaml")
    parser.add_argument("--model", type=str, default="yolov8n.pt")
    parser.add_argument("--epochs", type=int, default=50)
    parser.add_argument("--imgsz", type=int, default=640)
    parser.add_argument("--batch", type=int, default=8)
    parser.add_argument("--patience", type=int, default=20)
    parser.add_argument("--device", type=str, default="auto")
    parser.add_argument("--workers", type=int, default=0)
    parser.add_argument("--project", type=str, default="ml/runs/detect")
    parser.add_argument("--name", type=str, default="fruit_vision_run")
    parser.add_argument("--seed", type=int, default=42)

    args = parser.parse_args()
    train_yolo(
        data_yaml=args.data,
        model_name=args.model,
        epochs=args.epochs,
        imgsz=args.imgsz,
        batch=args.batch,
        patience=args.patience,
        device=args.device,
        workers=args.workers,
        project=args.project,
        name=args.name,
        seed=args.seed
    )
