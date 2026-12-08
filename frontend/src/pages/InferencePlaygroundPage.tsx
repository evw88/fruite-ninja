import React, { useState, useRef } from 'react';
import {
  Flame,
  Upload,
  Sliders,
  Shield,
  Clock,
  Sparkles,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Image as ImageIcon
} from 'lucide-react';
import { runInferenceImage } from '../lib/api';
import { InferenceResult } from '../types';
import { useI18n } from '../lib/i18n';

export const InferencePlaygroundPage: React.FC = () => {
  const { t } = useI18n();
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [fruitConf, setFruitConf] = useState<number>(0.40);
  const [bombConf, setBombConf] = useState<number>(0.30);
  const [bombClearance, setBombClearance] = useState<number>(120);
  const [controlMode, setControlMode] = useState<string>('dry-run');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [result, setResult] = useState<InferenceResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      setSelectedImage(URL.createObjectURL(file));
      setResult(null);
      setErrorMsg(null);
    }
  };

  const handleInference = async () => {
    if (!imageFile) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await runInferenceImage(imageFile, fruitConf, bombConf, bombClearance, controlMode);
      setResult(res);
    } catch (e: any) {
      setErrorMsg(e.message || 'فشلت معالجة الاستدلال.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-8 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-purple-400 via-pink-400 to-emerald-400 bg-clip-text text-transparent">
          {t.playgroundTitle}
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          {t.playgroundDesc}
        </p>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm font-mono flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Grid: Image View & Config Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Cols: Image & Path Overlay Canvas */}
        <div className="glass-panel rounded-2xl p-6 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2 text-purple-400 font-bold">
              <ImageIcon className="w-5 h-5" />
              <span>إطار اللعبة المباشر ومسار السيف</span>
            </div>
            {result && (
              <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                <Clock className="w-3.5 h-3.5 text-blue-400" />
                <span>{result.inference_time_ms.toFixed(1)}ms</span>
              </div>
            )}
          </div>

          {selectedImage ? (
            <div className="relative rounded-xl overflow-hidden bg-black/60 aspect-video flex items-center justify-center border border-white/10">
              <img
                src={selectedImage}
                alt="Selected Frame"
                className="w-full h-full object-contain"
              />

              {/* Detections Overlay */}
              {result && result.detections && (
                <div className="absolute inset-0 pointer-events-none">
                  {result.detections.map((d, i) => {
                    const isBomb = d.class_id === 1;
                    const left = (d.bbox[0] / 1280) * 100;
                    const top = (d.bbox[1] / 720) * 100;
                    const w = ((d.bbox[2] - d.bbox[0]) / 1280) * 100;
                    const h = ((d.bbox[3] - d.bbox[1]) / 720) * 100;
                    const color = isBomb ? '#ef4444' : '#22c55e';

                    return (
                      <React.Fragment key={i}>
                        {/* Bounding Box */}
                        <div
                          style={{
                            position: 'absolute',
                            left: `${left}%`,
                            top: `${top}%`,
                            width: `${w}%`,
                            height: `${h}%`,
                            border: `2px solid ${color}`,
                            boxSizing: 'border-box'
                          }}
                        >
                          <span
                            style={{
                              backgroundColor: color,
                              color: '#000',
                              fontSize: '10px',
                              fontWeight: 'bold',
                              padding: '1px 4px',
                              position: 'absolute',
                              top: '-18px',
                              left: 0
                            }}
                          >
                            {isBomb ? 'BOMB' : 'FRUIT'} {(d.confidence * 100).toFixed(0)}%
                          </span>
                        </div>

                        {/* Bomb Clearance Circle */}
                        {isBomb && (
                          <div
                            style={{
                              position: 'absolute',
                              left: `${(d.center[0] / 1280) * 100}%`,
                              top: `${(d.center[1] / 720) * 100}%`,
                              width: `${(bombClearance / 1280) * 200}%`,
                              height: `${(bombClearance / 720) * 200}%`,
                              transform: 'translate(-50%, -50%)',
                              borderRadius: '50%',
                              border: '1px dashed rgba(239, 68, 68, 0.4)',
                              backgroundColor: 'rgba(239, 68, 68, 0.08)',
                              pointerEvents: 'none'
                            }}
                          />
                        )}
                      </React.Fragment>
                    );
                  })}

                  {/* Planned Route Line */}
                  {result.proposed_route && result.proposed_route.waypoints && (
                    <svg className="absolute inset-0 w-full h-full">
                      <polyline
                        points={result.proposed_route.waypoints
                          .map(p => `${(p.x / 1280) * 100}%,${(p.y / 720) * 100}%`)
                          .join(' ')}
                        fill="none"
                        stroke="#a855f7"
                        strokeWidth="4"
                        strokeDasharray="6 4"
                        strokeLinecap="round"
                      />
                    </svg>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="rounded-xl border-2 border-dashed border-white/10 hover:border-purple-500/40 bg-black/30 aspect-video flex flex-col items-center justify-center cursor-pointer transition-all space-y-3 group"
            >
              <div className="p-4 rounded-2xl bg-white/5 group-hover:bg-purple-500/20 transition-all">
                <Upload className="w-8 h-8 text-purple-400" />
              </div>
              <span className="text-sm font-bold text-slate-300 font-mono">
                {t.uploadImage}
              </span>
              <span className="text-xs text-slate-500">
                يدعم صيغ PNG و JPG بدقة 1280×720
              </span>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />

          {/* Quick Stats Bar */}
          {result && (
            <div className="grid grid-cols-3 gap-3 text-center text-xs font-mono">
              <div className="bg-black/30 p-2.5 rounded-xl border border-white/5">
                <span className="text-slate-400 block">{t.detectedFruits}</span>
                <span className="text-lg font-bold text-emerald-400">{result.fruits_count}</span>
              </div>
              <div className="bg-black/30 p-2.5 rounded-xl border border-white/5">
                <span className="text-slate-400 block">{t.detectedBombs}</span>
                <span className="text-lg font-bold text-rose-400">{result.bombs_count}</span>
              </div>
              <div className="bg-black/30 p-2.5 rounded-xl border border-white/5">
                <span className="text-slate-400 block">حالة مسار السيف</span>
                <span className={`text-xs font-bold block mt-1 ${result.proposed_route?.is_safe ? 'text-purple-300' : 'text-amber-400'}`}>
                  {result.proposed_route?.is_safe ? t.safePathPlanned : t.noPathHazard}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Right Col: Parameter Controls */}
        <div className="glass-panel rounded-2xl p-6 space-y-6 flex flex-col justify-between">
          <div className="space-y-5">
            <div className="flex items-center gap-2 text-purple-400 font-bold border-b border-white/10 pb-3">
              <Sliders className="w-5 h-5" />
              <span>{t.detectionSettings}</span>
            </div>

            {/* Fruit Confidence */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-slate-400">{t.fruitConfLabel}</span>
                <span className="text-emerald-400 font-bold">{(fruitConf * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0.10"
                max="0.95"
                step="0.05"
                value={fruitConf}
                onChange={e => setFruitConf(parseFloat(e.target.value))}
                className="w-full accent-emerald-500"
              />
            </div>

            {/* Bomb Confidence */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-slate-400">{t.bombConfLabel}</span>
                <span className="text-rose-400 font-bold">{(bombConf * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0.10"
                max="0.95"
                step="0.05"
                value={bombConf}
                onChange={e => setBombConf(parseFloat(e.target.value))}
                className="w-full accent-rose-500"
              />
            </div>

            {/* Bomb Clearance Radius */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-slate-400">{t.clearanceLabel}</span>
                <span className="text-purple-400 font-bold">{bombClearance}px</span>
              </div>
              <input
                type="range"
                min="60"
                max="240"
                step="10"
                value={bombClearance}
                onChange={e => setBombClearance(parseInt(e.target.value))}
                className="w-full accent-purple-500"
              />
            </div>

            {/* Control Mode */}
            <div>
              <label className="block text-xs font-mono uppercase text-slate-400 mb-1">
                {t.controlModeLabel}
              </label>
              <select
                value={controlMode}
                onChange={e => setControlMode(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-slate-200 font-mono text-sm focus:outline-none focus:border-purple-500"
              >
                <option value="dry-run">{t.dryRunMode}</option>
                <option value="autonomous">{t.autonomousMode}</option>
              </select>
            </div>
          </div>

          <button
            onClick={handleInference}
            disabled={!imageFile || isLoading}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-sm shadow-lg shadow-purple-600/30 transition-all disabled:opacity-40"
          >
            {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Flame className="w-4 h-4 fill-white" />}
            <span>{isLoading ? 'جاري التحليل...' : t.runInferenceBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
