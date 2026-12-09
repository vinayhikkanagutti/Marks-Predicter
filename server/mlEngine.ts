export type PerformanceCategory =
  | 'Excellent'
  | 'Good'
  | 'Average'
  | 'Needs Improvement';

export type FeatureKey =
  | 'attendance'
  | 'previousMarks'
  | 'studyHours'
  | 'assignmentsCompleted'
  | 'participation';

export const FEATURE_KEYS: FeatureKey[] = [
  'attendance',
  'previousMarks',
  'studyHours',
  'assignmentsCompleted',
  'participation',
];

export const FEATURE_LABELS: Record<FeatureKey, string> = {
  attendance: 'Attendance (%)',
  previousMarks: 'Previous Marks',
  studyHours: 'Daily Study Hours',
  assignmentsCompleted: 'Assignments (%)',
  participation: 'Class Participation (%)',
};

export const CATEGORIES: PerformanceCategory[] = [
  'Excellent',
  'Good',
  'Average',
  'Needs Improvement',
];

export interface StudentInput {
  attendance: number;
  previousMarks: number;
  studyHours: number;
  assignmentsCompleted: number;
  participation: number;
}

export interface StudentRecord extends StudentInput {
  id: string;
  name: string;
  finalMarks: number;
  category: PerformanceCategory;
  imputedFields: string[];
}

export interface Hyperparameters {
  testSplitRatio: number;
  treeMaxDepth: number;
  forestTrees: number;
  logisticLearningRate: number;
}

export interface FeatureStat {
  key: FeatureKey | 'finalMarks';
  label: string;
  mean: number;
  median: number;
  std: number;
  min: number;
  max: number;
  correlationWithFinal: number;
}

export interface PreprocessingSummary {
  totalRows: number;
  imputedCells: number;
  droppedRows: number;
  trainCount: number;
  testCount: number;
  categoryDistribution: Record<PerformanceCategory, number>;
  featureStats: FeatureStat[];
  correlationMatrix: number[][];
}

export interface DecisionTreeNode {
  id: string;
  isLeaf: boolean;
  feature?: FeatureKey;
  featureLabel?: string;
  threshold?: number;
  gini: number;
  samples: number;
  classCounts: Record<PerformanceCategory, number>;
  predictedClass: PerformanceCategory;
  left?: DecisionTreeNode;
  right?: DecisionTreeNode;
}

export interface TestPointComparison {
  id: string;
  name: string;
  actualMarks: number;
  predictedMarks: number;
  actualCategory: PerformanceCategory;
  forestCategory: PerformanceCategory;
  treeCategory: PerformanceCategory;
  targetMetActual: boolean;
  targetMetProb: number;
}

export interface ModelMetricsSummary {
  hyperparameters: Hyperparameters;
  trainedAt: string;
  trainSize: number;
  testSize: number;
  linearRegression: {
    r2: number;
    rmse: number;
    mae: number;
    categoryAccuracy: number;
    intercept: number;
    coefficients: Record<FeatureKey, number>;
    standardizedWeights: Record<FeatureKey, number>;
  };
  decisionTree: {
    accuracy: number;
    maxDepth: number;
    nodeCount: number;
    confusionMatrix: number[][];
    tree: DecisionTreeNode;
  };
  randomForest: {
    accuracy: number;
    treeCount: number;
    confusionMatrix: number[][];
    featureImportance: Record<FeatureKey, number>;
  };
  logisticRegression: {
    accuracy: number;
    precision: number;
    recall: number;
    f1Score: number;
    targetThreshold: number;
    confusionMatrix: [[number, number], [number, number]];
    intercept: number;
    weights: Record<FeatureKey, number>;
  };
  testComparisons: TestPointComparison[];
}

export interface PredictionOutput {
  input: StudentInput;
  consensusCategory: PerformanceCategory;
  linearRegression: {
    predictedMarks: number;
    lowerBound: number;
    upperBound: number;
    derivedCategory: PerformanceCategory;
  };
  decisionTree: {
    predictedCategory: PerformanceCategory;
    decisionPath: string[];
    leafConfidence: number;
  };
  randomForest: {
    predictedCategory: PerformanceCategory;
    voteCounts: Record<PerformanceCategory, number>;
    confidence: number;
  };
  logisticRegression: {
    targetMet: boolean;
    probability: number;
    riskLevel: 'Low Risk' | 'Moderate Risk' | 'High Support Priority';
  };
  featureImpacts: Array<{
    key: FeatureKey;
    label: string;
    value: number;
    cohortMean: number;
    marksContribution: number;
  }>;
  recommendations: string[];
}

