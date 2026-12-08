export interface DatasetSummary {
  is_imported: boolean;
  is_validated: boolean;
  raw_dir: string;
  processed_dir: string;
  total_images: number;
  total_labels: number;
  total_fruits: number;
  total_bombs: number;
  annotation_format: string;
  license: string;
  split_counts: Record<string, number>;
  validation_status: 'pending' | 'passed' | 'failed';
  errors_count: number;
  warning_messages: string[];
}

export interface BoundingBox {
  class_id: number;
  class_name: 'fruit' | 'bomb';
  x_center: number;
  y_center: number;
  width: number;
  height: number;
  confidence?: number;
}

export interface DatasetPreviewItem {
  image_id: string;
  image_url: string;
  split: string;
  width: number;
  height: number;
  boxes: BoundingBox[];
  has_bomb: boolean;
  is_valid: boolean;
  error_reason?: string;
}

export interface ValidationReport {
  passed: boolean;
  total_images: number;
  total_labels: number;
  fruit_instances: number;
  bomb_instances: number;
  invalid_box_count: number;
  corrupt_image_count: number;
  missing_label_count: number;
  split_sequence_count: number;
  license: string;
  quality_gate_errors: string[];
  report_file: string;
}

export interface TrainingConfig {
  model_name: string;
  epochs: number;
  batch_size: number;
  image_size: number;
  patience: number;
  device: string;
  workers: number;
  data_yaml: string;
  seed: number;
}

export interface TrainingStatus {
  status: 'idle' | 'running' | 'completed' | 'failed' | 'stopped';
  job_id?: string;
  current_epoch: number;
  total_epochs: number;
  progress_pct: number;
  start_time?: number;
  elapsed_seconds: number;
  best_map50: number;
  best_bomb_recall: number;
  is_safe: boolean;
  weights_path?: string;
  onnx_path?: string;
  tflite_path?: string;
  error_message?: string;
}

export interface EpochMetric {
  epoch: number;
  train_loss: number;
  val_loss: number;
  fruit_precision: number;
  fruit_recall: number;
  fruit_map50: number;
  bomb_precision: number;
  bomb_recall: number;
  bomb_map50: number;
  overall_map50: number;
  overall_map50_95: number;
}

export interface MetricsResponse {
  job_id: string;
  is_completed: boolean;
  is_safe: boolean;
  safety_summary: string;
  epochs: EpochMetric[];
  best_metrics: Record<string, number>;
  confusion_matrix_url?: string;
  pr_curve_url?: string;
  results_png_url?: string;
}

export interface DetectedEntity {
  id: number;
  class_id: 0 | 1;
  class_name: 'fruit' | 'bomb';
  confidence: number;
  bbox: [number, number, number, number]; // [x1, y1, x2, y2]
  center: [number, number]; // [cx, cy]
  radius: number;
  predicted_center_150ms?: [number, number];
}

export interface SwipeWayPoint {
  x: number;
  y: number;
  target_fruit_id?: number;
}

export interface ProposedSwipeRoute {
  is_safe: boolean;
  rejection_reason?: string;
  target_fruit_ids: number[];
  waypoints: SwipeWayPoint[];
  bomb_clearance_px: number;
}

export interface InferenceResult {
  width: number;
  height: number;
  inference_time_ms: number;
  detections: DetectedEntity[];
  fruits_count: number;
  bombs_count: number;
  proposed_route?: ProposedSwipeRoute;
  mode: 'disabled' | 'dry-run' | 'enabled';
}

export interface ModelItem {
  name: string;
  type: string;
  path: string;
  url?: string;
  size_mb: number;
  modified: number;
}

declare global {
  interface Window {
    __fruitLab?: {
      getState(): any;
      reset(seed?: number): void;
      start(): void;
      stop(): void;
      setAutoplay(enabled: boolean): void;
      getAnnotations(): any[];
    };
  }
}
