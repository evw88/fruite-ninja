import React, { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  BrainCircuit,
  Database,
  Eye,
  Activity,
  BarChart3,
  ShieldCheck,
  Flame,
  Gamepad2,
  Globe
} from 'lucide-react';
import { fetchHealth } from '../lib/api';
import { useI18n } from '../lib/i18n';

export const Navbar: React.FC = () => {
  const [backendOnline, setBackendOnline] = useState<boolean>(false);
  const { t, toggleLang, lang } = useI18n();

  useEffect(() => {
    const check = async () => {
      try {
        await fetchHealth();
        setBackendOnline(true);
      } catch {
        setBackendOnline(false);
      }
    };
    check();
    const iv = setInterval(check, 10000);
    return () => clearInterval(iv);
  }, []);

  const navItems = [
    { to: '/dataset', label: t.navDataset, icon: Database },
    { to: '/dataset/preview', label: t.navPreview, icon: Eye },
    { to: '/training', label: t.navTraining, icon: Activity },
    { to: '/metrics', label: t.navMetrics, icon: BarChart3 },
    { to: '/evaluation', label: t.navEvaluation, icon: ShieldCheck },
    { to: '/inference', label: t.navInference, icon: Flame },
    { to: '/simulator', label: t.navSimulator, icon: Gamepad2 }
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-slate-950/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-600 via-pink-500 to-emerald-400 p-[2px] shadow-lg shadow-purple-500/20">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <BrainCircuit className="w-5 h-5 text-purple-400" />
              </div>
            </div>
            <div>
              <span className="font-extrabold text-base tracking-tight bg-gradient-to-r from-purple-300 via-pink-300 to-emerald-300 bg-clip-text text-transparent">
                {t.appTitle}
              </span>
              <span className="block text-[11px] font-mono text-slate-400">
                {t.appSubtitle}
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map(item => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                      isActive
                        ? 'bg-purple-600/20 text-purple-300 border border-purple-500/30 shadow-sm shadow-purple-500/10'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                    }`
                  }
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Controls: Language Switcher & Backend Health */}
          <div className="flex items-center gap-3">
            <button
              onClick={toggleLang}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-bold border border-white/10 transition-all"
              title="Switch Language / تغيير اللغة"
            >
              <Globe className="w-3.5 h-3.5 text-purple-400" />
              <span>{t.langToggle}</span>
            </button>

            <div
              className={`flex items-center gap-2 px-2.5 py-1 rounded-full text-[11px] font-mono border ${
                backendOnline
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
                  : 'bg-rose-500/10 text-rose-300 border-rose-500/20'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  backendOnline ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'
                }`}
              />
              <span className="hidden sm:inline">
                {backendOnline ? t.systemOnline : t.systemOffline}
              </span>
            </div>
          </div>

        </div>
      </div>
    </header>
  );
};