export function classifyMarks(marks: number): PerformanceCategory {
  if (marks >= 85) return 'Excellent';
  if (marks >= 70) return 'Good';
  if (marks >= 55) return 'Average';
  return 'Needs Improvement';
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round(val: number, decimals = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

function stdDev(values: number[], avg: number): number {
  if (values.length <= 1) return 1;
  const variance =
    values.reduce((acc, v) => acc + Math.pow(v - avg, 2), 0) / values.length;
  return Math.sqrt(variance) || 1;
}

function pearsonCorrelation(xs: number[], ys: number[]): number {
  const n = xs.length;
  if (n < 2) return 0;
  const mx = mean(xs);
  const my = mean(ys);
  let num = 0;
  let dx2 = 0;
  let dy2 = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    num += dx * dy;
    dx2 += dx * dx;
    dy2 += dy * dy;
  }
  const denom = Math.sqrt(dx2 * dy2);
  return denom === 0 ? 0 : num / denom;
}

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseAndPreprocessCsv(csvText: string): {
  records: StudentRecord[];
  imputedCells: number;
  droppedRows: number;
} {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    throw new Error('CSV must include a header row and at least one student record.');
  }

  const header = splitCsvLine(lines[0]).map((h) =>
    h.toLowerCase().replace(/[^a-z0-9_]/g, '')
  );

  const findCol = (aliases: string[]): number => {
    for (const alias of aliases) {
      const idx = header.indexOf(alias);
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const idxId = findCol(['student_id', 'studentid', 'id']);
  const idxName = findCol(['name', 'student_name', 'studentname']);
  const idxAtt = findCol(['attendance', 'attendance_pct', 'attendancepercentage']);
  const idxPrev = findCol(['previous_marks', 'previousmarks', 'prev_marks']);
  const idxStudy = findCol(['study_hours', 'studyhours', 'daily_study_hours']);
  const idxAssign = findCol([
    'assignments_completed',
    'assignmentscompleted',
    'assignments',
  ]);
  const idxPart = findCol([
    'participation',
    'class_participation',
    'classparticipation',
  ]);
  const idxFinal = findCol(['final_marks', 'finalmarks', 'marks', 'exam_marks']);

  if (
    idxAtt === -1 ||
    idxPrev === -1 ||
    idxStudy === -1 ||
    idxAssign === -1 ||
    idxPart === -1 ||
    idxFinal === -1
  ) {
    throw new Error(
      'CSV header must contain attendance, previous_marks, study_hours, assignments_completed, participation, and final_marks columns.'
    );
  }

  interface RawRow {
    id: string;
    name: string;
    attendance: number | null;
    previousMarks: number | null;
    studyHours: number | null;
    assignmentsCompleted: number | null;
    participation: number | null;
    finalMarks: number | null;
  }

  const parseNum = (val: string | undefined, min: number, max: number): number | null => {
    if (!val || val.trim() === '' || val.toLowerCase() === 'na' || val.toLowerCase() === 'null') {
      return null;
    }
    const n = Number(val);
    if (!Number.isFinite(n)) return null;
    return clamp(n, min, max);
  };

  const rawRows: RawRow[] = [];
  let droppedRows = 0;

  for (let i = 1; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i]);
    if (cells.length < 6) {
      droppedRows++;
      continue;
    }
    const finalMarks = parseNum(cells[idxFinal], 0, 100);
    if (finalMarks === null) {
      droppedRows++;
      continue;
    }

    const id = (idxId !== -1 && cells[idxId]) || `STU-${1000 + i}`;
    const name = (idxName !== -1 && cells[idxName]) || `Student ${i}`;

    rawRows.push({
      id: id.slice(0, 32),
      name: name.slice(0, 64),
      attendance: parseNum(cells[idxAtt], 0, 100),
      previousMarks: parseNum(cells[idxPrev], 0, 100),
      studyHours: parseNum(cells[idxStudy], 0, 12),
      assignmentsCompleted: parseNum(cells[idxAssign], 0, 100),
      participation: parseNum(cells[idxPart], 0, 100),
      finalMarks,
    });
  }

  if (rawRows.length < 12) {
    throw new Error('Dataset requires at least 12 valid rows with final_marks.');
  }

  const medians: Record<FeatureKey, number> = {
    attendance: round(median(rawRows.map((r) => r.attendance).filter((v): v is number => v !== null)), 1),
    previousMarks: round(median(rawRows.map((r) => r.previousMarks).filter((v): v is number => v !== null)), 1),
    studyHours: round(median(rawRows.map((r) => r.studyHours).filter((v): v is number => v !== null)), 1),
    assignmentsCompleted: round(median(rawRows.map((r) => r.assignmentsCompleted).filter((v): v is number => v !== null)), 1),
    participation: round(median(rawRows.map((r) => r.participation).filter((v): v is number => v !== null)), 1),
  };

  let imputedCells = 0;
  const records: StudentRecord[] = rawRows.map((r) => {
    const imputedFields: string[] = [];
    const fill = (val: number | null, key: FeatureKey): number => {
      if (val === null) {
        imputedCells++;
        imputedFields.push(key);
        return medians[key];
      }
      return val;
    };

    const attendance = fill(r.attendance, 'attendance');
    const previousMarks = fill(r.previousMarks, 'previousMarks');
    const studyHours = fill(r.studyHours, 'studyHours');
    const assignmentsCompleted = fill(r.assignmentsCompleted, 'assignmentsCompleted');
    const participation = fill(r.participation, 'participation');
    const finalMarks = r.finalMarks!;

    return {
      id: r.id,
      name: r.name,
      attendance,
      previousMarks,
      studyHours,
      assignmentsCompleted,
      participation,
      finalMarks,
      category: classifyMarks(finalMarks),
      imputedFields,
    };
  });

  return { records, imputedCells, droppedRows };
}

