export type FruitKind =
  | 'watermelon'
  | 'orange'
  | 'apple'
  | 'banana'
  | 'strawberry'
  | 'coconut'
  | 'kiwi'
  | 'pineapple';

export type ObjectClass = 'fruit' | 'bomb';

export interface BoundingBox {
  x: number; // top-left x
  y: number; // top-left y
  width: number;
  height: number;
}

export interface FruitLabAnnotation {
  id: string;
  classId: 0 | 1; // 0 = fruit, 1 = bomb
  className: ObjectClass;
  fruitKind?: FruitKind;
  x: number; // center x in canvas coordinates (0-1280)
  y: number; // center y in canvas coordinates (0-720)
  width: number; // bounding box width (pixels)
  height: number; // bounding box height (pixels)
  radius: number; // collision circle radius
  vx: number; // velocity x (px/s)
  vy: number; // velocity y (px/s)
  rotation: number; // rotation in radians
  angularVelocity: number; // rotation speed (rad/s)
  visible: boolean;
  onScreen: boolean;
  isSliced: boolean;
  // Normalized YOLO coordinates [0, 1]
  yolo: {
    classId: number;
    x_center: number;
    y_center: number;
    width: number;
    height: number;
  };
}

export interface FruitLabState {
  isPlaying: boolean;
  isGameOver: boolean;
  score: number;
  missed: number;
  maxMissed: number;
  roundTimeSeconds: number;
  fps: number;
  seed: number;
  autoplay: boolean;
  activeObjectCount: number;
  objects: FruitLabAnnotation[];
}

export interface FrameMetadata {
  timestamp: number;
  frameIndex: number;
  state: FruitLabState;
  annotations: FruitLabAnnotation[];
  canvasWidth: number;
  canvasHeight: number;
}

export interface FruitLabInterface {
  getState(): FruitLabState;
  reset(seed?: number): void;
  start(): void;
  stop(): void;
  setAutoplay(enabled: boolean): void;
  getAnnotations(): FruitLabAnnotation[];
  captureFrameMetadata(): FrameMetadata;
}

declare global {
  interface Window {
    __fruitLab: FruitLabInterface;
  }
}
