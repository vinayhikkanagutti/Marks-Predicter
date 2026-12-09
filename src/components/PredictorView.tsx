import { useEffect, useRef, useState } from 'react';
import {
  BookmarkPlus,
  RotateCcw,
  Trash2,
  ArrowRight,
  SlidersHorizontal,
} from 'lucide-react';
import {
  ModelMetricsSummary,
  PerformanceCategory,
  PredictionOutput,
  SavedPrediction,
  StudentInput,
} from '../types';
import { CategoryLabel, RiskLabel } from './CategoryBadge';

interface PredictorViewProps {
  metrics: ModelMetricsSummary;
  savedPredictions: SavedPrediction[];
  onPredict: (
    input: StudentInput,
    options?: { studentName?: string; saveRecord?: boolean }
  ) => Promise<PredictionOutput>;
  onDeleteSaved: (id: string) => Promise<void>;
  onNavigateTab: (tab: 'lab' | 'dataset' | 'case-study') => void;
}

const PRESET_PROFILES: Array<{
  label: string;
  name: string;
  input: StudentInput;
}> = [
  {
    label: 'High Achiever',
    name: 'Ananya Verma',
    input: {
      attendance: 94,
      previousMarks: 88,
      studyHours: 4.5,
      assignmentsCompleted: 96,
      participation: 89,
    },
  },
  {
    label: 'Steady Learner',
    name: 'Rohan Mehta',
    input: {
      attendance: 82,
      previousMarks: 74,
      studyHours: 3.0,
      assignmentsCompleted: 84,
      participation: 76,
    },
  },
  {
    label: 'Borderline Case',
    name: 'Kiran Deshmukh',
    input: {
      attendance: 70,
      previousMarks: 60,
      studyHours: 2.0,
      assignmentsCompleted: 68,
      participation: 62,
    },
  },
  {
    label: 'At-Risk Student',
    name: 'Arjun Nair',
    input: {
      attendance: 56,
      previousMarks: 48,
      studyHours: 1.1,
      assignmentsCompleted: 52,
      participation: 45,
    },
  },
];

const SLIDER_CONFIG: Array<{
  key: keyof StudentInput;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
}> = [
  {
    key: 'attendance',
    label: 'Attendance Percentage',
    unit: '%',
    min: 0,
    max: 100,
    step: 1,
  },
  {
    key: 'previousMarks',
    label: 'Previous Examination Marks',
    unit: 'pts',
    min: 0,
    max: 100,
    step: 1,
  },
  {
    key: 'studyHours',
    label: 'Daily Study Hours',
    unit: 'hrs/day',
    min: 0,
    max: 10,
    step: 0.1,
  },
  {
    key: 'assignmentsCompleted',
    label: 'Assignment Completion',
    unit: '%',
    min: 0,
    max: 100,
    step: 1,
  },
  {
    key: 'participation',
    label: 'Class Participation',
    unit: '%',
    min: 0,
    max: 100,
    step: 1,
  },
];

const CATEGORY_ORDER: PerformanceCategory[] = [
  'Excellent',
  'Good',
  'Average',
  'Needs Improvement',
];

const CATEGORY_BAR_COLOR: Record<PerformanceCategory, string> = {
  Excellent: 'bg-emerald-600',
  Good: 'bg-blue-600',
  Average: 'bg-amber-500',
  'Needs Improvement': 'bg-red-600',
};