function solveLinearSystem(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let maxRow = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(M[row][col]) > Math.abs(M[maxRow][col])) {
        maxRow = row;
      }
    }
    [M[col], M[maxRow]] = [M[maxRow], M[col]];

    const pivot = Math.abs(M[col][col]) < 1e-10 ? 1e-10 : M[col][col];
    for (let j = col; j <= n; j++) {
      M[col][j] /= pivot;
    }

    for (let row = 0; row < n; row++) {
      if (row !== col) {
        const factor = M[row][col];
        for (let j = col; j <= n; j++) {
          M[row][j] -= factor * M[col][j];
        }
      }
    }
  }

  return M.map((row) => row[n]);
}

function trainLinearRegression(train: StudentRecord[]) {
  const cols = FEATURE_KEYS.length + 1;
  const XtX: number[][] = Array.from({ length: cols }, () => Array(cols).fill(0));
  const Xty: number[] = Array(cols).fill(0);

  for (const row of train) {
    const x = [
      1,
      row.attendance,
      row.previousMarks,
      row.studyHours,
      row.assignmentsCompleted,
      row.participation,
    ];
    for (let i = 0; i < cols; i++) {
      Xty[i] += x[i] * row.finalMarks;
      for (let j = 0; j < cols; j++) {
        XtX[i][j] += x[i] * x[j];
      }
    }
  }

  // Mild Ridge regularization on non-intercept terms for numerical stability
  for (let i = 1; i < cols; i++) {
    XtX[i][i] += 0.01;
  }

  const weights = solveLinearSystem(XtX, Xty);

  const coefficients: Record<FeatureKey, number> = {
    attendance: weights[1],
    previousMarks: weights[2],
    studyHours: weights[3],
    assignmentsCompleted: weights[4],
    participation: weights[5],
  };

  const yValues = train.map((r) => r.finalMarks);
  const yStd = stdDev(yValues, mean(yValues));
  const standardizedWeights = {} as Record<FeatureKey, number>;
  for (const key of FEATURE_KEYS) {
    const vals = train.map((r) => r[key]);
    const xStd = stdDev(vals, mean(vals));
    standardizedWeights[key] = round((coefficients[key] * xStd) / yStd, 4);
  }

  const predict = (input: StudentInput): number => {
    const raw =
      weights[0] +
      coefficients.attendance * input.attendance +
      coefficients.previousMarks * input.previousMarks +
      coefficients.studyHours * input.studyHours +
      coefficients.assignmentsCompleted * input.assignmentsCompleted +
      coefficients.participation * input.participation;
    return clamp(raw, 0, 100);
  };

  return {
    intercept: weights[0],
    coefficients,
    standardizedWeights,
    predict,
  };
}

