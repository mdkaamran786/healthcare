export type NavTab =
  | 'overview'
  | 'dashboard'
  | 'assessment'
  | 'insights'
  | 'explorer'
  | 'preventive'
  | 'about';

export type DatasetId = 'stroke' | 'diabetes' | 'air_quality' | 'custom';

export type RawValue = string | number | boolean | null | undefined;
export type DataRow = Record<string, RawValue>;

export type ColumnType = 'numeric' | 'binary' | 'categorical';

export interface ColumnProfile {
  name: string;
  label: string;
  type: ColumnType;
  totalCount: number;
  nonNullCount: number;
  missingCount: number;
  missingPct: number;
  uniqueCount: number;
  mean?: number;
  median?: number;
  stdDev?: number;
  min?: number;
  max?: number;
  q25?: number;
  q75?: number;
  topCategories?: Array<{ value: string; count: number; pct: number }>;
}

export interface DatasetMetadata {
  id: DatasetId;
  name: string;
  shortName: string;
  isSample: boolean;
  sourceLabel: string;
  sourceUrlLabel: string;
  description: string;
  defaultTarget: string;
  positiveLabel: string;
  negativeLabel: string;
  keyIndicators: string[];
  limitations: string[];
}

export interface FeatureWeight {
  feature: string;
  label: string;
  weight: number;
  absWeight: number;
  direction: 'positive' | 'negative';
  correlation: number;
}

export interface ConfusionMatrixData {
  tp: number;
  fp: number;
  tn: number;
  fn: number;
}

export interface ModelEvaluation {
  modelName: string;
  trainSize: number;
  testSize: number;
  positivePrevalence: number;
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  specificity: number;
  rocAuc: number;
  confusionMatrix: ConfusionMatrixData;
  featureWeights: FeatureWeight[];
  preprocessingSummary: string[];
}

export interface TrendPoint {
  period: string;
  positiveRate: number;
  primaryMetricAvg: number;
  secondaryMetricAvg: number;
  recordCount: number;
}

export interface GroupComparisonPoint {
  group: string;
  count: number;
  positiveRate: number;
  avgPrimaryIndicator: number;
}

export interface CorrelationPair {
  featureA: string;
  featureB: string;
  r: number;
}

export interface RiskSegmentSummary {
  segment: 'Low' | 'Moderate' | 'Elevated';
  count: number;
  pct: number;
  color: string;
}

export interface GeneratedInsight {
  id: string;
  category: string;
  headline: string;
  detail: string;
  evidenceMetric: string;
}

export interface EncodedFeatureSpec {
  featureName: string;
  sourceColumn: string;
  label: string;
  kind: 'numeric' | 'binary_category';
  categoryValue?: string;
  imputeValue: number;
  mean: number;
  std: number;
  weight: number;
}

export interface DatasetAnalysisResult {
  metadata: DatasetMetadata;
  rows: DataRow[];
  targetColumn: string;
  candidateTargets: string[];
  columns: ColumnProfile[];
  totalRecords: number;
  totalFeatures: number;
  completenessPct: number;
  totalMissingCells: number;
  positiveCount: number;
  positiveRatePct: number;
  primaryMetricLabel: string;
  primaryMetricValue: string;
  secondaryMetricLabel: string;
  secondaryMetricValue: string;
  tertiaryMetricLabel: string;
  tertiaryMetricValue: string;
  riskSegments: RiskSegmentSummary[];
  trends: TrendPoint[];
  trendPrimaryLabel: string;
  trendSecondaryLabel: string;
  ageComparisons: GroupComparisonPoint[];
  lifestylePatterns: Array<{
    factorTitle: string;
    groups: GroupComparisonPoint[];
  }>;
  correlationMatrix: {
    features: string[];
    values: Record<string, Record<string, number>>;
  };
  evaluation: ModelEvaluation;
  insights: GeneratedInsight[];
  encodedSpecs: EncodedFeatureSpec[];
  intercept: number;
}

export interface AssessmentInputContribution {
  featureLabel: string;
  contribution: number;
  direction: 'increases' | 'decreases' | 'neutral';
  inputSummary: string;
}

export interface AssessmentOutput {
  probabilityPct: number;
  tier: 'Lower Relative Association' | 'Moderate Relative Association' | 'Elevated Relative Association';
  contributions: AssessmentInputContribution[];
  limitationsNote: string;
}