export function PredictorView({
  metrics,
  savedPredictions,
  onPredict,
  onDeleteSaved,
  onNavigateTab,
}: PredictorViewProps) {
  const [input, setInput] = useState<StudentInput>(PRESET_PROFILES[1].input);
  const [studentName, setStudentName] = useState<string>(PRESET_PROFILES[1].name);
  const [prediction, setPrediction] = useState<PredictionOutput | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const debounceRef = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(async () => {
      try {
        const result = await onPredict(input, { saveRecord: false });
        if (!cancelled) setPrediction(result);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Prediction failed.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 140);

    return () => {
      cancelled = true;
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [input, onPredict, metrics.trainedAt]);

  const handleSavePrediction = async () => {
    setSaving(true);
    setError(null);
    setSaveNotice(null);
    try {
      const result = await onPredict(input, {
        studentName: studentName.trim() || 'Unnamed Student',
        saveRecord: true,
      });
      setPrediction(result);
      setSaveNotice(`Saved prediction for ${studentName.trim() || 'Unnamed Student'}.`);
      window.setTimeout(() => setSaveNotice(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save prediction.');
    } finally {
      setSaving(false);
    }
  };

  const applyPreset = (preset: (typeof PRESET_PROFILES)[number]) => {
    setInput(preset.input);
    setStudentName(preset.name);
    setSaveNotice(null);
  };

  const resetInputs = () => {
    setInput(PRESET_PROFILES[1].input);
    setStudentName(PRESET_PROFILES[1].name);
    setSaveNotice(null);
  };

  const maxAbsContribution = prediction
    ? Math.max(
        1,
        ...prediction.featureImpacts.map((f) => Math.abs(f.marksContribution))
      )
    : 1;

  return (
    <div className="space-y-8">
      {/* Header summary strip */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Student Performance Predictor
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Adjust the five academic indicators below to evaluate expected examination marks,
            performance category, and target-met probability across all four trained machine learning models.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
          <span>{metrics.trainSize} train rows</span>
          <span aria-hidden="true">·</span>
          <span>{metrics.testSize} test rows</span>
          <span aria-hidden="true">·</span>
          <span>R² {metrics.linearRegression.r2.toFixed(3)}</span>
        </div>
      </div>

      {/* Two-zone sandbox layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Control Deck */}
        <section
          aria-label="Student Feature Controls"
          className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-6"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-slate-500" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-900">Student Parameters</h2>
            </div>
            <button
              type="button"
              onClick={resetInputs}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          {/* Preset Profiles */}
          <div>
            <p className="text-xs font-medium text-slate-500 mb-2">Sample Profiles</p>
            <div className="grid grid-cols-2 gap-2">
              {PRESET_PROFILES.map((preset) => {
                const isActive =
                  input.attendance === preset.input.attendance &&
                  input.previousMarks === preset.input.previousMarks &&
                  input.studyHours === preset.input.studyHours;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={`px-3 py-2 text-xs font-medium text-left rounded-md border transition-colors cursor-pointer whitespace-nowrap truncate ${
                      isActive
                        ? 'bg-blue-50 border-blue-600 text-blue-800'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Student Name Input */}
          <div>
            <label
              htmlFor="student-name-input"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Student Name (for saving prediction log)
            </label>
            <input
              id="student-name-input"
              type="text"
              maxLength={64}
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Enter student name"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>

          {/* Five Labeled Sliders */}
          <div className="space-y-4">
            {SLIDER_CONFIG.map((cfg) => {
              const val = input[cfg.key];
              return (
                <div key={cfg.key} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={`slider-${cfg.key}`}
                      className="text-xs font-medium text-slate-700"
                    >
                      {cfg.label}
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        aria-label={`${cfg.label} numeric value`}
                        type="number"
                        min={cfg.min}
                        max={cfg.max}
                        step={cfg.step}
                        value={val}
                        onChange={(e) => {
                          const num = Number(e.target.value);
                          if (!Number.isNaN(num)) {
                            const bounded = Math.max(cfg.min, Math.min(cfg.max, num));
                            setInput((prev) => ({ ...prev, [cfg.key]: bounded }));
                          }
                        }}
                        className="w-16 px-2 py-1 text-right text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                      <span className="text-xs text-slate-500 font-mono w-11">
                        {cfg.unit}
                      </span>
                    </div>
                  </div>
                  <input
                    id={`slider-${cfg.key}`}
                    type="range"
                    min={cfg.min}
                    max={cfg.max}
                    step={cfg.step}
                    value={val}
                    onChange={(e) =>
                      setInput((prev) => ({
                        ...prev,
                        [cfg.key]: Number(e.target.value),
                      }))
                    }
                    className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-700"
                  />
                  <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-400">
                    <span>{cfg.min}</span>
                    <span>{(cfg.min + cfg.max) / 2}</span>
                    <span>{cfg.max}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Primary Save Action */}
          <div className="pt-2 border-t border-slate-200 flex flex-col gap-2">
            <button
              type="button"
              onClick={handleSavePrediction}
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-md transition-colors cursor-pointer"
            >
              <BookmarkPlus className="w-4 h-4" aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Save Prediction to Log'}</span>
            </button>
            {saveNotice && (
              <p className="text-xs text-emerald-700 font-medium text-center">{saveNotice}</p>
            )}
            {error && (
              <p className="text-xs text-red-700 font-medium text-center">{error}</p>
            )}
          </div>
        </section>

        {/* Right Outcome Stage */}
        <section
          aria-label="Prediction Results"
          className="lg:col-span-7 space-y-6"
        >
          {/* Dominant Focal Outcome */}
          <div className="bg-white border border-slate-200 rounded-lg p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-slate-100">
              <span className="text-xs font-medium text-slate-500">
                Real-Time Ensemble Evaluation{loading ? ' · Updating...' : ''}
              </span>
              {prediction && <RiskLabel riskLevel={prediction.logisticRegression.riskLevel} />}
            </div>

            {prediction ? (
              <div className="pt-5 grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div>
                  <p className="text-xs text-slate-500">Expected Exam Marks</p>
                  <p className="mt-1 text-4xl font-semibold font-mono tabular-nums text-slate-900">
                    {prediction.linearRegression.predictedMarks.toFixed(1)}
                    <span className="text-base font-normal text-slate-400"> / 100</span>
                  </p>
                  <p className="mt-1 text-xs font-mono tabular-nums text-slate-500">
                    Range {prediction.linearRegression.lowerBound.toFixed(1)}–
                    {prediction.linearRegression.upperBound.toFixed(1)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Consensus Category</p>
                  <div className="mt-2">
                    <CategoryLabel category={prediction.consensusCategory} size="md" />
                  </div>
                  <p className="mt-2 text-xs text-slate-500 font-mono tabular-nums">
                    {prediction.randomForest.confidence}% forest agreement
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">Target Met Probability (&ge; 60)</p>
                  <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900">
                    {prediction.logisticRegression.probability.toFixed(1)}%
                  </p>
                  <div className="mt-2 w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-150 ${
                        prediction.logisticRegression.probability >= 60
                          ? 'bg-emerald-600'
                          : prediction.logisticRegression.probability >= 40
                            ? 'bg-amber-500'
                            : 'bg-red-600'
                      }`}
                      style={{
                        width: `${Math.min(100, Math.max(0, prediction.logisticRegression.probability))}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-10 text-sm text-slate-500">Evaluating trained models...</div>
            )}
          </div>

          {/* 4-Algorithm Comparison Matrix */}
          {prediction && (
            <div className="bg-white border border-slate-200 rounded-lg">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">
                  Algorithm-by-Algorithm Breakdown
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigateTab('lab')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-900 cursor-pointer"
                >
                  <span>Inspect Models</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="divide-y divide-slate-200">
                {/* 1. Linear Regression */}
                <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">1. Linear Regression</p>
                    <p className="text-xs text-slate-500">
                      Ordinary Least Squares numerical mark estimator (Test R²{' '}
                      <span className="font-mono tabular-nums">
                        {metrics.linearRegression.r2.toFixed(3)}
                      </span>
                      )
                    </p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="text-sm font-mono tabular-nums font-semibold text-slate-900">
                      {prediction.linearRegression.predictedMarks.toFixed(1)} pts
                    </span>
                    <CategoryLabel category={prediction.linearRegression.derivedCategory} />
                  </div>
                </div>

                {/* 2. Decision Tree */}
                <div className="px-6 py-4 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">2. Decision Tree</p>
                      <p className="text-xs text-slate-500">
                        Gini CART rule classifier (Test Accuracy{' '}
                        <span className="font-mono tabular-nums">
                          {metrics.decisionTree.accuracy}%
                        </span>
                        )
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-mono tabular-nums text-slate-500">
                        {prediction.decisionTree.leafConfidence}% leaf purity
                      </span>
                      <CategoryLabel category={prediction.decisionTree.predictedCategory} />
                    </div>
                  </div>
                  {prediction.decisionTree.decisionPath.length > 0 && (
                    <div className="pt-1 text-xs font-mono text-slate-600 bg-slate-50 border border-slate-200 rounded px-3 py-2 overflow-x-auto">
                      {prediction.decisionTree.decisionPath.join('  →  ')}
                    </div>
                  )}
                </div>

                {/* 3. Random Forest */}
                <div className="px-6 py-4 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">3. Random Forest</p>
                      <p className="text-xs text-slate-500">
                        Ensemble of {metrics.randomForest.treeCount} bootstrap trees (Test Accuracy{' '}
                        <span className="font-mono tabular-nums">
                          {metrics.randomForest.accuracy}%
                        </span>
                        )
                      </p>
                    </div>
                    <CategoryLabel category={prediction.randomForest.predictedCategory} />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    {CATEGORY_ORDER.map((cat) => {
                      const votes = prediction.randomForest.voteCounts[cat] || 0;
                      const pct = Math.round(
                        (votes / metrics.randomForest.treeCount) * 100
                      );
                      return (
                        <div key={cat} className="space-y-1">
                          <div className="flex justify-between text-[11px] text-slate-600">
                            <span className="truncate">{cat}</span>
                            <span className="font-mono tabular-nums font-medium">
                              {votes}/{metrics.randomForest.treeCount}
                            </span>
                          </div>
                          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full ${CATEGORY_BAR_COLOR[cat]}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 4. Logistic Regression */}
                <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">4. Logistic Regression</p>
                    <p className="text-xs text-slate-500">
                      Binary target classifier for Final Marks &ge; 60 (Test F1{' '}
                      <span className="font-mono tabular-nums">
                        {metrics.logisticRegression.f1Score}%
                      </span>
                      )
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-mono tabular-nums font-semibold text-slate-900">
                      {prediction.logisticRegression.probability.toFixed(1)}% P(Pass)
                    </span>
                    <RiskLabel riskLevel={prediction.logisticRegression.riskLevel} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Feature Impact & Support Recommendations */}
          {prediction && (
            <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Factor Contribution vs. Cohort Mean
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Linear regression mark contribution relative to the dataset average student.
                </p>
                <div className="mt-4 space-y-3">
                  {prediction.featureImpacts.map((f) => {
                    const widthPct = Math.min(
                      100,
                      (Math.abs(f.marksContribution) / maxAbsContribution) * 100
                    );
                    const isPositive = f.marksContribution >= 0;
                    return (
                      <div key={f.key} className="grid grid-cols-12 items-center gap-3 text-xs">
                        <div className="col-span-4 text-slate-700 font-medium truncate">
                          {f.label}
                        </div>
                        <div className="col-span-5 flex items-center gap-2">
                          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full ${
                                isPositive ? 'bg-emerald-600' : 'bg-red-500'
                              }`}
                              style={{ width: `${widthPct}%` }}
                            />
                          </div>
                        </div>
                        <div
                          className={`col-span-3 text-right font-mono tabular-nums font-medium ${
                            isPositive ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {isPositive ? '+' : ''}
                          {f.marksContribution.toFixed(2)} pts
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-5 border-t border-slate-200">
                <h3 className="text-sm font-semibold text-slate-900">
                  Teacher Support Guidance
                </h3>
                <ul className="mt-2 space-y-1.5 text-sm text-slate-700 list-disc pl-5">
                  {prediction.recommendations.map((rec, idx) => (
                    <li key={idx}>{rec}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Saved Predictions Log */}
      <section className="bg-white border border-slate-200 rounded-lg">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Saved Teacher Prediction Log
            </h2>
            <p className="text-xs text-slate-500">
              Persisted student evaluations for academic review and early support planning.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {savedPredictions.length} saved
          </span>
        </div>

        {savedPredictions.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            No predictions saved yet. Adjust student parameters above and click{' '}
            <span className="font-medium text-slate-700">Save Prediction to Log</span> to record an
            evaluation.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 bg-slate-50">
                  <th className="py-2.5 px-4">Student</th>
                  <th className="py-2.5 px-3 text-right">Attend.</th>
                  <th className="py-2.5 px-3 text-right">Prev.</th>
                  <th className="py-2.5 px-3 text-right">Study</th>
                  <th className="py-2.5 px-3 text-right">Assign.</th>
                  <th className="py-2.5 px-3 text-right">Pred. Marks</th>
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-3 text-right">P(Pass)</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {savedPredictions.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-medium text-slate-900">
                      <div>{item.studentName}</div>
                      <div className="text-[11px] font-mono text-slate-400">
                        {new Date(item.createdAt).toLocaleString()}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {item.prediction.input.attendance}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {item.prediction.input.previousMarks}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {item.prediction.input.studyHours}h
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {item.prediction.input.assignmentsCompleted}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {item.prediction.linearRegression.predictedMarks.toFixed(1)}
                    </td>
                    <td className="py-2.5 px-4">
                      <CategoryLabel category={item.prediction.consensusCategory} />
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {item.prediction.logisticRegression.probability.toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteSaved(item.id)}
                        aria-label={`Delete prediction for ${item.studentName}`}
                        className="inline-flex items-center justify-center p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