function countCategories(rows: StudentRecord[]): Record<PerformanceCategory, number> {
  const counts: Record<PerformanceCategory, number> = {
    Excellent: 0,
    Good: 0,
    Average: 0,
    'Needs Improvement': 0,
  };
  for (const r of rows) {
    counts[r.category]++;
  }
  return counts;
}

function giniImpurity(counts: Record<PerformanceCategory, number>, total: number): number {
  if (total === 0) return 0;
  let sumSq = 0;
  for (const cat of CATEGORIES) {
    const p = counts[cat] / total;
    sumSq += p * p;
  }
  return 1 - sumSq;
}

function majorityClass(counts: Record<PerformanceCategory, number>): PerformanceCategory {
  let bestCat: PerformanceCategory = 'Average';
  let bestCount = -1;
  for (const cat of CATEGORIES) {
    if (counts[cat] > bestCount) {
      bestCount = counts[cat];
      bestCat = cat;
    }
  }
  return bestCat;
}

interface InternalTreeResult {
  root: DecisionTreeNode;
  nodeCount: number;
  giniImportances: Record<FeatureKey, number>;
}

function buildCartTree(
  rows: StudentRecord[],
  maxDepth: number,
  featureSubsetCount: number | null,
  rng: () => number
): InternalTreeResult {
  let nextNodeId = 1;
  let nodeCount = 0;
  const giniImportances: Record<FeatureKey, number> = {
    attendance: 0,
    previousMarks: 0,
    studyHours: 0,
    assignmentsCompleted: 0,
    participation: 0,
  };

  const build = (subset: StudentRecord[], depth: number): DecisionTreeNode => {
    const id = `node-${nextNodeId++}`;
    nodeCount++;
    const counts = countCategories(subset);
    const total = subset.length;
    const gini = round(giniImpurity(counts, total), 4);
    const pred = majorityClass(counts);

    if (depth >= maxDepth || total < 4 || gini === 0) {
      return {
        id,
        isLeaf: true,
        gini,
        samples: total,
        classCounts: counts,
        predictedClass: pred,
      };
    }

    let candidateFeatures = [...FEATURE_KEYS];
    if (featureSubsetCount && featureSubsetCount < FEATURE_KEYS.length) {
      for (let i = candidateFeatures.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [candidateFeatures[i], candidateFeatures[j]] = [
          candidateFeatures[j],
          candidateFeatures[i],
        ];
      }
      candidateFeatures = candidateFeatures.slice(0, featureSubsetCount);
    }

    let bestGain = 0;
    let bestFeature: FeatureKey | null = null;
    let bestThreshold = 0;
    let bestLeft: StudentRecord[] = [];
    let bestRight: StudentRecord[] = [];

    for (const feature of candidateFeatures) {
      const sorted = [...subset].sort((a, b) => a[feature] - b[feature]);
      for (let i = 0; i < sorted.length - 1; i++) {
        if (sorted[i][feature] === sorted[i + 1][feature]) continue;
        const threshold = (sorted[i][feature] + sorted[i + 1][feature]) / 2;
        const left = sorted.slice(0, i + 1);
        const right = sorted.slice(i + 1);
        if (left.length < 2 || right.length < 2) continue;

        const gLeft = giniImpurity(countCategories(left), left.length);
        const gRight = giniImpurity(countCategories(right), right.length);
        const weightedGini =
          (left.length / total) * gLeft + (right.length / total) * gRight;
        const gain = gini - weightedGini;

        if (gain > bestGain) {
          bestGain = gain;
          bestFeature = feature;
          bestThreshold = threshold;
          bestLeft = left;
          bestRight = right;
        }
      }
    }

    if (!bestFeature || bestGain <= 0.001) {
      return {
        id,
        isLeaf: true,
        gini,
        samples: total,
        classCounts: counts,
        predictedClass: pred,
      };
    }

    giniImportances[bestFeature] += bestGain * total;

    return {
      id,
      isLeaf: false,
      feature: bestFeature,
      featureLabel: FEATURE_LABELS[bestFeature],
      threshold: round(bestThreshold, 2),
      gini,
      samples: total,
      classCounts: counts,
      predictedClass: pred,
      left: build(bestLeft, depth + 1),
      right: build(bestRight, depth + 1),
    };
  };

  const root = build(rows, 0);
  return { root, nodeCount, giniImportances };
}

