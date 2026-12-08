import React, { useState, useEffect, useRef } from 'react';
import {
  Gamepad2,
  Maximize2,
  Octagon,
  Activity,
  ShieldAlert,
  Zap,
  RefreshCw,
  Eye
} from 'lucide-react';
import { useI18n } from '../lib/i18n';

export const SimulatorOverlayPage: React.FC = () => {
  const { t } = useI18n();
  const [fps, setFps] = useState<number>(60);
  const [latency, setLatency] = useState<number>(12.4);
  const [objectsCount, setObjectsCount] = useState<number>(3);
  const [isEmergencyStopped, setIsEmergencyStopped] = useState<boolean>(false);
  const [controlMode, setControlMode] = useState<'dry-run' | 'autonomous'>('dry-run');

  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Monitor simulated HUD metrics
  useEffect(() => {
    const iv = setInterval(() => {
      if (!isEmergencyStopped) {
        setFps(Math.round(58 + Math.random() * 4));
        setLatency(parseFloat((10 + Math.random() * 5).toFixed(1)));
        setObjectsCount(Math.floor(2 + Math.random() * 4));
      }
    }, 1000);
    return () => clearInterval(iv);
  }, [isEmergencyStopped]);

  const handleEmergencyStop = () => {
    setIsEmergencyStopped(prev => !prev);
    // Send message to simulator iframe if needed
    if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: isEmergencyStopped ? 'RESUME_GAME' : 'STOP_GAME' },
        '*'
      );
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-purple-400 via-pink-400 to-emerald-400 bg-clip-text text-transparent">
            {t.simulatorTitle}
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            {t.simulatorDesc}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => window.open('http://127.0.0.1:5173', '_blank')}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-mono font-bold border border-white/10 transition-all"
          >
            <Maximize2 className="w-4 h-4" />
            <span>{t.openFullscreen}</span>
          </button>
          
          <button
            onClick={handleEmergencyStop}
            className={`flex items-center gap-2 px-5 py-2 rounded-lg font-bold text-xs font-mono transition-all ${
              isEmergencyStopped
                ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-lg shadow-amber-600/30'
                : 'bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/30'
            }`}
          >
            <Octagon className="w-4 h-4 fill-white" />
            <span>{isEmergencyStopped ? 'إلغاء التوقف (RESUME)' : t.emergencyStop}</span>
          </button>
        </div>
      </div>

      {/* Simulator Frame Container */}
      <div className="glass-panel rounded-3xl p-4 overflow-hidden border border-white/10 space-y-4">
        
        {/* Top HUD Telemetry Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-2 bg-black/40 rounded-2xl border border-white/5 text-xs font-mono">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <span className="text-slate-400">{t.fps}:</span>
              <span className="text-emerald-400 font-bold">{isEmergencyStopped ? 0 : fps}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-400">{t.latency}:</span>
              <span className="text-blue-400 font-bold">{isEmergencyStopped ? '—' : `${latency}ms`}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-400">{t.objectsInFrame}:</span>
              <span className="text-purple-400 font-bold">{isEmergencyStopped ? 0 : objectsCount}</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-slate-400">{t.controlModeLabel}:</span>
              <span className={`font-bold px-2 py-0.5 rounded text-[11px] ${
                controlMode === 'autonomous' ? 'bg-rose-500/20 text-rose-300' : 'bg-purple-500/20 text-purple-300'
              }`}>
                {controlMode === 'autonomous' ? t.autonomousMode : t.dryRunMode}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${isEmergencyStopped ? 'bg-rose-500' : 'bg-emerald-400 animate-pulse'}`} />
              <span className="text-slate-300">{isEmergencyStopped ? 'موقف طارئ' : t.bladeActive}</span>
            </div>
          </div>
        </div>

        {/* Embedded Game Canvas Iframe */}
        <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black/80 border border-white/5 shadow-2xl">
          <iframe
            ref={iframeRef}
            src="http://127.0.0.1:5173"
            title="Local Fruit Ninja Simulator"
            className="w-full h-full border-0"
            allow="autoplay"
          />

          {isEmergencyStopped && (
            <div className="absolute inset-0 bg-red-950/80 backdrop-blur-md flex flex-col items-center justify-center space-y-4">
              <ShieldAlert className="w-16 h-16 text-rose-400 animate-bounce" />
              <span className="text-2xl font-extrabold text-white font-mono uppercase tracking-wider">
                تم تفعيل التوقف الطارئ E-STOP
              </span>
              <span className="text-xs text-rose-300 font-mono">
                تم قفل حركة السيف وتجميد المحاكي لحماية بيئة البحث.
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
