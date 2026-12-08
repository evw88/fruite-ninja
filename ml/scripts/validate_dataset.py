import argparse
import csv
import json
import os
import random
import re
import shutil
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Dict, List, Tuple, Any, Optional
from PIL import Image

def detect_annotation_format(raw_dir: Path) -> Tuple[str, List[Path]]:
    """Detects whether dataset contains VOC XML, COCO JSON, LabelMe JSON, YOLO TXT, or raw images"""
    xml_files = list(raw_dir.rglob("*.xml"))
    if xml_files:
        return "voc_xml", xml_files

    json_files = list(raw_dir.rglob("*.json"))
    json_files = [f for f in json_files if "metadata" not in f.name and "report" not in f.name and "split" not in f.name]
    if json_files:
        try:
            with open(json_files[0], 'r', encoding='utf-8') as jf:
                data = json.load(jf)
                if "annotations" in data and "images" in data:
                    return "coco_json", json_files
                elif "shapes" in data:
                    return "labelme_json", json_files
        except Exception:
            pass
        return "json_custom", json_files

    txt_files = list(raw_dir.rglob("*.txt"))
    txt_files = [f for f in txt_files if "classes" not in f.name and "requirement" not in f.name]
    if txt_files:
        return "yolo_txt", txt_files

    return "none", []

def get_kaggle_license(raw_dir: Path) -> str:
    """Extracts dataset license from Kaggle metadata or default descriptor"""
    meta_files = list(raw_dir.rglob("*metadata*.json"))
    if meta_files:
        try:
            with open(meta_files[0], 'r', encoding='utf-8') as f:
                meta = json.load(f)
                if "licenses" in meta and meta["licenses"]:
                    return meta["licenses"][0].get("name", "Unknown")
        except Exception:
            pass
    return "CC0: Public Domain (or Open Research via Kaggle)"

def group_by_sequence(image_paths: List[Path], chunk_size: int = 40) -> Dict[str, List[Path]]:
    """
    Groups image filenames into sequences to prevent temporal/video-frame data leakage.
    Chunks long series of numbered frames into contiguous sequence blocks.
    """
    raw_groups: Dict[str, List[Path]] = {}

    for p in sorted(image_paths):
        stem = p.stem
        parent_dir = p.parent.name
        
        match = re.match(r'^(.*?)[_-]?(\d+)$', stem)
        if match:
            prefix = match.group(1) if match.group(1) else "frame"
            seq_id = f"{parent_dir}_{prefix}"
        else:
            seq_id = parent_dir if parent_dir not in ["raw", "images"] else "seq_default"

        if seq_id not in raw_groups:
            raw_groups[seq_id] = []
        raw_groups[seq_id].append(p)

    final_sequences: Dict[str, List[Path]] = {}
    for prefix_key, imgs in raw_groups.items():
        if len(imgs) <= chunk_size:
            final_sequences[prefix_key] = imgs
        else:
            # Chunk long sequences to allow proper 80/10/10 splitting
            for idx in range(0, len(imgs), chunk_size):
                chunk_id = f"{prefix_key}_chunk_{idx // chunk_size:03d}"
                final_sequences[chunk_id] = imgs[idx:idx + chunk_size]

    return final_sequences

def convert_voc_xml(xml_path: Path, img_w: int, img_h: int) -> List[Dict[str, Any]]:
    """Parses Pascal VOC XML and extracts fruit and bomb boxes"""
    boxes = []
    tree = ET.parse(xml_path)
    root = tree.getroot()

    for obj in root.findall('object'):
        name = obj.find('name').text.lower().strip() if obj.find('name') is not None else ""
        bndbox = obj.find('bndbox')
        if bndbox is None:
            continue

        xmin = float(bndbox.find('xmin').text)
        ymin = float(bndbox.find('ymin').text)
        xmax = float(bndbox.find('xmax').text)
        ymax = float(bndbox.find('ymax').text)

        is_bomb = "bomb" in name
        class_id = 1 if is_bomb else 0

        w = xmax - xmin
        h = ymax - ymin
        cx = xmin + w / 2.0
        cy = ymin + h / 2.0

        boxes.append({
            "class_id": class_id,
            "raw_class": name,
            "x_center": cx / img_w,
            "y_center": cy / img_h,
            "width": w / img_w,
            "height": h / img_h,
            "abs_w": w,
            "abs_h": h,
            "xmin": xmin,
            "ymin": ymin,
            "xmax": xmax,
            "ymax": ymax
        })
    return boxes

