from ultralytics import YOLO
model = YOLO('models/onnx/fruit_vision_yolo.onnx')
results = model('final_dataset/frame_13965.png')
print(results[0].boxes)