function predictTree(
  node: DecisionTreeNode,
  input: StudentInput
): { category: PerformanceCategory; path: string[]; leafConfidence: number } {
  const path: string[] = [];
  let curr = node;
  while (!curr.isLeaf && curr.feature && curr.threshold !== undefined && curr.left && curr.right) {
    const val = input[curr.feature];
    const label = curr.featureLabel ?? curr.feature;
    if (val <= curr.threshold) {
      path.push(`${label} (${val}) <= ${curr.threshold}`);
      curr = curr.left;
    } else {
      path.push(`${label} (${val}) > ${curr.threshold}`);
      curr = curr.right;
    }
  }
  const leafVotes = curr.classCounts[curr.predictedClass] || 0;
  const leafConfidence = curr.samples > 0 ? round((leafVotes / curr.samples) * 100, 1) : 100;
  return { category: curr.predictedClass, path, leafConfidence };
}

function trainRandomForest(
  train: StudentRecord[],
  numTrees: number,
  maxDepth: number,
  rng: () => number
) {
  const trees: DecisionTreeNode[] = [];
  const totalImportances: Record<FeatureKey, number> = {
    attendance: 0,
    previousMarks: 0,
    studyHours: 0,
    assignmentsCompleted: 0,
    participation: 0,
  };

  for (let t = 0; t < numTrees; t++) {
    const bootstrap: StudentRecord[] = [];
    for (let i = 0; i < train.length; i++) {
      const idx = Math.floor(rng() * train.length);
      bootstrap.push(train[idx]);
    }
    const { root, giniImportances } = buildCartTree(bootstrap, maxDepth, 3, rng);
    trees.push(root);
    for (const f of FEATURE_KEYS) {
      totalImportances[f] += giniImportances[f];
    }
  }

  const impSum = FEATURE_KEYS.reduce((s, f) => s + totalImportances[f], 0) || 1;
  const featureImportance = {} as Record<FeatureKey, number>;
  for (const f of FEATURE_KEYS) {
    featureImportance[f] = round((totalImportances[f] / impSum) * 100, 1);
  }

  const predict = (input: StudentInput) => {
    const voteCounts: Record<PerformanceCategory, number> = {
      Excellent: 0,
      Good: 0,
      Average: 0,
      'Needs Improvement': 0,
    };
    for (const tree of trees) {
      const { category } = predictTree(tree, input);
      voteCounts[category]++;
    }
    const winner = majorityClass(voteCounts);
    const confidence = round((voteCounts[winner] / trees.length) * 100, 1);
    return {
      predictedCategory: winner,
      voteCounts,
      confidence,
    };
  };

  return { trees, featureImportance, predict };
}

function trainLogisticRegression(
  train: StudentRecord[],
  learningRate: number,
  targetThreshold = 60
) {
  const means = {} as Record<FeatureKey, number>;
  const stds = {} as Record<FeatureKey, number>;

  for (const key of FEATURE_KEYS) {
    const vals = train.map((r) => r[key]);
    means[key] = mean(vals);
    stds[key] = stdDev(vals, means[key]);
  }

  const standardize = (input: StudentInput): number[] =>
    FEATURE_KEYS.map((key) => (input[key] - means[key]) / stds[key]);

  let bias = 0;
  const weights = [0, 0, 0, 0, 0];
  const epochs = 450;
  const l2 = 0.01;
  const n = train.length;

  for (let epoch = 0; epoch < epochs; epoch++) {
    let gradBias = 0;
    const gradW = [0, 0, 0, 0, 0];

    for (const row of train) {
      const x = standardize(row);
      const y = row.finalMarks >= targetThreshold ? 1 : 0;
      let z = bias;
      for (let j = 0; j < 5; j++) z += weights[j] * x[j];
      const p = 1 / (1 + Math.exp(-clamp(z, -20, 20)));
      const err = p - y;
      gradBias += err;
      for (let j = 0; j < 5; j++) {
        gradW[j] += err * x[j];
      }
    }

    bias -= learningRate * (gradBias / n);
    for (let j = 0; j < 5; j++) {
      weights[j] -= learningRate * (gradW[j] / n + l2 * weights[j]);
    }
  }

  const namedWeights: Record<FeatureKey, number> = {
    attendance: round(weights[0], 3),
    previousMarks: round(weights[1], 3),
    studyHours: round(weights[2], 3),
    assignmentsCompleted: round(weights[3], 3),
    participation: round(weights[4], 3),
  };

  const predictProbability = (input: StudentInput): number => {
    const x = standardize(input);
    let z = bias;
    for (let j = 0; j < 5; j++) z += weights[j] * x[j];
    return 1 / (1 + Math.exp(-clamp(z, -20, 20)));
  };

  return {
    intercept: round(bias, 3),
    weights: namedWeights,
    targetThreshold,
    predictProbability,
  };
}