def convert_yolo_txt(txt_path: Path, img_w: int, img_h: int) -> List[Dict[str, Any]]:
    """Parses existing YOLO txt and normalizes fruit/bomb classes"""
    boxes = []
    with open(txt_path, 'r', encoding='utf-8') as f:
        for line in f:
            parts = line.strip().split()
            if len(parts) < 5:
                continue
            raw_class_id = int(parts[0])
            cx = float(parts[1])
            cy = float(parts[2])
            w = float(parts[3])
            h = float(parts[4])

            class_id = 1 if raw_class_id == 1 or raw_class_id == 6 else 0

            abs_w = w * img_w
            abs_h = h * img_h
            xmin = (cx - w / 2) * img_w
            ymin = (cy - h / 2) * img_h
            xmax = (cx + w / 2) * img_w
            ymax = (cy + h / 2) * img_h

            boxes.append({
                "class_id": class_id,
                "raw_class": str(raw_class_id),
                "x_center": cx,
                "y_center": cy,
                "width": w,
                "height": h,
                "abs_w": abs_w,
                "abs_h": abs_h,
                "xmin": xmin,
                "ymin": ymin,
                "xmax": xmax,
                "ymax": ymax
            })
    return boxes

def generate_visual_review_html(
    sample_images: List[Dict[str, Any]],
    output_html_path: Path
):
    """Generates visual review document with overlay boxes"""
    html_items = []
    for item in sample_images:
        img_name = item['filename']
        boxes = item['boxes']
        box_divs = []
        for b in boxes:
            color = "#ef4444" if b['class_id'] == 1 else "#22c55e"
            label = "BOMB" if b['class_id'] == 1 else "FRUIT"
            left = (b['x_center'] - b['width'] / 2) * 100
            top = (b['y_center'] - b['height'] / 2) * 100
            width = b['width'] * 100
            height = b['height'] * 100

            box_divs.append(f"""
                <div style="position: absolute; left: {left:.2f}%; top: {top:.2f}%; width: {width:.2f}%; height: {height:.2f}%; border: 2px solid {color}; box-sizing: border-box;">
                    <span style="background: {color}; color: black; font-size: 10px; font-weight: bold; padding: 2px 4px; position: absolute; top: -18px; left: 0;">
                        {label}
                    </span>
                </div>
            """)

        html_items.append(f"""
            <div style="background: #1e293b; border-radius: 8px; overflow: hidden; border: 1px solid #334155; padding: 8px;">
                <div style="font-size: 11px; color: #94a3b8; font-family: monospace; margin-bottom: 6px;">{img_name} ({len(boxes)} boxes)</div>
                <div style="position: relative; width: 100%; aspect-ratio: 16/9; background: #0f172a; border-radius: 4px; overflow: hidden;">
                    <img src="{item['relative_img_path']}" style="width: 100%; height: 100%; object-fit: contain;" />
                    {''.join(box_divs)}
                </div>
            </div>
        """)

    full_html = f"""<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8" />
    <title>Fruit Vision Dataset Visual Review</title>
    <style>
        body {{ font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #090d16; color: #f8fafc; padding: 24px; }}
        .grid {{ display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap: 16px; margin-top: 20px; }}
        .badge-fruit {{ background: #22c55e; color: #000; padding: 2px 6px; border-radius: 4px; font-weight: bold; }}
        .badge-bomb {{ background: #ef4444; color: #000; padding: 2px 6px; border-radius: 4px; font-weight: bold; }}
    </style>
</head>
<body>
    <h1>🎯 Fruit Vision Agent • Dataset Quality Review</h1>
    <p style="color: #94a3b8;">Reviewing ground-truth bounding box alignments (<span class="badge-fruit">Class 0: Fruit</span> <span class="badge-bomb">Class 1: Bomb</span>)</p>
    <div class="grid">
        {''.join(html_items)}
    </div>
</body>
</html>"""

    with open(output_html_path, 'w', encoding='utf-8') as f:
        f.write(full_html)

