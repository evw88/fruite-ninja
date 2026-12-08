import cv2
from ultralytics import YOLO

# Load model
model = YOLO(r'd:\devprojects\fruite ninja\models\onnx\latest.onnx')

# Select image
img_path = r'd:\devprojects\fruite ninja\final_dataset\frame_13965.png'
img = cv2.imread(img_path)

# Run inference
results = model(img)

# Draw results
for box in results[0].boxes:
    x1, y1, x2, y2 = map(int, box.xyxy[0])
    cls = int(box.cls[0])
    conf = float(box.conf[0])
    
    color = (0, 255, 0) if cls == 0 else (0, 0, 255) # Green for fruit, Red for bomb
    label = f"{'Fruit' if cls == 0 else 'Bomb'} {conf:.2f}"
    
    cv2.rectangle(img, (x1, y1), (x2, y2), color, 2)
    cv2.putText(img, label, (x1, y1 - 10), cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 2)

# Save output
output_path = r'C:\Users\argou.EVW88\.gemini\antigravity-ide\brain\64573731-a78f-48e5-a10c-29e2fae5757b\scratch\user_test_output.jpg'
cv2.imwrite(output_path, img)
print(f"Saved to {output_path}")