function buildConfusionMatrix(
  pairs: Array<{ actual: PerformanceCategory; predicted: PerformanceCategory }>
): number[][] {
  const matrix = Array.from({ length: 4 }, () => Array(4).fill(0));
  for (const { actual, predicted } of pairs) {
    const i = CATEGORIES.indexOf(actual);
    const j = CATEGORIES.indexOf(predicted);
    if (i !== -1 && j !== -1) matrix[i][j]++;
  }
  return matrix;
}

export class StudentPerformanceMLPipeline {
  public records: StudentRecord[] = [];
  public preprocessing!: PreprocessingSummary;
  public metrics!: ModelMetricsSummary;

  private lrModel!: ReturnType<typeof trainLinearRegression>;
  private dtRoot!: DecisionTreeNode;
  private rfModel!: ReturnType<typeof trainRandomForest>;
  private logModel!: ReturnType<typeof trainLogisticRegression>;
  private featureMeans!: Record<FeatureKey, number>;

  constructor(csvText: string, hyperparams?: Partial<Hyperparameters>) {
    this.loadAndTrain(csvText, hyperparams);
  }

  public loadAndTrain(csvText: string, partialParams?: Partial<Hyperparameters>) {
    const params: Hyperparameters = {
      testSplitRatio: clamp(partialParams?.testSplitRatio ?? 0.2, 0.1, 0.4),
      treeMaxDepth: Math.round(clamp(partialParams?.treeMaxDepth ?? 4, 2, 6)),
      forestTrees: Math.round(clamp(partialParams?.forestTrees ?? 25, 5, 60)),
      logisticLearningRate: clamp(partialParams?.logisticLearningRate ?? 0.25, 0.05, 1.0),
    };

    const { records, imputedCells, droppedRows } = parseAndPreprocessCsv(csvText);
    this.records = records;

    // Deterministic seeded shuffle for reproducible train/test split
    const rng = createRng(42);
    const shuffled = [...records];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    const testCount = Math.max(4, Math.round(shuffled.length * params.testSplitRatio));
    const testSet = shuffled.slice(0, testCount);
    const trainSet = shuffled.slice(testCount);

    // Feature statistics & correlations across full cleaned dataset
    const allKeys: Array<FeatureKey | 'finalMarks'> = [...FEATURE_KEYS, 'finalMarks'];
    const finalVals = records.map((r) => r.finalMarks);

    const featureStats: FeatureStat[] = allKeys.map((key) => {
      const vals = records.map((r) => r[key]);
      const avg = mean(vals);
      return {
        key,
        label: key === 'finalMarks' ? 'Final Marks' : FEATURE_LABELS[key],
        mean: round(avg, 2),
        median: round(median(vals), 2),
        std: round(stdDev(vals, avg), 2),
        min: round(Math.min(...vals), 1),
        max: round(Math.max(...vals), 1),
        correlationWithFinal: round(pearsonCorrelation(vals, finalVals), 3),
      };
    });

    const correlationMatrix: number[][] = allKeys.map((k1) =>
      allKeys.map((k2) =>
        round(
          pearsonCorrelation(
            records.map((r) => r[k1]),
            records.map((r) => r[k2])
          ),
          3
        )
      )
    );

    this.featureMeans = {
      attendance: featureStats[0].mean,
      previousMarks: featureStats[1].mean,
      studyHours: featureStats[2].mean,
      assignmentsCompleted: featureStats[3].mean,
      participation: featureStats[4].mean,
    };

    this.preprocessing = {
      totalRows: records.length,
      imputedCells,
      droppedRows,
      trainCount: trainSet.length,
      testCount: testSet.length,
      categoryDistribution: countCategories(records),
      featureStats,
      correlationMatrix,
    };

    // Train all 4 ML models on trainSet
    this.lrModel = trainLinearRegression(trainSet);
    const dtRes = buildCartTree(trainSet, params.treeMaxDepth, null, createRng(101));
    this.dtRoot = dtRes.root;
    this.rfModel = trainRandomForest(
      trainSet,
      params.forestTrees,
      params.treeMaxDepth,
      createRng(2026)
    );
    this.logModel = trainLogisticRegression(trainSet, params.logisticLearningRate, 60);

    // Evaluate all 4 models on held-out testSet
    const actualMarks = testSet.map((r) => r.finalMarks);
    const meanActual = mean(actualMarks);
    let ssRes = 0;
    let ssTot = 0;
    let absErr = 0;
    let lrCatCorrect = 0;
    let dtCorrect = 0;
    let rfCorrect = 0;

    const dtPairs: Array<{ actual: PerformanceCategory; predicted: PerformanceCategory }> = [];
    const rfPairs: Array<{ actual: PerformanceCategory; predicted: PerformanceCategory }> = [];

    let tp = 0;
    let fp = 0;
    let tn = 0;
    let fn = 0;

    const testComparisons: TestPointComparison[] = testSet.map((row) => {
      const predMarks = this.lrModel.predict(row);
      const err = row.finalMarks - predMarks;
      ssRes += err * err;
      ssTot += Math.pow(row.finalMarks - meanActual, 2);
      absErr += Math.abs(err);

      if (classifyMarks(predMarks) === row.category) lrCatCorrect++;

      const dtPred = predictTree(this.dtRoot, row).category;
      if (dtPred === row.category) dtCorrect++;
      dtPairs.push({ actual: row.category, predicted: dtPred });

      const rfPred = this.rfModel.predict(row).predictedCategory;
      if (rfPred === row.category) rfCorrect++;
      rfPairs.push({ actual: row.category, predicted: rfPred });

      const targetActual = row.finalMarks >= 60;
      const prob = this.logModel.predictProbability(row);
      const targetPred = prob >= 0.5;
      if (targetActual && targetPred) tp++;
      else if (!targetActual && targetPred) fp++;
      else if (!targetActual && !targetPred) tn++;
      else fn++;

      return {
        id: row.id,
        name: row.name,
        actualMarks: round(row.finalMarks, 1),
        predictedMarks: round(predMarks, 1),
        actualCategory: row.category,
        forestCategory: rfPred,
        treeCategory: dtPred,
        targetMetActual: targetActual,
        targetMetProb: round(prob * 100, 1),
      };
    });

    const rmse = Math.sqrt(ssRes / testSet.length);
    const mae = absErr / testSet.length;
    const r2 = ssTot === 0 ? 1 : 1 - ssRes / ssTot;

    const logAcc = (tp + tn) / testSet.length;
    const precision = tp + fp === 0 ? 1 : tp / (tp + fp);
    const recall = tp + fn === 0 ? 1 : tp / (tp + fn);
    const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);

