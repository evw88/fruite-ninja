import React, { useState, useEffect } from 'react';
import {
  Download,
  FolderDown,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  FileCheck,
  HardDrive,
  Shield,
  RefreshCw
} from 'lucide-react';
import { fetchDatasetSummary, importKaggleDataset, importLocalDataset, validateDataset } from '../lib/api';
import { DatasetSummary, ValidationReport } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { useI18n } from '../lib/i18n';

export const DatasetImportPage: React.FC = () => {
  const { t } = useI18n();
  const [summary, setSummary] = useState<DatasetSummary | null>(null);
  const [validationReport, setValidationReport] = useState<ValidationReport | null>(null);
  const [importMode, setImportMode] = useState<'local' | 'kaggle'>('local');
  const [localFolder, setLocalFolder] = useState<string>('final_dataset');
  const [kaggleSlug, setKaggleSlug] = useState<string>('jisnusarav/fruitninja-dataset');
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [isValidating, setIsValidating] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadSummary = async () => {
    try {
      const data = await fetchDatasetSummary();
      setSummary(data);
    } catch (e: any) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadSummary();
  }, []);

  const handleImport = async () => {
    setIsImporting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      if (importMode === 'local') {
        const res = await importLocalDataset(localFolder);
        setSuccessMsg(res.message);
      } else {
        const res = await importKaggleDataset(kaggleSlug);
        setSuccessMsg(res.message);
      }
      await loadSummary();
    } catch (e: any) {
      setErrorMsg(e.message || 'Import failed.');
    } finally {
      setIsImporting(false);
    }
  };

  const handleValidate = async () => {
    setIsValidating(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const rep = await validateDataset();
      setValidationReport(rep);
      await loadSummary();
      if (rep.passed) {
        setSuccessMsg('اجتازت مجموعة البيانات فحص بوابة الجودة وتم تجهيز ملفات YOLO بنجاح!');
      } else {
        setErrorMsg(`فشل فحص جودة البيانات: ${rep.quality_gate_errors.join(' | ')}`);
      }
    } catch (e: any) {
      setErrorMsg(e.message || 'Validation failed.');
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-purple-400 via-pink-400 to-emerald-400 bg-clip-text text-transparent">
            {t.importTitle}
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            {t.importDesc}
          </p>
        </div>
        <button
          onClick={loadSummary}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-sm font-medium border border-white/10 transition-all self-start"
        >
          <RefreshCw className="w-4 h-4" />
          {t.refresh}
        </button>
      </div>

      {/* Notifications */}
      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-start gap-3">
          <XCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div className="text-sm space-y-1">
            <span className="font-bold block">{t.failed}</span>
            <div>{errorMsg}</div>
          </div>
        </div>
      )}
      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <div className="text-sm font-mono">{successMsg}</div>
        </div>
      )}

      {/* Grid: Import Sources & Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Import Selection Card */}
        <div className="glass-panel rounded-2xl p-6 flex flex-col justify-between space-y-5">
          <div>
            <div className="flex items-center gap-2 text-purple-400 font-bold mb-3">
              <FolderDown className="w-5 h-5" />
              <span>{t.importSource}</span>
            </div>

            {/* Mode Switcher */}
            <div className="flex items-center bg-black/40 border border-white/10 rounded-lg p-1 text-xs font-mono mb-4">
              <button
                onClick={() => setImportMode('local')}
                className={`flex-1 py-1.5 rounded-md font-bold transition-all ${
                  importMode === 'local'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.localFolderTab}
              </button>
              <button
                onClick={() => setImportMode('kaggle')}
                className={`flex-1 py-1.5 rounded-md font-bold transition-all ${
                  importMode === 'kaggle'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.kaggleTab}
              </button>
            </div>

            {importMode === 'local' ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-400 leading-relaxed">
                  {t.localFolderHelp}
                </p>
                <div>
                  <label className="block text-xs font-mono uppercase text-slate-400 mb-1">
                    {t.localFolderLabel}
                  </label>
                  <input
                    type="text"
                    value={localFolder}
                    onChange={e => setLocalFolder(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-slate-200 font-mono focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-slate-400 leading-relaxed">
                  تحميل أرشيف البيانات عبر Kaggle CLI. يتطلب ملف الاعتماد <code>~/.kaggle/kaggle.json</code>.
                </p>
                <div>
                  <label className="block text-xs font-mono uppercase text-slate-400 mb-1">
                    معرف الحزمة (Kaggle Slug)
                  </label>
                  <input
                    type="text"
                    value={kaggleSlug}
                    onChange={e => setKaggleSlug(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-slate-200 font-mono focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>
            )}
          </div>

          <button
            onClick={handleImport}
            disabled={isImporting}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-sm shadow-lg shadow-purple-600/30 transition-all disabled:opacity-50"
          >
            {isImporting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {isImporting ? t.importing : importMode === 'local' ? t.importBtn : t.downloadKaggleBtn}
          </button>
        </div>

        {/* Local Raw & Processed Summary */}
        <div className="glass-panel rounded-2xl p-6 lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div className="flex items-center gap-2 text-emerald-400 font-bold">
              <HardDrive className="w-5 h-5" />
              <span>{t.overviewTitle}</span>
            </div>
            {summary && (
              <StatusBadge
                status={summary.is_validated ? (summary.validation_status === 'passed' ? t.passed : t.failed) : 'غير مفحوص'}
                variant={summary.validation_status === 'passed' ? 'success' : 'warning'}
              />
            )}
          </div>

          {summary ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-black/30 p-3.5 rounded-xl border border-white/5">
                <span className="text-[11px] font-mono text-slate-400 uppercase block">{t.totalImages}</span>
                <span className="text-2xl font-extrabold text-white font-mono">{summary.total_images}</span>
              </div>
              <div className="bg-black/30 p-3.5 rounded-xl border border-white/5">
                <span className="text-[11px] font-mono text-slate-400 uppercase block">{t.fruitInstances}</span>
                <span className="text-2xl font-extrabold text-emerald-400 font-mono">{summary.total_fruits}</span>
              </div>
              <div className="bg-black/30 p-3.5 rounded-xl border border-white/5">
                <span className="text-[11px] font-mono text-slate-400 uppercase block">{t.bombInstances}</span>
                <span className={`text-2xl font-extrabold font-mono ${summary.total_bombs >= 100 ? 'text-rose-400' : 'text-amber-400'}`}>
                  {summary.total_bombs}
                </span>
              </div>
              <div className="bg-black/30 p-3.5 rounded-xl border border-white/5">
                <span className="text-[11px] font-mono text-slate-400 uppercase block">{t.format}</span>
                <span className="text-sm font-bold text-purple-300 font-mono block mt-1">{summary.annotation_format}</span>
              </div>
            </div>
          ) : (
            <div className="text-slate-500 py-8 text-center text-sm">{t.loading}</div>
          )}

          {/* Splits Breakdown */}
          {summary && summary.split_counts && Object.keys(summary.split_counts).length > 0 && (
            <div className="bg-white/5 p-4 rounded-xl border border-white/5 space-y-2">
              <span className="text-xs font-mono uppercase text-slate-400 font-bold block">
                تقسيم الإطارات لمنع التسريب الزمني (80 / 10 / 10)
              </span>
              <div className="flex items-center gap-6 text-sm font-mono">
                <div>تدريب (Train): <span className="text-purple-400 font-bold">{summary.split_counts.train || 0}</span></div>
                <div>تحقق (Val): <span className="text-emerald-400 font-bold">{summary.split_counts.val || 0}</span></div>
                <div>اختبار (Test): <span className="text-blue-400 font-bold">{summary.split_counts.test || 0}</span></div>
              </div>
            </div>
          )}

          {/* Run Validation Action */}
          <div className="flex items-center justify-between pt-2">
            <div className="text-xs text-slate-400">
              المسار: <span className="text-slate-200 font-mono">{summary?.raw_dir || 'ml/data/raw'}</span>
            </div>
            <button
              onClick={handleValidate}
              disabled={isValidating || !summary?.is_imported}
              className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm shadow-lg shadow-emerald-600/30 transition-all disabled:opacity-50"
            >
              {isValidating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <FileCheck className="w-4 h-4" />}
              {isValidating ? t.validating : t.runValidationBtn}
            </button>
          </div>
        </div>
      </div>

      {/* Quality Gate Checklist */}
      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-purple-400 font-bold">
          <Shield className="w-5 h-5" />
          <span>{t.qualityGateTitle}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-black/30 border border-white/5 flex items-start gap-3">
            {summary && summary.total_bombs >= 100 ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
            )}
            <div>
              <span className="font-bold text-sm block text-slate-200">{t.bombReqTitle}</span>
              <span className="text-xs text-slate-400">
                {t.bombReqDesc} (العدد الحالي: {summary?.total_bombs || 0} قنبلة).
              </span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-black/30 border border-white/5 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-sm block text-slate-200">{t.leakageGuardTitle}</span>
              <span className="text-xs text-slate-400">
                {t.leakageGuardDesc}
              </span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-black/30 border border-white/5 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-sm block text-slate-200">{t.classMappingTitle}</span>
              <span className="text-xs text-slate-400">
                {t.classMappingDesc}
              </span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-black/30 border border-white/5 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-sm block text-slate-200">{t.filterTitle}</span>
              <span className="text-xs text-slate-400">
                {t.filterDesc}
              </span>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};
