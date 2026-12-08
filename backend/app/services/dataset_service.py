import os
import json
import shutil
import subprocess
import glob
from pathlib import Path
from typing import Dict, List, Any, Optional
from backend.app.schemas.dataset import (
    DatasetSummaryResponse,
    DatasetPreviewItem,
    BoundingBox,
    ValidationReportResponse
)
from ml.scripts.validate_dataset import validate_and_process_dataset

RAW_DATA_DIR = Path("ml/data/raw")
PROCESSED_DATA_DIR = Path("ml/data/processed")

class DatasetService:
    def __init__(self):
        RAW_DATA_DIR.mkdir(parents=True, exist_ok=True)
        PROCESSED_DATA_DIR.mkdir(parents=True, exist_ok=True)

    def import_local_folder(self, source_folder: str = "final_dataset") -> Dict[str, Any]:
        """Imports an already downloaded local dataset folder (e.g. final_dataset) into raw data directory"""
        src = Path(source_folder)
        if not src.exists():
            return {
                "success": False,
                "message": f"Local folder '{source_folder}' does not exist."
            }

        img_files = list(src.glob("*.png")) + list(src.glob("*.jpg")) + list(src.glob("*.jpeg"))
        txt_files = list(src.glob("*.txt")) + list(src.glob("*.xml"))
        all_files = list(src.glob("*.*"))

        if not all_files:
            return {
                "success": False,
                "message": f"No files found in '{source_folder}'."
            }

        copied_count = 0
        for f in all_files:
            dest = RAW_DATA_DIR / f.name
            shutil.copy2(f, dest)
            copied_count += 1

        return {
            "success": True,
            "message": f"Successfully imported {copied_count} files ({len(img_files)} images, {len(txt_files)} labels) from local '{source_folder}' folder.",
            "copied_count": copied_count,
            "images_count": len(img_files),
            "labels_count": len(txt_files)
        }

    def import_kaggle_dataset(self, slug: str = "jisnusarav/fruitninja-dataset") -> Dict[str, Any]:
        """Attempts Kaggle CLI download with fallback to local final_dataset if available"""
        # If final_dataset exists locally, offer direct import fallback
        if Path("final_dataset").exists() and len(list(Path("final_dataset").glob("*.png"))) > 0:
            print("📁 Local 'final_dataset' folder detected, importing directly...")
            return self.import_local_folder("final_dataset")

        cmd = ["kaggle", "datasets", "download", "-d", slug, "-p", str(RAW_DATA_DIR), "--unzip"]
        print(f"📥 Executing: {' '.join(cmd)}")

        try:
            result = subprocess.run(cmd, capture_output=True, text=True, check=True)
            return {
                "success": True,
                "message": f"Successfully imported Kaggle dataset '{slug}'",
                "stdout": result.stdout
            }
        except Exception as e:
            # Fallback to local directory if exists
            if Path("final_dataset").exists():
                return self.import_local_folder("final_dataset")
            return {
                "success": False,
                "message": f"Kaggle CLI not available. Please place downloaded images in 'final_dataset/' or 'ml/data/raw/'. ({str(e)})",
                "error": str(e)
            }

    def get_summary(self) -> DatasetSummaryResponse:
        """Returns overview of raw and processed dataset state"""
        raw_images = list(RAW_DATA_DIR.rglob("*.jpg")) + list(RAW_DATA_DIR.rglob("*.png"))
        is_imported = len(raw_images) > 0

        report_file = PROCESSED_DATA_DIR / "conversion_report.json"
        if report_file.exists():
            try:
                with open(report_file, 'r', encoding='utf-8') as f:
                    rep = json.load(f)
                return DatasetSummaryResponse(
                    is_imported=is_imported,
                    is_validated=True,
                    raw_dir=str(RAW_DATA_DIR),
                    processed_dir=str(PROCESSED_DATA_DIR),
                    total_images=rep.get("total_images_processed", len(raw_images)),
                    total_labels=rep.get("total_images_processed", 0),
                    total_fruits=rep.get("fruit_instances", 0),
                    total_bombs=rep.get("bomb_instances", 0),
                    annotation_format=rep.get("annotation_format", "YOLO Format"),
                    license=rep.get("license", "Local / Open"),
                    split_counts=rep.get("split_counts", {}),
                    validation_status="passed" if rep.get("quality_gate_passed") else "failed",
                    errors_count=rep.get("invalid_box_count", 0) + rep.get("corrupt_images", 0),
                    warning_messages=rep.get("quality_gate_errors", [])
                )
            except Exception as e:
                print(f"Error reading report: {e}")

        return DatasetSummaryResponse(
            is_imported=is_imported,
            is_validated=False,
            raw_dir=str(RAW_DATA_DIR),
            processed_dir=str(PROCESSED_DATA_DIR),
            total_images=len(raw_images),
            total_labels=0,
            total_fruits=0,
            total_bombs=0,
            annotation_format="Raw / Unvalidated",
            license="Local Downloaded Version",
            split_counts={},
            validation_status="pending",
            errors_count=0,
            warning_messages=[]
        )

    def validate_dataset(self) -> ValidationReportResponse:
        """Executes sequence-aware validation and YOLO conversion"""
        rep = validate_and_process_dataset(str(RAW_DATA_DIR), str(PROCESSED_DATA_DIR))

        return ValidationReportResponse(
            passed=rep.get("quality_gate_passed", False),
            total_images=rep.get("total_images_processed", 0),
            total_labels=rep.get("total_images_processed", 0),
            fruit_instances=rep.get("fruit_instances", 0),
            bomb_instances=rep.get("bomb_instances", 0),
            invalid_box_count=rep.get("invalid_box_count", 0),
            corrupt_image_count=rep.get("corrupt_images", 0),
            missing_label_count=rep.get("missing_labels", 0),
            split_sequence_count=rep.get("sequence_count", 0),
            license=rep.get("license", "Local Downloaded Dataset"),
            quality_gate_errors=rep.get("quality_gate_errors", []),
            report_file=str(PROCESSED_DATA_DIR / "conversion_report.json")
        )

    def get_preview(
        self,
        page: int = 1,
        page_size: int = 24,
        split: str = "train",
        filter_bomb: bool = False
    ) -> List[DatasetPreviewItem]:
        """Returns paginated preview items with bounding boxes"""
        images_dir = PROCESSED_DATA_DIR / "images" / split
        labels_dir = PROCESSED_DATA_DIR / "labels" / split

        if not images_dir.exists():
            return []

        img_files = sorted(list(images_dir.glob("*.jpg")) + list(images_dir.glob("*.png")))
        preview_items: List[DatasetPreviewItem] = []

        for img_path in img_files:
            stem = img_path.stem
            label_path = labels_dir / f"{stem}.txt"

            boxes: List[BoundingBox] = []
            has_bomb = False

            if label_path.exists():
                with open(label_path, 'r', encoding='utf-8') as lf:
                    for line in lf:
                        parts = line.strip().split()
                        if len(parts) >= 5:
                            cls_id = int(parts[0])
                            if cls_id == 1:
                                has_bomb = True
                            boxes.append(BoundingBox(
                                class_id=cls_id,
                                class_name="bomb" if cls_id == 1 else "fruit",
                                x_center=float(parts[1]),
                                y_center=float(parts[2]),
                                width=float(parts[3]),
                                height=float(parts[4])
                            ))

            if filter_bomb and not has_bomb:
                continue

            preview_items.append(DatasetPreviewItem(
                image_id=stem,
                image_url=f"/static/dataset/processed/images/{split}/{img_path.name}",
                split=split,
                width=1280,
                height=720,
                boxes=boxes,
                has_bomb=has_bomb,
                is_valid=True
            ))

        start_idx = (page - 1) * page_size
        return preview_items[start_idx:start_idx + page_size]

dataset_service = DatasetService()
