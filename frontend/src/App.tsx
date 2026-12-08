import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { DatasetImportPage } from './pages/DatasetImportPage';
import { DatasetPreviewPage } from './pages/DatasetPreviewPage';
import { TrainingControlPage } from './pages/TrainingControlPage';
import { MetricsPage } from './pages/MetricsPage';
import { EvaluationPage } from './pages/EvaluationPage';
import { InferencePlaygroundPage } from './pages/InferencePlaygroundPage';
import { SimulatorOverlayPage } from './pages/SimulatorOverlayPage';
import { useI18n } from './lib/i18n';

export const App: React.FC = () => {
  const { t } = useI18n();

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#0b0914] text-slate-100 flex flex-col font-sans selection:bg-purple-500 selection:text-white">
        <Navbar />

        <main className="flex-1">
          <Routes>
            <Route path="/" element={<Navigate to="/dataset" replace />} />
            <Route path="/dataset" element={<DatasetImportPage />} />
            <Route path="/dataset/preview" element={<DatasetPreviewPage />} />
            <Route path="/training" element={<TrainingControlPage />} />
            <Route path="/metrics" element={<MetricsPage />} />
            <Route path="/evaluation" element={<EvaluationPage />} />
            <Route path="/inference" element={<InferencePlaygroundPage />} />
            <Route path="/simulator" element={<SimulatorOverlayPage />} />
            <Route path="*" element={<Navigate to="/dataset" replace />} />
          </Routes>
        </main>

        <footer className="border-t border-white/5 py-4 px-6 text-center text-xs font-mono text-slate-500">
          منصة أبحاث الرؤية الحاسوبية والتحكم الذاتي في لعبة فروت نينجا • بيئة محلية آمنة ومغلقة بالكامل
        </footer>
      </div>
    </BrowserRouter>
  );
};

export default App;
