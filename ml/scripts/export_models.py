import argparse
import os
import shutil
from pathlib import Path
from ultralytics import YOLO

def export_all_models(
    weights_path: str = "ml/runs/detect/fruit_vision_run/weights/best.pt",
    onnx_out_dir: str = "models/onnx",
    tflite_out_dir: str = "models/tflite",
    imgsz: int = 640
):
    print(f"📦 Exporting model {weights_path} to ONNX and TFLite...")
    Path(onnx_out_dir).mkdir(parents=True, exist_ok=True)
    Path(tflite_out_dir).mkdir(parents=True, exist_ok=True)

    model = YOLO(weights_path)

    # 1. Export to ONNX
    print("🔹 Exporting to ONNX format (for browser inference)...")
    onnx_file = model.export(format="onnx", imgsz=imgsz, dynamic=False, opset=12)
    if onnx_file and Path(onnx_file).exists():
        dest_onnx = Path(onnx_out_dir) / "fruit_vision_yolo.onnx"
        shutil.copy2(onnx_file, dest_onnx)
        print(f"✅ ONNX model saved to: {dest_onnx}")

    # 2. Export to TFLite (float32 / int8)
    print("🔹 Exporting to TensorFlow Lite format (for Android/Edge)...")
    try:
        tflite_file = model.export(format="tflite", imgsz=imgsz, int8=False)
        if tflite_file and Path(tflite_file).exists():
            dest_tflite = Path(tflite_out_dir) / "fruit_vision_yolo.tflite"
            shutil.copy2(tflite_file, dest_tflite)
            print(f"✅ TFLite model saved to: {dest_tflite}")
    except Exception as e:
        print(f"⚠️ Note on TFLite export: {e}")

    print("🎉 Export process complete!")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Export YOLO model to ONNX and TFLite")
    parser.add_argument("--weights", type=str, default="ml/runs/detect/fruit_vision_run/weights/best.pt")
    parser.add_argument("--onnx-dir", type=str, default="models/onnx")
    parser.add_argument("--tflite-dir", type=str, default="models/tflite")
    parser.add_argument("--imgsz", type=int, default=640)

    args = parser.parse_args()
    export_all_models(
        weights_path=args.weights,
        onnx_out_dir=args.onnx_dir,
        tflite_out_dir=args.tflite_dir,
        imgsz=args.imgsz
    )