    this.metrics = {
      hyperparameters: params,
      trainedAt: new Date().toISOString(),
      trainSize: trainSet.length,
      testSize: testSet.length,
      linearRegression: {
        r2: round(r2, 4),
        rmse: round(rmse, 2),
        mae: round(mae, 2),
        categoryAccuracy: round((lrCatCorrect / testSet.length) * 100, 1),
        intercept: round(this.lrModel.intercept, 3),
        coefficients: {
          attendance: round(this.lrModel.coefficients.attendance, 4),
          previousMarks: round(this.lrModel.coefficients.previousMarks, 4),
          studyHours: round(this.lrModel.coefficients.studyHours, 4),
          assignmentsCompleted: round(this.lrModel.coefficients.assignmentsCompleted, 4),
          participation: round(this.lrModel.coefficients.participation, 4),
        },
        standardizedWeights: this.lrModel.standardizedWeights,
      },
      decisionTree: {
        accuracy: round((dtCorrect / testSet.length) * 100, 1),
        maxDepth: params.treeMaxDepth,
        nodeCount: dtRes.nodeCount,
        confusionMatrix: buildConfusionMatrix(dtPairs),
        tree: this.dtRoot,
      },
      randomForest: {
        accuracy: round((rfCorrect / testSet.length) * 100, 1),
        treeCount: params.forestTrees,
        confusionMatrix: buildConfusionMatrix(rfPairs),
        featureImportance: this.rfModel.featureImportance,
      },
      logisticRegression: {
        accuracy: round(logAcc * 100, 1),
        precision: round(precision * 100, 1),
        recall: round(recall * 100, 1),
        f1Score: round(f1 * 100, 1),
        targetThreshold: 60,
        confusionMatrix: [
          [tp, fn],
          [fp, tn],
        ],
        intercept: this.logModel.intercept,
        weights: this.logModel.weights,
      },
      testComparisons,
    };
  }

  public predict(rawInput: StudentInput): PredictionOutput {
    const input: StudentInput = {
      attendance: clamp(rawInput.attendance, 0, 100),
      previousMarks: clamp(rawInput.previousMarks, 0, 100),
      studyHours: clamp(rawInput.studyHours, 0, 12),
      assignmentsCompleted: clamp(rawInput.assignmentsCompleted, 0, 100),
      participation: clamp(rawInput.participation, 0, 100),
    };

    const lrMarks = round(this.lrModel.predict(input), 1);
    const interval = Math.max(2.0, round(this.metrics.linearRegression.rmse * 1.65, 1));
    const lrCat = classifyMarks(lrMarks);

    const dtResult = predictTree(this.dtRoot, input);
    const rfResult = this.rfModel.predict(input);
    const prob = this.logModel.predictProbability(input);
    const targetMet = prob >= 0.5;
    const probPct = round(prob * 100, 1);

    let riskLevel: 'Low Risk' | 'Moderate Risk' | 'High Support Priority' = 'Low Risk';
    if (probPct < 50 || lrMarks < 55) riskLevel = 'High Support Priority';
    else if (probPct < 80 || lrMarks < 70) riskLevel = 'Moderate Risk';

    const featureImpacts = FEATURE_KEYS.map((key) => {
      const coeff = this.lrModel.coefficients[key];
      const cohortMean = this.featureMeans[key];
      const contribution = round((input[key] - cohortMean) * coeff, 2);
      return {
        key,
        label: FEATURE_LABELS[key],
        value: input[key],
        cohortMean,
        marksContribution: contribution,
      };
    }).sort((a, b) => Math.abs(b.marksContribution) - Math.abs(a.marksContribution));

    const recommendations: string[] = [];
    if (input.attendance < 75) {
      recommendations.push(
        `Attendance (${input.attendance}%) is below the 75% benchmark; schedule a check-in to address class absences.`
      );
    }
    if (input.assignmentsCompleted < 75) {
      recommendations.push(
        `Assignment completion (${input.assignmentsCompleted}%) is trailing; assign structured milestone checkpoints.`
      );
    }
    if (input.studyHours < 2.2) {
      recommendations.push(
        `Daily study time (${input.studyHours} hrs/day) is low; recommend a guided 2.5–3.0 hr/day study schedule.`
      );
    }
    if (input.previousMarks < 60) {
      recommendations.push(
        `Previous marks (${input.previousMarks}) indicate foundational gaps; pair with peer tutoring or remedial practice.`
      );
    }
    if (input.participation < 65) {
      recommendations.push(
        `Class participation (${input.participation}%) can be lifted through small-group discussion prompts.`
      );
    }
    if (recommendations.length === 0) {
      recommendations.push(
        'Academic indicators are strong across all five features; consider enrichment challenges or peer-mentoring.'
      );
    }

    return {
      input,
      consensusCategory: rfResult.predictedCategory,
      linearRegression: {
        predictedMarks: lrMarks,
        lowerBound: round(Math.max(0, lrMarks - interval), 1),
        upperBound: round(Math.min(100, lrMarks + interval), 1),
        derivedCategory: lrCat,
      },
      decisionTree: {
        predictedCategory: dtResult.category,
        decisionPath: dtResult.path,
        leafConfidence: dtResult.leafConfidence,
      },
      randomForest: rfResult,
      logisticRegression: {
        targetMet,
        probability: probPct,
        riskLevel,
      },
      featureImpacts,
      recommendations,
    };
  }
}
