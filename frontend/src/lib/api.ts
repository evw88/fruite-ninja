import {
  DatasetSummary,
  DatasetPreviewItem,
  ValidationReport,
  TrainingConfig,
  TrainingStatus,
  MetricsResponse,
  InferenceResult,
  ModelItem
} from '../types';

const API_BASE = '/api';

export async function fetchHealth(): Promise<{ status: string; service: string }> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error('Backend health check failed');
  return res.json();
}

export async function importKaggleDataset(slug: string = 'jisnusarav/fruitninja-dataset'): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/dataset/import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ dataset_slug: slug })
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Import failed');
  }
  return res.json();
}

export async function importLocalDataset(sourceFolder: string = 'final_dataset'): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/dataset/import-local`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ source_folder: sourceFolder })
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Local import failed');
  }
  return res.json();
}

export async function fetchDatasetSummary(): Promise<DatasetSummary> {
  const res = await fetch(`${API_BASE}/dataset/summary`);
  if (!res.ok) throw new Error('Failed to fetch dataset summary');
  return res.json();
}

export async function validateDataset(): Promise<ValidationReport> {
  const res = await fetch(`${API_BASE}/dataset/validate`, {
    method: 'POST'
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Validation failed');
  }
  return res.json();
}

export async function fetchDatasetPreview(
  page: number = 1,
  pageSize: number = 24,
  split: string = 'train',
  filterBomb: boolean = false
): Promise<DatasetPreviewItem[]> {
  const params = new URLSearchParams({
    page: page.toString(),
    page_size: pageSize.toString(),
    split,
    filter_bomb: filterBomb.toString()
  });
  const res = await fetch(`${API_BASE}/dataset/preview?${params}`);
  if (!res.ok) throw new Error('Failed to fetch preview items');
  return res.json();
}

export async function startTraining(config: TrainingConfig): Promise<{ success: boolean; job_id: string; message: string }> {
  const res = await fetch(`${API_BASE}/training/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config)
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Failed to start training');
  }
  return res.json();
}

export async function stopTraining(): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/training/stop`, {
    method: 'POST'
  });
  if (!res.ok) throw new Error('Failed to stop training');
  return res.json();
}

export async function fetchTrainingStatus(): Promise<TrainingStatus> {
  const res = await fetch(`${API_BASE}/training/status`);
  if (!res.ok) throw new Error('Failed to fetch training status');
  return res.json();
}

export async function fetchMetrics(): Promise<MetricsResponse> {
  const res = await fetch(`${API_BASE}/training/metrics`);
  if (!res.ok) throw new Error('Failed to fetch metrics');
  return res.json();
}

export async function exportModels(weightsPath?: string): Promise<{ success: boolean; message: string; onnx: string; tflite: string }> {
  const res = await fetch(`${API_BASE}/model/export`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ weights_path: weightsPath || 'ml/runs/detect/fruit_vision_run/weights/best.pt' })
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Model export failed');
  }
  return res.json();
}

export async function fetchModelList(): Promise<ModelItem[]> {
  const res = await fetch(`${API_BASE}/model/list`);
  if (!res.ok) throw new Error('Failed to list models');
  return res.json();
}

export async function runInferenceImage(
  imageBlob: Blob,
  fruitConf: number = 0.60,
  bombConf: number = 0.40,
  bombClearance: number = 120,
  mode: string = 'dry-run'
): Promise<InferenceResult> {
  const formData = new FormData();
  formData.append('file', imageBlob, 'frame.png');
  formData.append('fruit_conf', fruitConf.toString());
  formData.append('bomb_conf', bombConf.toString());
  formData.append('bomb_clearance', bombClearance.toString());
  formData.append('mode', mode);

  const res = await fetch(`${API_BASE}/inference/image`, {
    method: 'POST',
    body: formData
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Inference failed');
  }
  return res.json();
}
