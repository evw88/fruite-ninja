import React, { useState, useEffect } from 'react';
import {
  Play,
  Square,
  Activity,
  Cpu,
  AlertCircle,
  Clock,
  Layers,
  Percent,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';
import { fetchDatasetSummary, fetchTrainingStatus, startTraining, stopTraining } from '../lib/api';
import { DatasetSummary, TrainingConfig, TrainingStatus } from '../types';
import { LogStreamViewer } from '../components/LogStreamViewer';
import { StatusBadge } from '../components/StatusBadge';
import { useI18n } from '../lib/i18n';

export const TrainingControlPage: React.FC = () => {
  const { t } = useI18n();
  const [summary, setSummary] = useState<DatasetSummary | null>(null);
  const [status, setStatus] = useState<TrainingStatus | null>(null);
  const [config, setConfig] = useState<TrainingConfig>({
    model_name: 'yolov8n.pt',
    epochs: 50,
    batch_size: 8,
    image_size: 640,
    patience: 20,
    device: 'auto',
    workers: 4,
    data_yaml: 'ml/data/processed/dataset.yaml',
    seed: 42
  });
  const [isStarting, setIsStarting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const [sum, stat] = await Promise.all([
        fetchDatasetSummary(),
        fetchTrainingStatus()
      ]);
      setSummary(sum);
      setStatus(stat);
    } catch (e: any) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleStart = async () => {
    setIsStarting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await startTraining(config);
      setSuccessMsg(res.message);
      await loadData();
    } catch (e: any) {
      setErrorMsg(e.message || 'Failed to start training.');
    } finally {
      setIsStarting(false);
    }
  };

  const handleStop = async () => {
    try {
      await stopTraining();
      await loadData();
    } catch (e: any) {
      setErrorMsg(e.message || 'Failed to stop training.');
    }
  };

  const isDatasetReady = summary?.is_validated && summary?.validation_status === 'passed';
  const isTrainingActive = status?.status === 'running';

  return (
    <div className="max-w-7xl mx-auto p-8 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-purple-400 via-pink-400 to-emerald-400 bg-clip-text text-transparent">
          {t.trainingTitle}
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          {t.trainingDesc}
        </p>
      </div>

      {/* Notifications */}
      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <div className="text-sm font-mono">{errorMsg}</div>
        </div>
      )}
      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <div className="text-sm font-mono">{successMsg}</div>
        </div>
      )}

      {/* Main Grid: Config vs Active Run */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Card: Hyperparameters */}
        <div className="glass-panel rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2 text-purple-400 font-bold border-b border-white/10 pb-3">
            <Cpu className="w-5 h-5" />
            <span>{t.hyperparams}</span>
          </div>

          <div className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-mono uppercase text-slate-400 mb-1">
                {t.architecture}
              </label>
              <select
                value={config.model_name}
                onChange={e => setConfig({ ...config, model_name: e.target.value })}
                disabled={isTrainingActive}
                className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-slate-200 font-mono text-sm focus:outline-none focus:border-purple-500 disabled:opacity-50"
              >
                <option value="yolov8n.pt">YOLOv8 Nano (yolov8n.pt - مستحسن)</option>
                <option value="yolov8s.pt">YOLOv8 Small (yolov8s.pt)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1">
                  {t.epochs}
                </label>
                <input
                  type="number"
                  value={config.epochs}
                  onChange={e => setConfig({ ...config, epochs: parseInt(e.target.value) || 1 })}
                  disabled={isTrainingActive}
                  min={1}
                  max={300}
                  className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-slate-200 font-mono text-sm focus:outline-none focus:border-purple-500 disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1">
                  {t.batchSize}
                </label>
                <input
                  type="number"
                  value={config.batch_size}
                  onChange={e => setConfig({ ...config, batch_size: parseInt(e.target.value) || 1 })}
                  disabled={isTrainingActive}
                  min={1}
                  max={64}
                  className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-slate-200 font-mono text-sm focus:outline-none focus:border-purple-500 disabled:opacity-50"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1">
                  {t.imgSize}
                </label>
                <input
                  type="number"
                  value={config.image_size}
                  onChange={e => setConfig({ ...config, image_size: parseInt(e.target.value) || 320 })}
                  disabled={isTrainingActive}
                  step={32}
                  className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-slate-200 font-mono text-sm focus:outline-none focus:border-purple-500 disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase text-slate-400 mb-1">
                  {t.patience}
                </label>
                <input
                  type="number"
                  value={config.patience}
                  onChange={e => setConfig({ ...config, patience: parseInt(e.target.value) || 5 })}
                  disabled={isTrainingActive}
                  className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-slate-200 font-mono text-sm focus:outline-none focus:border-purple-500 disabled:opacity-50"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono uppercase text-slate-400 mb-1">
                {t.device}
              </label>
              <select
                value={config.device}
                onChange={e => setConfig({ ...config, device: e.target.value })}
                disabled={isTrainingActive}
                className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-slate-200 font-mono text-sm focus:outline-none focus:border-purple-500 disabled:opacity-50"
              >
                <option value="auto">تلقائي (NVIDIA RTX 3060 CUDA)</option>
                <option value="0">كرت الشاشة الأساسي (CUDA GPU 0)</option>
                <option value="cpu">معالج النظام (CPU Only)</option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-white/10">
            {!isTrainingActive ? (
              <button
                onClick={handleStart}
                disabled={!isDatasetReady || isStarting}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-sm shadow-lg shadow-purple-600/30 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {isStarting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-white" />}
                <span>{isStarting ? t.loading : t.startTraining}</span>
              </button>
            ) : (
              <button
                onClick={handleStop}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold text-sm shadow-lg shadow-rose-600/30 transition-all"
              >
                <Square className="w-4 h-4 fill-white" />
                <span>{t.stopTraining}</span>
              </button>
            )}

            {!isDatasetReady && (
              <p className="text-[11px] text-amber-400/90 mt-2 text-center font-mono">
                {t.trainingDisabledNotice}
              </p>
            )}
          </div>
        </div>

        {/* Right 2 Cols: Live Telemetry */}
        <div className="glass-panel rounded-2xl p-6 lg:col-span-2 space-y-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2 text-emerald-400 font-bold">
                <Activity className="w-5 h-5" />
                <span>{t.telemetryTitle}</span>
              </div>
              <StatusBadge
                status={status?.status === 'running' ? t.running : t.idle}
                variant={status?.status === 'running' ? 'success' : 'neutral'}
              />
            </div>

            {/* Run Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
              <div className="bg-black/30 p-3.5 rounded-xl border border-white/5">
                <div className="flex items-center justify-between text-slate-400 text-xs font-mono uppercase mb-1">
                  <span>{t.epochs}</span>
                  <Layers className="w-3.5 h-3.5 text-purple-400" />
                </div>
                <span className="text-xl font-extrabold text-white font-mono">
                  {status?.current_epoch || 0} / {status?.total_epochs || config.epochs}
                </span>
                {status && (
                  <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden mt-2">
                    <div
                      className="bg-purple-500 h-full transition-all duration-300"
                      style={{
                        width: `${Math.round(
                          ((status.current_epoch || 0) / (status.total_epochs || 1)) * 100
                        )}%`
                      }}
                    />
                  </div>
                )}
              </div>

              <div className="bg-black/30 p-3.5 rounded-xl border border-white/5">
                <div className="flex items-center justify-between text-slate-400 text-xs font-mono uppercase mb-1">
                  <span>{t.elapsed}</span>
                  <Clock className="w-3.5 h-3.5 text-blue-400" />
                </div>
                <span className="text-xl font-extrabold text-blue-300 font-mono">
                  {status?.elapsed_seconds ? `${status.elapsed_seconds.toFixed(1)}s` : '0.0s'}
                </span>
              </div>

              <div className="bg-black/30 p-3.5 rounded-xl border border-white/5">
                <div className="flex items-center justify-between text-slate-400 text-xs font-mono uppercase mb-1">
                  <span>{t.overallMap}</span>
                  <Percent className="w-3.5 h-3.5 text-emerald-400" />
                </div>
                <span className="text-xl font-extrabold text-emerald-400 font-mono">
                  {status?.best_map50 ? `${(status.best_map50 * 100).toFixed(1)}%` : '0.0%'}
                </span>
              </div>

              <div className="bg-black/30 p-3.5 rounded-xl border border-white/5">
                <div className="flex items-center justify-between text-slate-400 text-xs font-mono uppercase mb-1">
                  <span>{t.bombRecall}</span>
                  <Percent className="w-3.5 h-3.5 text-rose-400" />
                </div>
                <span className="text-xl font-extrabold text-rose-400 font-mono">
                  {status?.best_bomb_recall ? `${(status.best_bomb_recall * 100).toFixed(1)}%` : '0.0%'}
                </span>
              </div>
            </div>
          </div>

          {/* Training In Progress Alert */}
          {status?.status === 'running' && (
            <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/30 text-purple-300 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="w-3 h-3 rounded-full bg-purple-400 animate-ping" />
                <span className="font-bold text-sm font-mono">{t.trainingInProgress}</span>
              </div>
              <span className="text-xs font-mono text-slate-400">
                Job ID: {status.job_id}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom: SSE Streaming Log Terminal */}
      <LogStreamViewer isStreaming={status?.status === 'running'} />
    </div>
  );
};
