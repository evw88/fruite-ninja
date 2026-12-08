import React, { useState, useEffect } from 'react';
import {
  Eye,
  Filter,
  Layers,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  RefreshCw
} from 'lucide-react';
import { fetchDatasetPreview } from '../lib/api';
import { DatasetPreviewItem } from '../types';
import { BoundingBoxOverlay } from '../components/BoundingBoxOverlay';
import { useI18n } from '../lib/i18n';

export const DatasetPreviewPage: React.FC = () => {
  const { t } = useI18n();
  const [items, setItems] = useState<DatasetPreviewItem[]>([]);
  const [page, setPage] = useState<number>(1);
  const [split, setSplit] = useState<string>('train');
  const [filterBomb, setFilterBomb] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const pageSize = 18;

  const loadPreview = async () => {
    setLoading(true);
    try {
      const data = await fetchDatasetPreview(page, pageSize, split, filterBomb);
      setItems(data);
    } catch (e) {
      console.error('Failed to load dataset preview:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPreview();
  }, [page, split, filterBomb]);

  return (
    <div className="max-w-7xl mx-auto p-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-purple-400 via-pink-400 to-emerald-400 bg-clip-text text-transparent">
            {t.previewTitle}
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            {t.previewDesc}
          </p>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 bg-black/40 border border-white/10 px-4 py-2 rounded-xl text-xs font-mono">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-emerald-500" />
            <span className="text-slate-200">الصنف 0: {t.fruit}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-rose-500" />
            <span className="text-slate-200">الصنف 1: {t.bomb}</span>
          </div>
        </div>
      </div>

      {/* Control Bar: Splits, Bomb Filter, Refresh */}
      <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        {/* Split Switcher */}
        <div className="flex items-center bg-black/40 border border-white/10 rounded-xl p-1 text-xs font-mono">
          {(['train', 'val', 'test'] as const).map(s => (
            <button
              key={s}
              onClick={() => { setSplit(s); setPage(1); }}
              className={`px-4 py-1.5 rounded-lg font-bold transition-all ${
                split === s
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {s === 'train' ? t.splitTrain : s === 'val' ? t.splitVal : t.splitTest}
            </button>
          ))}
        </div>

        {/* Bomb Filter Toggle */}
        <label className="flex items-center gap-2 text-xs font-mono text-slate-300 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={filterBomb}
            onChange={e => { setFilterBomb(e.target.checked); setPage(1); }}
            className="w-4 h-4 rounded bg-black/40 border-white/20 text-purple-600 focus:ring-purple-500"
          />
          <Filter className="w-3.5 h-3.5 text-rose-400" />
          <span>{t.filterOnlyBombs}</span>
        </label>

        {/* Pagination */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1 || loading}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 disabled:opacity-40"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono text-slate-400 px-2">
            {t.page} <span className="text-white font-bold">{page}</span>
          </span>
          <button
            onClick={() => setPage(p => p + 1)}
            disabled={items.length < pageSize || loading}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={loadPreview}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Grid of Preview Images */}
      {loading ? (
        <div className="text-center py-20 text-slate-400 font-mono text-sm flex items-center justify-center gap-2">
          <RefreshCw className="w-5 h-5 animate-spin text-purple-400" />
          <span>{t.loading}</span>
        </div>
      ) : items.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-6">
          {items.map(item => (
            <div
              key={item.image_id}
              className="glass-panel rounded-2xl p-3 space-y-2 border border-white/5 hover:border-purple-500/30 transition-all group"
            >
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 px-1">
                <span className="truncate max-w-[180px]">{item.image_id}</span>
                <span className="text-purple-300 font-bold">{item.boxes.length} كائنات</span>
              </div>
              
              <div className="relative rounded-xl overflow-hidden bg-black/60 aspect-video">
                <img
                  src={item.image_url}
                  alt={item.image_id}
                  className="w-full h-full object-contain"
                />
                <BoundingBoxOverlay boxes={item.boxes} />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 glass-panel rounded-2xl p-8 space-y-3">
          <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto" />
          <p className="text-slate-300 font-bold text-sm">لا توجد إطارات مطابقة لهذا القسم</p>
          <p className="text-slate-500 text-xs font-mono">
            يرجى التأكد من تشغيل فحص البيانات وتحويلها إلى مجلد processed.
          </p>
        </div>
      )}
    </div>
  );
};
