import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  Download,
  CheckCircle2,
  FileBox,
  Layers,
  AlertTriangle,
  RefreshCw,
  Cpu
} from 'lucide-react';
import { fetchMetrics, exportModels } from '../lib/api';
import { MetricsResponse } from '../types';
import { useI18n } from '../lib/i18n';

export const MetricsPage: React.FC = () => {
  const { t } = useI18n();
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportResult, setExportResult] = useState<{ onnx: string; tflite: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const data = await fetchMetrics();
      setMetrics(data);
    } catch (e: any) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleExport = async () => {
    setIsExporting(true);
    setErrorMsg(null);
    try {
      const res = await exportModels();
      setExportResult({ onnx: res.onnx, tflite: res.tflite });
    } catch (e: any) {
      setErrorMsg(e.message || 'Export failed.');
    } finally {
      setIsExporting(false);
    }
  };

  const bestMetrics = metrics?.best_metrics || {};

  return (
    <div className="max-w-7xl mx-auto p-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-purple-400 via-pink-400 to-emerald-400 bg-clip-text text-transparent">
            {t.metricsTitle}
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            {t.metricsDesc}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-sm font-medium border border-white/10 transition-all"
          >
            <RefreshCw className="w-4 h-4" />
            {t.refresh}
          </button>
          <button
            onClick={handleExport}
            disabled={isExporting}
            className="flex items-center gap-2 px-5 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-sm shadow-lg shadow-purple-600/30 transition-all disabled:opacity-50"
          >
            {isExporting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {isExporting ? 'جاري التصدير...' : t.exportWeights}
          </button>
        </div>
      </div>

      {/* Export Notifications */}
      {exportResult && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 space-y-2">
          <div className="flex items-center gap-2 font-bold text-sm font-mono">
            <CheckCircle2 className="w-4 h-4" />
            <span>تم تصدير النماذج بنجاح للأجهزة والمتصفح:</span>
          </div>
          <div className="text-xs font-mono space-y-1 text-slate-300 pl-6">
            <div>• ONNX: <code className="text-purple-300">{exportResult.onnx}</code></div>
            <div>• TFLite: <code className="text-pink-300">{exportResult.tflite}</code></div>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm font-mono flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="glass-panel p-5 rounded-2xl">
          <span className="text-xs font-mono uppercase text-slate-400 block mb-1">{t.overallMap}</span>
          <span className="text-3xl font-extrabold text-emerald-400 font-mono">
            {bestMetrics['overall_map50'] ? `${(bestMetrics['overall_map50'] * 100).toFixed(1)}%` : '0.0%'}
          </span>
          <span className="text-[11px] text-slate-500 block mt-1">عتبة المطابقة IoU = 0.50</span>
        </div>

        <div className="glass-panel p-5 rounded-2xl">
          <span className="text-xs font-mono uppercase text-slate-400 block mb-1">دقة الفواكه (Fruit mAP50)</span>
          <span className="text-3xl font-extrabold text-purple-400 font-mono">
            {bestMetrics['fruit_map50'] ? `${(bestMetrics['fruit_map50'] * 100).toFixed(1)}%` : '0.0%'}
          </span>
          <span className="text-[11px] text-slate-500 block mt-1">الصنف 0: فواكه مدمجة</span>
        </div>

        <div className="glass-panel p-5 rounded-2xl">
          <span className="text-xs font-mono uppercase text-slate-400 block mb-1">{t.bombRecall}</span>
          <span className="text-3xl font-extrabold text-rose-400 font-mono">
            {bestMetrics['bomb_recall'] ? `${(bestMetrics['bomb_recall'] * 100).toFixed(1)}%` : '0.0%'}
          </span>
          <span className="text-[11px] text-slate-500 block mt-1">الصنف 1: عوائق القنابل</span>
        </div>

        <div className="glass-panel p-5 rounded-2xl">
          <span className="text-xs font-mono uppercase text-slate-400 block mb-1">الحقب المكتملة</span>
          <span className="text-3xl font-extrabold text-blue-400 font-mono">
            {metrics?.epochs?.length || 0}
          </span>
          <span className="text-[11px] text-slate-500 block mt-1">حلقات التدريب المحفوظة</span>
        </div>
      </div>

      {/* Model Weights Info */}
      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-purple-400 font-bold border-b border-white/10 pb-3">
          <FileBox className="w-5 h-5" />
          <span>مسارات الأوزان المدربة (Model Weights Artifacts)</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
          <div className="bg-black/30 p-4 rounded-xl border border-white/5 space-y-1">
            <span className="text-slate-400 block">أفضل أوزان (Best Model Weights):</span>
            <span className="text-emerald-300 font-bold block break-all">
              ml/runs/detect/fruit_vision_run/weights/best.pt
            </span>
          </div>
          <div className="bg-black/30 p-4 rounded-xl border border-white/5 space-y-1">
            <span className="text-slate-400 block">آخر أوزان (Last Checkpoint):</span>
            <span className="text-slate-300 block break-all">
              ml/runs/detect/fruit_vision_run/weights/last.pt
            </span>
          </div>
        </div>
      </div>

      {/* Epochs Table */}
      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-emerald-400 font-bold border-b border-white/10 pb-3">
          <TrendingUp className="w-5 h-5" />
          <span>سجل الخسارة والمقاييس لكل حقبة (Epochs Telemetry)</span>
        </div>

        {metrics?.epochs && metrics.epochs.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-xs font-mono text-left">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="py-2 px-3">الحقبة (Epoch)</th>
                  <th className="py-2 px-3">خسارة التدريب (Train Loss)</th>
                  <th className="py-2 px-3">خسارة التحقق (Val Loss)</th>
                  <th className="py-2 px-3">استدعاء القنابل (Bomb Recall)</th>
                  <th className="py-2 px-3">متوسط الدقة (mAP50)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {metrics.epochs.slice(-10).map((ep) => (
                  <tr key={ep.epoch} className="hover:bg-white/5">
                    <td className="py-2 px-3 text-purple-300 font-bold">{ep.epoch}</td>
                    <td className="py-2 px-3 text-slate-300">{ep.train_loss.toFixed(4)}</td>
                    <td className="py-2 px-3 text-slate-300">{ep.val_loss.toFixed(4)}</td>
                    <td className="py-2 px-3 text-rose-400 font-bold">{(ep.bomb_recall * 100).toFixed(1)}%</td>
                    <td className="py-2 px-3 text-emerald-400 font-bold">{(ep.overall_map50 * 100).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 text-slate-500 text-xs font-mono">
            لا توجد بيانات منحنيات بعد. تبدأ المقاييس في الظهور بعد اكتمال الحقبة الأولى من التدريب.
          </div>
        )}
      </div>
    </div>
  );
};
