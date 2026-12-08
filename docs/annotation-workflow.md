# Bounding-Box Annotation Workflow • CVAT & Label Studio

When raw gameplay frames are provided without bounding-box annotations (as in `final_dataset/`), follow this verified annotation workflow before training.

---

## 1. Labeling Schema & Class Mapping

| Class ID | Class Name | Description | Color Code |
|---|---|---|---|
| `0` | `fruit` | All fruit varieties (watermelon, orange, apple, banana, strawberry, etc.) | Green (`#22c55e`) |
| `1` | `bomb` | Lethal round bombs with fuse | Red (`#ef4444`) |

---

## 2. Option A: Label Studio Setup

1. **Install and Launch Label Studio**:
   ```bash
   pip install label-studio
   label-studio start
   ```
2. **Create Project**:
   - Project Name: `FruitVision Dataset`
   - Import Data: Upload images from `final_dataset/` (or `ml/data/raw/`).
   - Labeling Setup: Select **Custom Template** and paste the contents of `ml/data/label_studio_config.xml`:
     ```xml
     <View>
       <Image name="image" value="$image" zoom="true"/>
       <RectangleLabels name="label" toName="image">
         <Label value="fruit" background="#22c55e" hotkey="1"/>
         <Label value="bomb" background="#ef4444" hotkey="2"/>
       </RectangleLabels>
     </View>
     ```
3. **Export Annotations**:
   - Export format: **YOLO** (or **Pascal VOC XML** / **COCO JSON**).
   - Place exported text files directly alongside the images in `ml/data/raw/`.

---

## 3. Option B: CVAT (Computer Vision Annotation Tool)

1. Open [app.cvat.ai](https://app.cvat.ai) or local CVAT instance.
2. Create a new Task:
   - Add Labels:
     - `fruit` (Color: `#22c55e`)
     - `bomb` (Color: `#ef4444`)
   - Select files from `final_dataset/`.
3. Annotate frames using Rectangle tool (`N` shortcut).
4. Export Task Dataset as **YOLO 1.1** format.
5. Place `.txt` label files in `ml/data/raw/`.

---

## 4. Automatic Processing & Validation

Once annotations are placed in `ml/data/raw/`:
```powershell
.\.venv\Scripts\python ml/scripts/validate_dataset.py ml/data/raw ml/data/processed
```
The automated validator will enforce the sequence-based splitting (80/10/10), check the 100+ bomb quality gate, and generate `ml/data/processed/dataset.yaml` ready for YOLO training.
