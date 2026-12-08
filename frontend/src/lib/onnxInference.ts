import * as ort from 'onnxruntime-web';
import { DetectedEntity, ProposedSwipeRoute } from '../types';

export class BrowserYoloDetector {
  private session: ort.InferenceSession | null = null;
  private isLoaded: boolean = false;
  private modelUrl: string;

  constructor(modelUrl: string = '/static/models/onnx/fruit_vision_yolo.onnx') {
    this.modelUrl = modelUrl;
  }

  public async load(): Promise<boolean> {
    try {
      ort.env.wasm.numThreads = 2;
      this.session = await ort.InferenceSession.create(this.modelUrl, {
        executionProviders: ['wasm']
      });
      this.isLoaded = true;
      console.log('✅ ONNX model loaded successfully in browser');
      return true;
    } catch (e) {
      console.warn('⚠️ ONNX model load in browser deferred:', e);
      this.isLoaded = false;
      return false;
    }
  }

  public async detectCanvas(
    canvas: HTMLCanvasElement,
    fruitConf: number = 0.60,
    bombConf: number = 0.40,
    bombClearance: number = 120
  ): Promise<{
    detections: DetectedEntity[];
    fruitsCount: number;
    bombsCount: number;
    proposedRoute?: ProposedSwipeRoute;
    inferenceTimeMs: number;
  }> {
    if (!this.session || !this.isLoaded) {
      throw new Error('ONNX model session not loaded');
    }

    const t0 = performance.now();
    const imgsz = 640;

    // 1. Create resized 640x640 offscreen canvas
    const offscreen = document.createElement('canvas');
    offscreen.width = imgsz;
    offscreen.height = imgsz;
    const ctx = offscreen.getContext('2d')!;
    ctx.drawImage(canvas, 0, 0, imgsz, imgsz);

    const imgData = ctx.getImageData(0, 0, imgsz, imgsz);
    const { data } = imgData;

    // 2. Transpose RGBA [H, W, 4] to Float32 CHW [1, 3, H, W]
    const float32Data = new Float32Array(3 * imgsz * imgsz);
    const planeSize = imgsz * imgsz;

    for (let i = 0; i < planeSize; i++) {
      float32Data[i] = data[i * 4] / 255.0; // R
      float32Data[planeSize + i] = data[i * 4 + 1] / 255.0; // G
      float32Data[2 * planeSize + i] = data[i * 4 + 2] / 255.0; // B
    }

    const inputTensor = new ort.Tensor('float32', float32Data, [1, 3, imgsz, imgsz]);

    // 3. Run ONNX Session
    const feeds: Record<string, ort.Tensor> = {};
    const inputName = this.session.inputNames[0] || 'images';
    feeds[inputName] = inputTensor;

    const results = await this.session.run(feeds);
    const outputName = this.session.outputNames[0];
    const outputTensor = results[outputName];
    const outData = outputTensor.data as Float32Array;

    // Output shape: [1, 6, 8400] (4 box coords + 2 classes)
    const numDetections = 8400;
    const scaleX = canvas.width / imgsz;
    const scaleY = canvas.height / imgsz;

    const rawBoxes: Array<{
      clsId: 0 | 1;
      conf: number;
      cx: number;
      cy: number;
      w: number;
      h: number;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
    }> = [];

    for (let i = 0; i < numDetections; i++) {
      const cx = outData[i] * scaleX;
      const cy = outData[numDetections + i] * scaleY;
      const w = outData[2 * numDetections + i] * scaleX;
      const h = outData[3 * numDetections + i] * scaleY;

      const fruitScore = outData[4 * numDetections + i];
      const bombScore = outData[5 * numDetections + i];

      let clsId: 0 | 1 = 0;
      let conf = fruitScore;

      if (bombScore > fruitScore) {
        clsId = 1;
        conf = bombScore;
      }

      const threshold = clsId === 1 ? bombConf : fruitConf;
      if (conf >= threshold) {
        rawBoxes.push({
          clsId,
          conf,
          cx,
          cy,
          w,
          h,
          x1: cx - w / 2,
          y1: cy - h / 2,
          x2: cx + w / 2,
          y2: cy + h / 2
        });
      }
    }

    // Apply NMS
    const nmsBoxes = this.applyNMS(rawBoxes, 0.45);

    const detections: DetectedEntity[] = nmsBoxes.map((b, idx) => ({
      id: idx + 1,
      class_id: b.clsId,
      class_name: b.clsId === 1 ? 'bomb' : 'fruit',
      confidence: Math.round(b.conf * 100) / 100,
      bbox: [Math.round(b.x1), Math.round(b.y1), Math.round(b.x2), Math.round(b.y2)],
      center: [Math.round(b.cx), Math.round(b.cy)],
      radius: Math.round(Math.max(b.w, b.h) / 2)
    }));

    const fruitEntities = detections.filter(d => d.class_id === 0);
    const bombEntities = detections.filter(d => d.class_id === 1);

    const inferenceTimeMs = Math.round((performance.now() - t0) * 10) / 10;

    return {
      detections,
      fruitsCount: fruitEntities.length,
      bombsCount: bombEntities.length,
      inferenceTimeMs
    };
  }

  private applyNMS(
    boxes: Array<{ clsId: 0 | 1; conf: number; x1: number; y1: number; x2: number; y2: number; [key: string]: any }>,
    iouThreshold: number
  ) {
    boxes.sort((a, b) => b.conf - a.conf);
    const selected: typeof boxes = [];

    for (const box of boxes) {
      let keep = true;
      for (const sel of selected) {
        if (box.clsId === sel.clsId && this.calculateIoU(box, sel) > iouThreshold) {
          keep = false;
          break;
        }
      }
      if (keep) {
        selected.push(box);
      }
    }

    return selected;
  }

  private calculateIoU(
    a: { x1: number; y1: number; x2: number; y2: number },
    b: { x1: number; y1: number; x2: number; y2: number }
  ): number {
    const xA = Math.max(a.x1, b.x1);
    const yA = Math.max(a.y1, b.y1);
    const xB = Math.min(a.x2, b.x2);
    const yB = Math.min(a.y2, b.y2);

    const interArea = Math.max(0, xB - xA) * Math.max(0, yB - yA);
    const boxAArea = (a.x2 - a.x1) * (a.y2 - a.y1);
    const boxBArea = (b.x2 - b.x1) * (b.y2 - b.y1);

    return interArea / (boxAArea + boxBArea - interArea + 1e-6);
  }
}
