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

export interface SavedPrediction {
  id: string;
  studentName: string;
  createdAt: string;
  prediction: PredictionOutput;
}
