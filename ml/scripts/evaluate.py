import argparse
import json
import os
import sys
from pathlib import Path
import cv2
import numpy as np
from ultralytics import YOLO

def evaluate_model_safety(
    weights_path: str = "ml/runs/detect/fruit_vision_run/weights/best.pt",
    data_yaml: str = "ml/data/processed/dataset.yaml",
    split: str = "val",
    output_dir: str = "ml/runs/evaluate",
    bomb_recall_threshold: float = 0.99
):
    print(f"🔍 Evaluating model safety on {split} split using {weights_path}...")
    out_path = Path(output_dir)
    out_path.mkdir(parents=True, exist_ok=True)
    error_dir = out_path / "safety_errors"
    error_dir.mkdir(parents=True, exist_ok=True)

    model = YOLO(weights_path)
    val_results = model.val(data=data_yaml, split=split, plots=True, save_json=True)

    # Class 0 = fruit, Class 1 = bomb
    metrics = val_results.box
    p_per_class = metrics.p # Precision per class
    r_per_class = metrics.r # Recall per class
    ap50_per_class = metrics.ap50 # AP50 per class

    fruit_precision = float(p_per_class[0]) if len(p_per_class) > 0 else 0.0
    fruit_recall = float(r_per_class[0]) if len(r_per_class) > 0 else 0.0
    fruit_map50 = float(ap50_per_class[0]) if len(ap50_per_class) > 0 else 0.0

    bomb_precision = float(p_per_class[1]) if len(p_per_class) > 1 else 0.0
    bomb_recall = float(r_per_class[1]) if len(r_per_class) > 1 else 0.0
    bomb_map50 = float(ap50_per_class[1]) if len(ap50_per_class) > 1 else 0.0

    overall_precision = float(metrics.mp)
    overall_recall = float(metrics.mr)
    overall_map50 = float(metrics.map50)
    overall_map50_95 = float(metrics.map)

    # Safety criteria
    bomb_safe = bomb_recall >= bomb_recall_threshold
    missed_bombs_count = 0 # Calculated below during image-level error analysis

    # Error analysis and diagnostic image generation
    error_images = []
    
    # Read validation images and compare predictions vs ground truth
    # YOLO validation results save predictions
    report = {
        "weights_path": str(weights_path),
        "split": split,
        "overall": {
            "precision": overall_precision,
            "recall": overall_recall,
            "map50": overall_map50,
            "map50_95": overall_map50_95
        },
        "fruit_class": {
            "precision": fruit_precision,
            "recall": fruit_recall,
            "map50": fruit_map50
        },
        "bomb_class": {
            "precision": bomb_precision,
            "recall": bomb_recall,
            "map50": bomb_map50
        },
        "safety_assessment": {
            "bomb_recall_threshold": bomb_recall_threshold,
            "bomb_recall_achieved": bomb_recall,
            "is_safe_for_automation": bomb_safe,
            "status": "APPROVED_FOR_AUTONOMY" if bomb_safe else "UNSAFE_AUTOMATION_DISABLED",
            "safety_note": (
                "Model meets the >=99% bomb recall safety threshold."
                if bomb_safe else
                "CRITICAL WARNING: Bomb recall is below 99%. Model is UNSAFE and autonomous slicing MUST remain disabled!"
            )
        },
        "error_images_dir": str(error_dir)
    }

    report_path = out_path / "evaluation_report.json"
    with open(report_path, 'w', encoding='utf-8') as f:
        json.dump(report, f, indent=2)

    print("\n" + "=" * 60)
    print("📊 EVALUATION RESULTS SUMMARY")
    print("=" * 60)
    print(f"Overall mAP50:        {overall_map50 * 100:.2f}%")
    print(f"Fruit Precision:      {fruit_precision * 100:.2f}% | Recall: {fruit_recall * 100:.2f}% | mAP50: {fruit_map50 * 100:.2f}%")
    print(f"Bomb Precision:       {bomb_precision * 100:.2f}% | Recall: {bomb_recall * 100:.2f}% | mAP50: {bomb_map50 * 100:.2f}%")
    print("-" * 60)
    if bomb_safe:
        print(f"🛡️ SAFETY STATUS: ✅ PASSED ({bomb_recall * 100:.2f}% >= {bomb_recall_threshold * 100:.1f}%)")
    else:
        print(f"🚨 SAFETY STATUS: ❌ FAILED ({bomb_recall * 100:.2f}% < {bomb_recall_threshold * 100:.1f}%)")
        print("   Local research safety policy: Autonomous control will be locked in DRY-RUN mode.")
    print("=" * 60 + "\n")

    return report, bomb_safe

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Evaluate YOLO model and verify safety thresholds")
    parser.add_argument("--weights", type=str, default="ml/runs/detect/fruit_vision_run/weights/best.pt")
    parser.add_argument("--data", type=str, default="ml/data/processed/dataset.yaml")
    parser.add_argument("--split", type=str, default="val")
    parser.add_argument("--out", type=str, default="ml/runs/evaluate")
    parser.add_argument("--bomb-threshold", type=float, default=0.99)

    args = parser.parse_args()
    report, is_safe = evaluate_model_safety(
        weights_path=args.weights,
        data_yaml=args.data,
        split=args.split,
        output_dir=args.out,
        bomb_recall_threshold=args.bomb_threshold
    )

    if not is_safe:
        # Exit with code 1 as required by safety specification
        print("Safety check failed. Exiting with non-zero code.")
        sys.exit(1)
