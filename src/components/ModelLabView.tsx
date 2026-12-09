import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import {
  DecisionTreeNode,
  FeatureKey,
  Hyperparameters,
  ModelMetricsSummary,
  PerformanceCategory,
  PreprocessingSummary,
  TestPointComparison,
} from '../types';
import { CategoryLabel } from './CategoryBadge';

interface ModelLabViewProps {
  metrics: ModelMetricsSummary;
  preprocessing: PreprocessingSummary;
  onRetrain: (params: Partial<Hyperparameters>) => Promise<void>;
}

const CATEGORIES: PerformanceCategory[] = [
  'Excellent',
  'Good',
  'Average',
  'Needs Improvement',
];

const FEATURE_NAMES: Array<{ key: FeatureKey; label: string }> = [
  { key: 'previousMarks', label: 'Previous Marks' },
  { key: 'attendance', label: 'Attendance (%)' },
  { key: 'studyHours', label: 'Daily Study Hours' },
  { key: 'assignmentsCompleted', label: 'Assignments (%)' },
  { key: 'participation', label: 'Class Participation (%)' },
];

function DecisionTreeBranch({
  node,
  selectedId,
  onSelect,
  depth = 0,
}: {
  node: DecisionTreeNode;
  selectedId: string | null;
  onSelect: (n: DecisionTreeNode) => void;
  depth?: number;
}) {
  const isSelected = selectedId === node.id;

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => onSelect(node)}
        className={`w-full text-left px-3 py-2 rounded-md border text-xs transition-colors cursor-pointer ${
          isSelected
            ? 'bg-blue-50 border-blue-600 text-slate-900'
            : node.isLeaf
              ? 'bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-800'
              : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono font-medium">
            {node.isLeaf
              ? `Leaf → ${node.predictedClass}`
              : `${node.featureLabel} <= ${node.threshold}`}
          </span>
          <span className="font-mono tabular-nums text-[11px] text-slate-500">
            n={node.samples} · gini={node.gini.toFixed(3)}
          </span>
        </div>
      </button>

      {!node.isLeaf && node.left && node.right && (
        <div className="pl-4 sm:pl-6 border-l border-slate-200 space-y-2">
          <div>
            <p className="text-[11px] font-mono text-slate-500 mb-1">
              True (&le; {node.threshold})
            </p>
            <DecisionTreeBranch
              node={node.left}
              selectedId={selectedId}
              onSelect={onSelect}
              depth={depth + 1}
            />
          </div>
          <div>
            <p className="text-[11px] font-mono text-slate-500 mb-1">
              False (&gt; {node.threshold})
            </p>
            <DecisionTreeBranch
              node={node.right}
              selectedId={selectedId}
              onSelect={onSelect}
              depth={depth + 1}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export function ModelLabView({
  metrics,
  preprocessing,
  onRetrain,
}: ModelLabViewProps) {
  const [params, setParams] = useState<Hyperparameters>(metrics.hyperparameters);
  const [retraining, setRetraining] = useState(false);
  const [retrainError, setRetrainError] = useState<string | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<TestPointComparison | null>(null);
  const [selectedTreeNode, setSelectedTreeNode] = useState<DecisionTreeNode>(
    metrics.decisionTree.tree
  );
  const [cmModel, setCmModel] = useState<'forest' | 'tree'>('forest');

  const handleRetrain = async () => {
    setRetraining(true);
    setRetrainError(null);
    try {
      await onRetrain(params);
    } catch (err) {
      setRetrainError(err instanceof Error ? err.message : 'Retraining failed.');
    } finally {
      setRetraining(false);
    }
  };

  const activeConfusion =
    cmModel === 'forest'
      ? metrics.randomForest.confusionMatrix
      : metrics.decisionTree.confusionMatrix;

  const sortedImportance = [...FEATURE_NAMES].sort(
    (a, b) =>
      metrics.randomForest.featureImportance[b.key] -
      metrics.randomForest.featureImportance[a.key]
  );

  // SVG Scatter Plot geometry
  const plotW = 460;
  const plotH = 290;
  const padL = 44;
  const padR = 16;
  const padT = 16;
  const padB = 36;
  const innerW = plotW - padL - padR;
  const innerH = plotH - padT - padB;
  const toX = (v: number) => padL + ((v - 30) / 70) * innerW;
  const toY = (v: number) => padT + innerH - ((v - 30) / 70) * innerH;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
            Model Training & Evaluation Lab
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Tune train-test split ratios and model hyperparameters to retrain all four algorithms on
            the server and inspect held-out test metrics, decision rules, and feature correlations.
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-500">
          Last trained {new Date(metrics.trainedAt).toLocaleTimeString()}
        </div>
      </div>

      {/* Hyperparameter Training Controls */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 flex-1">
            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                <label htmlFor="hp-split">Test Split Ratio</label>
                <span className="font-mono tabular-nums text-slate-900">
                  {Math.round(params.testSplitRatio * 100)}% test
                </span>
              </div>
              <input
                id="hp-split"
                type="range"
                min={0.1}
                max={0.4}
                step={0.05}
                value={params.testSplitRatio}
                onChange={(e) =>
                  setParams((p) => ({ ...p, testSplitRatio: Number(e.target.value) }))
                }
                className="w-full accent-blue-700 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                <label htmlFor="hp-depth">Tree Max Depth</label>
                <span className="font-mono tabular-nums text-slate-900">
                  {params.treeMaxDepth} levels
                </span>
              </div>
              <input
                id="hp-depth"
                type="range"
                min={2}
                max={6}
                step={1}
                value={params.treeMaxDepth}
                onChange={(e) =>
                  setParams((p) => ({ ...p, treeMaxDepth: Number(e.target.value) }))
                }
                className="w-full accent-blue-700 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                <label htmlFor="hp-trees">Random Forest Trees</label>
                <span className="font-mono tabular-nums text-slate-900">
                  {params.forestTrees} trees
                </span>
              </div>
              <input
                id="hp-trees"
                type="range"
                min={5}
                max={60}
                step={5}
                value={params.forestTrees}
                onChange={(e) =>
                  setParams((p) => ({ ...p, forestTrees: Number(e.target.value) }))
                }
                className="w-full accent-blue-700 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                <label htmlFor="hp-lr">Logistic Learning Rate</label>
                <span className="font-mono tabular-nums text-slate-900">
                  {params.logisticLearningRate.toFixed(2)}
                </span>
              </div>
              <input
                id="hp-lr"
                type="range"
                min={0.05}
                max={1.0}
                step={0.05}
                value={params.logisticLearningRate}
                onChange={(e) =>
                  setParams((p) => ({
                    ...p,
                    logisticLearningRate: Number(e.target.value),
                  }))
                }
                className="w-full accent-blue-700 cursor-pointer"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleRetrain}
            disabled={retraining}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw
              className={`w-4 h-4 ${retraining ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{retraining ? 'Training...' : 'Retrain Models'}</span>
          </button>
        </div>
        {retrainError && <p className="mt-3 text-xs text-red-700">{retrainError}</p>}
      </section>

      {/* 4-Model Performance Benchmark Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <div className="text-xs text-slate-500">Regression · Numerical Marks</div>
          <h2 className="text-base font-semibold text-slate-900">Linear Regression</h2>
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
            <div>
              <p className="text-[11px] text-slate-500">R² Score</p>
              <p className="text-lg font-mono tabular-nums font-semibold text-slate-900">
                {metrics.linearRegression.r2.toFixed(3)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">RMSE</p>
              <p className="text-lg font-mono tabular-nums font-semibold text-slate-900">
                {metrics.linearRegression.rmse.toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">MAE</p>
              <p className="text-lg font-mono tabular-nums font-semibold text-slate-900">
                {metrics.linearRegression.mae.toFixed(2)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <div className="text-xs text-slate-500">Rule-Based Classification</div>
          <h2 className="text-base font-semibold text-slate-900">Decision Tree</h2>
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
            <div>
              <p className="text-[11px] text-slate-500">Accuracy</p>
              <p className="text-lg font-mono tabular-nums font-semibold text-slate-900">
                {metrics.decisionTree.accuracy}%
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Max Depth</p>
              <p className="text-lg font-mono tabular-nums font-semibold text-slate-900">
                {metrics.decisionTree.maxDepth}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Nodes</p>
              <p className="text-lg font-mono tabular-nums font-semibold text-slate-900">
                {metrics.decisionTree.nodeCount}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <div className="text-xs text-slate-500">Bootstrap Ensemble</div>
          <h2 className="text-base font-semibold text-slate-900">Random Forest</h2>
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
            <div>
              <p className="text-[11px] text-slate-500">Accuracy</p>
              <p className="text-lg font-mono tabular-nums font-semibold text-slate-900">
                {metrics.randomForest.accuracy}%
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Trees</p>
              <p className="text-lg font-mono tabular-nums font-semibold text-slate-900">
                {metrics.randomForest.treeCount}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Test Set</p>
              <p className="text-lg font-mono tabular-nums font-semibold text-slate-900">
                {metrics.testSize}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <div className="text-xs text-slate-500">Target Threshold (&ge; 60 Marks)</div>
          <h2 className="text-base font-semibold text-slate-900">Logistic Regression</h2>
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
            <div>
              <p className="text-[11px] text-slate-500">Accuracy</p>
              <p className="text-lg font-mono tabular-nums font-semibold text-slate-900">
                {metrics.logisticRegression.accuracy}%
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Precision</p>
              <p className="text-lg font-mono tabular-nums font-semibold text-slate-900">
                {metrics.logisticRegression.precision}%
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">F1 Score</p>
              <p className="text-lg font-mono tabular-nums font-semibold text-slate-900">
                {metrics.logisticRegression.f1Score}%
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Scatter Plot + Feature Importance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Actual vs. Predicted Marks (Test Set)
              </h2>
              <p className="text-xs text-slate-500">
                Hover over any held-out test student to compare actual and predicted marks.
              </p>
            </div>
            {hoveredPoint && (
              <div className="text-xs font-mono tabular-nums text-slate-700 bg-slate-50 border border-slate-200 rounded px-2.5 py-1">
                {hoveredPoint.name}: Actual {hoveredPoint.actualMarks} vs Pred{' '}
                {hoveredPoint.predictedMarks}
              </div>
            )}
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${plotW} ${plotH}`}
              className="w-full h-auto max-h-80"
              role="img"
              aria-label="Scatter plot comparing actual marks to Linear Regression predicted marks"
            >
              {/* Grid lines */}
              {[40, 55, 70, 85, 100].map((tick) => (
                <g key={tick}>
                  <line
                    x1={padL}
                    y1={toY(tick)}
                    x2={plotW - padR}
                    y2={toY(tick)}
                    stroke="#e2e8f0"
                    strokeWidth="1"
                  />
                  <line
                    x1={toX(tick)}
                    y1={padT}
                    x2={toX(tick)}
                    y2={plotH - padB}
                    stroke="#e2e8f0"
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 8}
                    y={toY(tick) + 4}
                    textAnchor="end"
                    fontSize="10"
                    fill="#64748b"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {tick}
                  </text>
                  <text
                    x={toX(tick)}
                    y={plotH - padB + 15}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#64748b"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {tick}
                  </text>
                </g>
              ))}

              {/* Ideal y = x diagonal */}
              <line
                x1={toX(35)}
                y1={toY(35)}
                x2={toX(100)}
                y2={toY(100)}
                stroke="#94a3b8"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />

              {/* Axis Labels */}
              <text
                x={padL + innerW / 2}
                y={plotH - 4}
                textAnchor="middle"
                fontSize="11"
                fill="#475569"
              >
                Actual Examination Marks
              </text>

              {/* Test Points */}
              {metrics.testComparisons.map((pt) => {
                const cx = toX(Math.max(30, Math.min(100, pt.actualMarks)));
                const cy = toY(Math.max(30, Math.min(100, pt.predictedMarks)));
                const active = hoveredPoint?.id === pt.id;
                return (
                  <circle
                    key={pt.id}
                    cx={cx}
                    cy={cy}
                    r={active ? 6.5 : 4.5}
                    fill={active ? '#1d4ed8' : '#2563eb'}
                    fillOpacity={active ? 1 : 0.78}
                    stroke="#ffffff"
                    strokeWidth="1.5"
                    className="cursor-pointer transition-all"
                    onMouseEnter={() => setHoveredPoint(pt)}
                    onMouseLeave={() => setHoveredPoint(null)}
                  />
                );
              })}
            </svg>
          </div>
        </section>

        {/* Feature Importance + Linear Coefficients */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Random Forest Feature Importance
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Mean Gini impurity decrease normalized across {metrics.randomForest.treeCount} trees.
            </p>
          </div>

          <div className="space-y-3.5">
            {sortedImportance.map((feat) => {
              const imp = metrics.randomForest.featureImportance[feat.key];
              const coef = metrics.linearRegression.coefficients[feat.key];
              return (
                <div key={feat.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">{feat.label}</span>
                    <span className="font-mono tabular-nums text-slate-600">
                      {imp.toFixed(1)}% · β={coef >= 0 ? '+' : ''}
                      {coef.toFixed(3)}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-700"
                      style={{ width: `${Math.min(100, imp)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-200 text-xs text-slate-600 space-y-1">
            <p className="font-medium text-slate-800">Learned Linear Regression Equation</p>
            <p className="font-mono text-[11px] bg-slate-50 border border-slate-200 rounded p-2.5 leading-relaxed">
              Marks = {metrics.linearRegression.intercept.toFixed(2)} +{' '}
              {metrics.linearRegression.coefficients.attendance.toFixed(3)}·Att +{' '}
              {metrics.linearRegression.coefficients.previousMarks.toFixed(3)}·Prev +{' '}
              {metrics.linearRegression.coefficients.studyHours.toFixed(3)}·Study +{' '}
              {metrics.linearRegression.coefficients.assignmentsCompleted.toFixed(3)}·Assign +{' '}
              {metrics.linearRegression.coefficients.participation.toFixed(3)}·Part
            </p>
          </div>
        </section>
      </div>

      {/* Interactive Decision Tree Explorer & Confusion Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Learned Decision Tree Structure
              </h2>
              <p className="text-xs text-slate-500">
                Click any split or leaf node to inspect its Gini impurity and class distribution.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {metrics.decisionTree.nodeCount} nodes · depth {metrics.decisionTree.maxDepth}
            </span>
          </div>

          <div className="max-h-96 overflow-y-auto pr-1">
            <DecisionTreeBranch
              node={metrics.decisionTree.tree}
              selectedId={selectedTreeNode?.id ?? null}
              onSelect={setSelectedTreeNode}
            />
          </div>

          {selectedTreeNode && (
            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-slate-500">Selected Node Majority:</span>
                <CategoryLabel category={selectedTreeNode.predictedClass} />
              </div>
              <div className="flex flex-wrap gap-3 font-mono tabular-nums text-slate-600">
                {CATEGORIES.map((cat) => (
                  <span key={cat}>
                    {cat}: {selectedTreeNode.classCounts[cat] || 0}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Confusion Matrix + Correlation Matrix */}
        <section className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                Test Confusion Matrix
              </h2>
              <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
                <button
                  type="button"
                  onClick={() => setCmModel('forest')}
                  className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer transition-colors ${
                    cmModel === 'forest'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Random Forest
                </button>
                <button
                  type="button"
                  onClick={() => setCmModel('tree')}
                  className={`px-2.5 py-1 text-xs font-medium rounded cursor-pointer transition-colors ${
                    cmModel === 'tree'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Decision Tree
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="text-slate-500">
                    <th className="py-1.5 px-2 text-left font-medium">Actual \ Pred</th>
                    <th className="py-1.5 px-2 text-center font-medium">Exc</th>
                    <th className="py-1.5 px-2 text-center font-medium">Good</th>
                    <th className="py-1.5 px-2 text-center font-medium">Avg</th>
                    <th className="py-1.5 px-2 text-center font-medium">Needs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                  {CATEGORIES.map((cat, i) => (
                    <tr key={cat}>
                      <td className="py-2 px-2 font-sans font-medium text-slate-700 whitespace-nowrap">
                        {cat === 'Needs Improvement' ? 'Needs Imp.' : cat}
                      </td>
                      {activeConfusion[i].map((count, j) => (
                        <td
                          key={j}
                          className={`py-2 px-2 text-center border border-slate-100 ${
                            i === j && count > 0
                              ? 'bg-blue-50 text-blue-900 font-semibold'
                              : count > 0
                                ? 'bg-amber-50 text-amber-900'
                                : 'text-slate-400'
                          }`}
                        >
                          {count}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
            <h2 className="text-base font-semibold text-slate-900">
              Pearson Correlation with Final Marks
            </h2>
            <div className="space-y-2">
              {preprocessing.featureStats
                .filter((f) => f.key !== 'finalMarks')
                .map((stat) => (
                  <div
                    key={stat.key}
                    className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-0"
                  >
                    <span className="text-slate-700">{stat.label}</span>
                    <span className="font-mono tabular-nums font-medium text-slate-900">
                      r = {stat.correlationWithFinal.toFixed(3)} · mean {stat.mean}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
