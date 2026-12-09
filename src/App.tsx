import { useCallback, useEffect, useState } from 'react';
import {
  addStudentRecord,
  deleteSavedPrediction,
  deleteStudentRecord,
  fetchDataset,
  fetchModelMetrics,
  fetchSavedPredictions,
  resetDataset,
  retrainModels,
  runPrediction,
  uploadCsvDataset,
} from './api';
import { CaseStudyView } from './components/CaseStudyView';
import { DatasetView } from './components/DatasetView';
import { ModelLabView } from './components/ModelLabView';
import { PredictorView } from './components/PredictorView';
import {
  Hyperparameters,
  ModelMetricsSummary,
  PreprocessingSummary,
  SavedPrediction,
  StudentInput,
  StudentRecord,
} from './types';

type ActiveTab = 'predictor' | 'lab' | 'dataset' | 'case-study';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('predictor');
  const [records, setRecords] = useState<StudentRecord[]>([]);
  const [preprocessing, setPreprocessing] = useState<PreprocessingSummary | null>(null);
  const [metrics, setMetrics] = useState<ModelMetricsSummary | null>(null);
  const [savedPredictions, setSavedPredictions] = useState<SavedPrediction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dsRes, modelRes, predRes] = await Promise.all([
        fetchDataset(),
        fetchModelMetrics(),
        fetchSavedPredictions(),
      ]);
      setRecords(dsRes.records);
      setPreprocessing(dsRes.preprocessing);
      setMetrics(modelRes.metrics);
      setSavedPredictions(predRes.predictions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load backend ML workspace.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handlePredict = useCallback(
    async (
      input: StudentInput,
      options?: { studentName?: string; saveRecord?: boolean }
    ) => {
      const res = await runPrediction(input, options);
      if (res.savedEntry) {
        setSavedPredictions((prev) => [res.savedEntry!, ...prev]);
      }
      return res.prediction;
    },
    []
  );

  const handleDeleteSaved = useCallback(async (id: string) => {
    const res = await deleteSavedPrediction(id);
    setSavedPredictions(res.predictions);
  }, []);

  const handleRetrain = useCallback(async (params: Partial<Hyperparameters>) => {
    const res = await retrainModels(params);
    setMetrics(res.metrics);
    setPreprocessing(res.preprocessing);
  }, []);

  const handleAddStudent = useCallback(
    async (payload: StudentInput & { name: string; finalMarks: number }) => {
      const res = await addStudentRecord(payload);
      setRecords(res.records);
      setPreprocessing(res.preprocessing);
      setMetrics(res.metrics);
    },
    []
  );

  const handleDeleteStudent = useCallback(async (id: string) => {
    const res = await deleteStudentRecord(id);
    setRecords(res.records);
    setPreprocessing(res.preprocessing);
    setMetrics(res.metrics);
  }, []);

  const handleUploadCsv = useCallback(async (csvText: string) => {
    const res = await uploadCsvDataset(csvText);
    setRecords(res.records);
    setPreprocessing(res.preprocessing);
    setMetrics(res.metrics);
  }, []);

  const handleResetDataset = useCallback(async () => {
    const res = await resetDataset();
    setRecords(res.records);
    setPreprocessing(res.preprocessing);
    setMetrics(res.metrics);
  }, []);

  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'predictor', label: 'Predictor' },
    { id: 'lab', label: 'Model Lab' },
    { id: 'dataset', label: 'Dataset' },
    { id: 'case-study', label: 'Case Study' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('predictor')}
            className="text-lg font-display font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            EduPredict ML
          </button>

          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-4 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-blue-700 text-slate-900'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('predictor')}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Evaluate Student
            </button>
          </div>
        </div>

        {/* Mobile navigation row */}
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden border-t border-slate-100 px-4 flex items-center gap-5 overflow-x-auto text-xs font-medium"
        >
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-2.5 border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-blue-700 text-slate-900'
                    : 'border-transparent text-slate-600'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {loading ? (
          <div className="space-y-6 animate-pulse">
            <div className="h-10 bg-slate-200 rounded w-1/3" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 h-96 bg-slate-200 rounded-lg" />
              <div className="lg:col-span-7 h-96 bg-slate-200 rounded-lg" />
            </div>
          </div>
        ) : error || !metrics || !preprocessing ? (
          <div className="bg-white border border-red-200 rounded-lg p-6 max-w-lg mx-auto text-center space-y-3">
            <h1 className="text-base font-semibold text-slate-900">
              Unable to connect to ML backend
            </h1>
            <p className="text-sm text-red-700">{error || 'Backend data unavailable.'}</p>
            <button
              type="button"
              onClick={loadAll}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
            >
              Retry Connection
            </button>
          </div>
        ) : (
          <>
            {activeTab === 'predictor' && (
              <PredictorView
                metrics={metrics}
                savedPredictions={savedPredictions}
                onPredict={handlePredict}
                onDeleteSaved={handleDeleteSaved}
                onNavigateTab={(tab) => setActiveTab(tab)}
              />
            )}
            {activeTab === 'lab' && (
              <ModelLabView
                metrics={metrics}
                preprocessing={preprocessing}
                onRetrain={handleRetrain}
              />
            )}
            {activeTab === 'dataset' && (
              <DatasetView
                records={records}
                preprocessing={preprocessing}
                onAddStudent={handleAddStudent}
                onDeleteStudent={handleDeleteStudent}
                onUploadCsv={handleUploadCsv}
                onResetDataset={handleResetDataset}
              />
            )}
            {activeTab === 'case-study' && (
              <CaseStudyView onNavigateTab={(tab) => setActiveTab(tab)} />
            )}
          </>
        )}
      </main>

      {/* Quiet Academic Footer */}
      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>EduPredict ML · Student Performance Prediction Case Study</span>
          <span>Linear Regression · Decision Tree · Random Forest · Logistic Regression</span>
        </div>
      </footer>
    </div>
  );
}