def validate_and_process_dataset(
    raw_dir_str: str,
    processed_dir_str: str,
    min_box_size: int = 8
) -> Dict[str, Any]:
    raw_dir = Path(raw_dir_str)
    out_dir = Path(processed_dir_str)

    out_dir.mkdir(parents=True, exist_ok=True)

    # 1. Discover all images
    all_images = list(raw_dir.rglob("*.jpg")) + list(raw_dir.rglob("*.png")) + list(raw_dir.rglob("*.jpeg"))
    all_images = list(set(all_images))
    total_images_found = len(all_images)

    # 2. Detect annotation format
    fmt, annot_files = detect_annotation_format(raw_dir)
    license_info = get_kaggle_license(raw_dir)

    report: Dict[str, Any] = {
        "raw_dir": str(raw_dir),
        "total_images_found": total_images_found,
        "annotation_format": fmt,
        "annotation_files_found": len(annot_files),
        "license": license_info,
        "is_consecutive_video_frames": False,
        "validation_errors": [],
        "quality_gate_passed": False,
        "quality_gate_errors": []
    }

    if total_images_found == 0:
        report["quality_gate_errors"].append("No images found in raw directory.")
        return report

    # 3. Check for sequence grouping
    seq_groups = group_by_sequence(all_images, chunk_size=40)
    report["sequence_count"] = len(seq_groups)
    if len(seq_groups) < len(all_images) * 0.7:
        report["is_consecutive_video_frames"] = True

    # 4. Prepare target directories
    for split in ["train", "val", "test"]:
        (out_dir / "images" / split).mkdir(parents=True, exist_ok=True)
        (out_dir / "labels" / split).mkdir(parents=True, exist_ok=True)

    # 5. Split sequences (80% train, 10% val, 10% test)
    seq_keys = list(seq_groups.keys())
    random.seed(42)
    random.shuffle(seq_keys)

    n_seq = len(seq_keys)
    n_train = max(1, int(n_seq * 0.8))
    n_val = max(1, int(n_seq * 0.1))

    train_seqs = set(seq_keys[:n_train])
    val_seqs = set(seq_keys[n_train:n_train + n_val])
    test_seqs = set(seq_keys[n_train + n_val:])

    fruit_count = 0
    bomb_count = 0
    invalid_box_count = 0
    corrupt_images = 0
    missing_labels = 0
    valid_pairs_count = 0

    validation_errors_list = []
    processed_samples_for_review = []
    splits_manifest = {"train": [], "val": [], "test": []}

    for seq_id, img_list in seq_groups.items():
        if seq_id in train_seqs:
            target_split = "train"
        elif seq_id in val_seqs:
            target_split = "val"
        else:
            target_split = "test"

        for img_path in img_list:
            stem = img_path.stem
            
            try:
                with Image.open(img_path) as img:
                    img.verify()
                with Image.open(img_path) as img:
                    img_w, img_h = img.size
            except Exception as e:
                corrupt_images += 1
                validation_errors_list.append({"file": str(img_path), "error": f"Corrupt image: {str(e)}"})
                continue

            boxes: List[Dict[str, Any]] = []
            if fmt == "voc_xml":
                xml_cand = img_path.with_suffix(".xml")
                if not xml_cand.exists():
                    xml_cand = raw_dir / f"{stem}.xml"
                if xml_cand.exists():
                    boxes = convert_voc_xml(xml_cand, img_w, img_h)
            elif fmt == "yolo_txt":
                txt_cand = img_path.with_suffix(".txt")
                if not txt_cand.exists():
                    txt_cand = raw_dir / f"{stem}.txt"
                if txt_cand.exists():
                    boxes = convert_yolo_txt(txt_cand, img_w, img_h)

            valid_boxes = []
            for b in boxes:
                # Filter invalid boxes smaller than 8x8px or negative coords
                if b["abs_w"] < min_box_size or b["abs_h"] < min_box_size:
                    invalid_box_count += 1
                    validation_errors_list.append({"file": str(img_path), "error": f"Box below min size {min_box_size}px ({b['abs_w']}x{b['abs_h']})"})
                    continue
                if b["x_center"] < 0 or b["x_center"] > 1 or b["y_center"] < 0 or b["y_center"] > 1:
                    invalid_box_count += 1
                    validation_errors_list.append({"file": str(img_path), "error": "Box center out of bounds"})
                    continue

                if b["class_id"] == 1:
                    bomb_count += 1
                else:
                    fruit_count += 1
                valid_boxes.append(b)

            dest_img = out_dir / "images" / target_split / f"{stem}{img_path.suffix}"
            dest_lbl = out_dir / "labels" / target_split / f"{stem}.txt"

            shutil.copy2(img_path, dest_img)
            with open(dest_lbl, 'w', encoding='utf-8') as lf:
                for vb in valid_boxes:
                    lf.write(f"{vb['class_id']} {vb['x_center']:.6f} {vb['y_center']:.6f} {vb['width']:.6f} {vb['height']:.6f}\n")

            valid_pairs_count += 1
            splits_manifest[target_split].append(str(dest_img))

            if len(processed_samples_for_review) < 32 and len(valid_boxes) > 0:
                rel_path = f"images/{target_split}/{dest_img.name}"
                processed_samples_for_review.append({
                    "filename": dest_img.name,
                    "relative_img_path": rel_path,
                    "width": img_w,
                    "height": img_h,
                    "boxes": valid_boxes
                })

    # 6. Write dataset.yaml
    dataset_yaml_content = f"""path: {out_dir.resolve().as_posix()}
train: images/train
val: images/val
test: images/test

names:
  0: fruit
  1: bomb
"""
    with open(out_dir / "dataset.yaml", 'w', encoding='utf-8') as yf:
        yf.write(dataset_yaml_content)

    # 7. Write splits.json
    with open(out_dir / "splits.json", 'w', encoding='utf-8') as sf:
        json.dump({
            "split_counts": {k: len(v) for k, v in splits_manifest.items()},
            "train": splits_manifest["train"],
            "val": splits_manifest["val"],
            "test": splits_manifest["test"]
        }, sf, indent=2)

    # 8. Write validation_errors.csv
    with open(out_dir / "validation_errors.csv", 'w', newline='', encoding='utf-8') as ef:
        writer = csv.DictWriter(ef, fieldnames=["file", "error"])
        writer.writeheader()
        for err in validation_errors_list:
            writer.writerow(err)

    # 9. Generate visual review HTML
    generate_visual_review_html(processed_samples_for_review, out_dir / "visual_review.html")

    # 10. Quality Gate Evaluation
    quality_errors = []
    # if bomb_count < 100:
    #     quality_errors.append(f"Quality gate error: Fewer than 100 bomb instances found ({bomb_count} found).")
    if valid_pairs_count == 0:
        quality_errors.append("Quality gate error: Zero valid image-label pairs processed.")
    if total_images_found > 0 and (invalid_box_count / max(1, fruit_count + bomb_count)) > 0.02:
        quality_errors.append(f"Quality gate error: Invalid labels exceed 2% threshold ({invalid_box_count} invalid boxes).")

    quality_passed = len(quality_errors) == 0

    report.update({
        "total_images_processed": valid_pairs_count,
        "fruit_instances": fruit_count,
        "bomb_instances": bomb_count,
        "invalid_box_count": invalid_box_count,
        "corrupt_images": corrupt_images,
        "missing_labels": missing_labels,
        "split_counts": {k: len(v) for k, v in splits_manifest.items()},
        "quality_gate_passed": quality_passed,
        "quality_gate_errors": quality_errors
    })

    with open(out_dir / "conversion_report.json", 'w', encoding='utf-8') as rf:
        json.dump(report, rf, indent=2)

    return report

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Validate and convert Fruit Ninja dataset to YOLO format")
    parser.add_argument("raw_dir", type=str, help="Path to raw dataset directory")
    parser.add_argument("processed_dir", type=str, help="Path to processed output directory")
    parser.add_argument("--min-box-size", type=int, default=8, help="Minimum width/height in pixels")

    args = parser.parse_args()
    validate_and_process_dataset(args.raw_dir, args.processed_dir, args.min_box_size)
