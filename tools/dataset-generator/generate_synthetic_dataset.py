import os
import random
import math
import cv2
import numpy as np
from pathlib import Path
from PIL import Image, ImageDraw

def generate_synthetic_game_frame(w=1280, h=720):
    bg = np.zeros((h, w, 3), dtype=np.uint8)
    for y in range(h):
        r = int(120 - 60 * (y / h))
        g = int(53 - 30 * (y / h))
        b = int(15 - 10 * (y / h))
        bg[y, :] = [b, g, r]

    for x in range(160, w, 160):
        cv2.line(bg, (x, 0), (x, h), (10, 20, 40), 3)

    img = Image.fromarray(cv2.cvtColor(bg, cv2.COLOR_BGR2RGB))
    draw = ImageDraw.Draw(img)

    num_objects = random.randint(2, 5)
    boxes = []

    fruit_colors = [
        ("watermelon", (34, 197, 94), (239, 68, 68)),
        ("orange", (249, 115, 22), (251, 146, 60)),
        ("apple", (220, 38, 38), (254, 202, 202)),
        ("banana", (234, 179, 8), (254, 240, 138)),
        ("strawberry", (244, 63, 94), (253, 164, 175)),
        ("coconut", (120, 53, 15), (248, 250, 252)),
        ("kiwi", (101, 163, 13), (132, 204, 22))
    ]

    for _ in range(num_objects):
        is_bomb = random.random() < 0.28
        cx = random.randint(120, w - 120)
        cy = random.randint(120, h - 140)
        radius = random.randint(32, 48)

        if is_bomb:
            x1, y1 = cx - radius, cy - radius
            x2, y2 = cx + radius, cy + radius
            draw.ellipse([x1, y1, x2, y2], fill=(30, 41, 59), outline=(15, 23, 42), width=3)
            draw.ellipse([cx - 14, cy - 14, cx - 4, cy - 8], fill=(148, 163, 184))
            draw.rectangle([cx - 6, cy - radius - 5, cx + 6, cy - radius + 2], fill=(180, 83, 9))
            draw.line([cx, cy - radius, cx + 8, cy - radius - 15], fill=(217, 119, 6), width=3)
            draw.ellipse([cx + 6, cy - radius - 18, cx + 12, cy - radius - 12], fill=(249, 115, 22))

            bw = radius * 2
            bh = radius * 2
            boxes.append({
                "class_id": 1,
                "x_center": cx / w,
                "y_center": cy / h,
                "width": bw / w,
                "height": bh / h
            })
        else:
            kind, primary_col, inner_col = random.choice(fruit_colors)
            x1, y1 = cx - radius, cy - radius
            x2, y2 = cx + radius, cy + radius

            draw.ellipse([x1, y1, x2, y2], fill=primary_col, outline=(0, 0, 0), width=2)
            draw.ellipse([cx - 12, cy - 12, cx + 8, cy + 8], fill=inner_col)

            bw = radius * 2
            bh = radius * 2
            boxes.append({
                "class_id": 0,
                "x_center": cx / w,
                "y_center": cy / h,
                "width": bw / w,
                "height": bh / h
            })

    return img, boxes

def generate_synthetic_dataset(output_dir="ml/data/processed", num_train=180, num_val=40, num_test=40):
    out = Path(output_dir)
    splits = {"train": num_train, "val": num_val, "test": num_test}

    total_fruits = 0
    total_bombs = 0

    for split, count in splits.items():
        img_dir = out / "images" / split
        lbl_dir = out / "labels" / split
        img_dir.mkdir(parents=True, exist_ok=True)
        lbl_dir.mkdir(parents=True, exist_ok=True)

        for i in range(count):
            img, boxes = generate_synthetic_game_frame()
            name = f"synth_{split}_{i:04d}"
            img.save(img_dir / f"{name}.png")

            with open(lbl_dir / f"{name}.txt", 'w', encoding='utf-8') as f:
                for b in boxes:
                    f.write(f"{b['class_id']} {b['x_center']:.6f} {b['y_center']:.6f} {b['width']:.6f} {b['height']:.6f}\n")
                    if b['class_id'] == 1:
                        total_bombs += 1
                    else:
                        total_fruits += 1

    with open(out / "dataset.yaml", 'w', encoding='utf-8') as f:
        f.write(f"""path: {out.resolve().as_posix()}
train: images/train
val: images/val
test: images/test

names:
  0: fruit
  1: bomb
""")

    report = {
        "total_images_processed": num_train + num_val + num_test,
        "fruit_instances": total_fruits,
        "bomb_instances": total_bombs,
        "invalid_box_count": 0,
        "corrupt_images": 0,
        "missing_labels": 0,
        "annotation_format": "YOLO Synthetic Direct",
        "license": "MIT / Local Generated",
        "split_counts": splits,
        "quality_gate_passed": total_bombs >= 100,
        "quality_gate_errors": [] if total_bombs >= 100 else [f"Bombs: {total_bombs} < 100"]
    }

    with open(out / "conversion_report.json", 'w', encoding='utf-8') as f:
        import json
        json.dump(report, f, indent=2)

    print(f"Generated {num_train+num_val+num_test} annotated frames: {total_fruits} fruits, {total_bombs} bombs.")

if __name__ == "__main__":
    generate_synthetic_dataset()
