import {
  AssessmentInputContribution,
  AssessmentOutput,
  ColumnProfile,
  ColumnType,
  DataRow,
  DatasetAnalysisResult,
  DatasetMetadata,
  EncodedFeatureSpec,
  FeatureWeight,
  GeneratedInsight,
  GroupComparisonPoint,
  RawValue,
  RiskSegmentSummary,
  TrendPoint,
} from '../types/analytics';

const MISSING_TOKENS = new Set(['', 'na', 'n/a', 'null', 'nan', 'none', '?', 'undefined']);
const MONTH_ORDER = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

export function isMissingValue(val: RawValue): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === 'number') return Number.isNaN(val);
  if (typeof val === 'string') return MISSING_TOKENS.has(val.trim().toLowerCase());
  return false;
}

export function formatColumnLabel(col: string): string {
  return col
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\bBmi\b/g, 'BMI')
    .replace(/\bAqi\b/g, 'AQI')
    .replace(/\bPm25\b/g, 'PM2.5')
    .replace(/\bPm10\b/g, 'PM10')
    .replace(/\bNo2\b/g, 'NO2')
    .replace(/\bO3\b/g, 'O3')
    .replace(/\bBp\b/g, 'BP')
    .replace(/\bId\b/g, 'ID');
}

function toNumeric(val: RawValue): number | null {
  if (isMissingValue(val)) return null;
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (typeof val === 'boolean') return val ? 1 : 0;
  const cleaned = String(val).trim();
  if (cleaned === '') return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function toBinaryTarget(val: RawValue): number | null {
  if (isMissingValue(val)) return null;
  if (typeof val === 'number') {
    if (val === 0 || val === 1) return val;
    return val > 0 ? 1 : 0;
  }
  if (typeof val === 'boolean') return val ? 1 : 0;
  const s = String(val).trim().toLowerCase();
  if (['1', 'true', 'yes', 'y', 'high', 'positive', 'stroke', 'diabetes', 'present'].includes(s)) return 1;
  if (['0', 'false', 'no', 'n', 'low', 'negative', 'normal', 'absent', 'none'].includes(s)) return 0;
  const n = Number(s);
  if (!Number.isNaN(n)) return n > 0 ? 1 : 0;
  return null;
}

function computeMedian(sorted: number[]): number {
  if (sorted.length === 0) return 0;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function computeQuantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

export function profileColumns(rows: DataRow[]): ColumnProfile[] {
  if (rows.length === 0) return [];
  const colNames = Object.keys(rows[0]);

  return colNames.map((name) => {
    const totalCount = rows.length;
    const nonNullRaw: RawValue[] = [];
    let missingCount = 0;

    for (const row of rows) {
      const val = row[name];
      if (isMissingValue(val)) {
        missingCount++;
      } else {
        nonNullRaw.push(val);
      }
    }

    const numericVals: number[] = [];
    for (const v of nonNullRaw) {
      const num = toNumeric(v);
      if (num !== null) numericVals.push(num);
    }

    const isMostlyNumeric = nonNullRaw.length > 0 && numericVals.length / nonNullRaw.length >= 0.9;
    const uniqueStrs = new Set(nonNullRaw.map((v) => String(v).trim()));

    let type: ColumnType = 'categorical';
    if (isMostlyNumeric) {
      const uniqueNums = new Set(numericVals);
      if (uniqueNums.size <= 2 && [...uniqueNums].every((n) => n === 0 || n === 1)) {
        type = 'binary';
      } else {
        type = 'numeric';
      }
    } else if (uniqueStrs.size === 2) {
      type = 'binary';
    }

    const base: ColumnProfile = {
      name,
      label: formatColumnLabel(name),
      type,
      totalCount,
      nonNullCount: nonNullRaw.length,
      missingCount,
      missingPct: totalCount > 0 ? Number(((missingCount / totalCount) * 100).toFixed(1)) : 0,
      uniqueCount: uniqueStrs.size,
    };

    if (type === 'numeric' || type === 'binary') {
      const sorted = [...numericVals].sort((a, b) => a - b);
      const sum = sorted.reduce((acc, n) => acc + n, 0);
      const mean = sorted.length > 0 ? sum / sorted.length : 0;
      const variance =
        sorted.length > 1
          ? sorted.reduce((acc, n) => acc + (n - mean) ** 2, 0) / (sorted.length - 1)
          : 0;
      base.mean = Number(mean.toFixed(2));
      base.median = Number(computeMedian(sorted).toFixed(2));
      base.stdDev = Number(Math.sqrt(variance).toFixed(2));
      base.min = sorted.length > 0 ? Number(sorted[0].toFixed(2)) : 0;
      base.max = sorted.length > 0 ? Number(sorted[sorted.length - 1].toFixed(2)) : 0;
      base.q25 = Number(computeQuantile(sorted, 0.25).toFixed(2));
      base.q75 = Number(computeQuantile(sorted, 0.75).toFixed(2));
    }

    if (type === 'categorical' || type === 'binary') {
      const counts = new Map<string, number>();
      for (const v of nonNullRaw) {
        const key = String(v).trim();
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      base.topCategories = [...counts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([value, count]) => ({
          value,
          count,
          pct: nonNullRaw.length > 0 ? Number(((count / nonNullRaw.length) * 100).toFixed(1)) : 0,
        }));
    }

    return base;
  });
}

export function detectCandidateTargets(columns: ColumnProfile[]): string[] {
  const binaryCols = columns.filter((c) => c.type === 'binary' && !isIdentifierColumn(c.name));
  const priorityNames = ['stroke', 'diabetes_risk', 'diabetes', 'health_impact_high', 'outcome', 'target', 'label', 'risk'];
  const prioritized = binaryCols.sort((a, b) => {
    const idxA = priorityNames.findIndex((p) => a.name.toLowerCase().includes(p));
    const idxB = priorityNames.findIndex((p) => b.name.toLowerCase().includes(p));
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return 0;
  });

  if (prioritized.length > 0) {
    return prioritized.map((c) => c.name);
  }
  // Fallback to last numeric column if no binary columns exist
  const nonIdNumeric = columns.filter((c) => c.type === 'numeric' && !isIdentifierColumn(c.name));
  return nonIdNumeric.length > 0 ? [nonIdNumeric[nonIdNumeric.length - 1].name] : [];
}

function isIdentifierColumn(name: string): boolean {
  const lower = name.toLowerCase();
  return lower === 'id' || lower.endsWith('_id') || lower === 'index' || lower === 'record_id';
}

function isPeriodColumn(name: string): boolean {
  const lower = name.toLowerCase();
  return lower === 'month' || lower === 'date' || lower === 'period' || lower === 'year';
}

function pearsonCorrelation(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length);
  if (n < 3) return 0;
  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < n; i++) {
    sumX += xs[i];
    sumY += ys[i];
  }
  const meanX = sumX / n;
  const meanY = sumY / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const denom = Math.sqrt(denX * denY);
  if (denom < 1e-12) return 0;
  return Number(Math.max(-1, Math.min(1, num / denom)).toFixed(3));
}

function computeRocAuc(yTrue: number[], yScores: number[]): number {
  const pairs = yTrue.map((y, i) => ({ y, s: yScores[i] })).sort((a, b) => b.s - a.s);
  const totalPos = yTrue.filter((y) => y === 1).length;
  const totalNeg = yTrue.length - totalPos;
  if (totalPos === 0 || totalNeg === 0) return 0.5;

  let tp = 0;
  let fp = 0;
  let prevTpr = 0;
  let prevFpr = 0;
  let auc = 0;

  for (let i = 0; i < pairs.length; i++) {
    if (pairs[i].y === 1) tp++;
    else fp++;

    const tpr = tp / totalPos;
    const fpr = fp / totalNeg;
    auc += ((fpr - prevFpr) * (tpr + prevTpr)) / 2;
    prevTpr = tpr;
    prevFpr = fpr;
  }
  return Number(Math.max(0, Math.min(1, auc)).toFixed(3));
}

function sigmoid(z: number): number {
  const clamped = Math.max(-25, Math.min(25, z));
  return 1 / (1 + Math.exp(-clamped));
}

export function analyzeDataset(
  rows: DataRow[],
  metadata: DatasetMetadata,
  overrideTarget?: string
): DatasetAnalysisResult {
  const columns = profileColumns(rows);
  const candidateTargets = detectCandidateTargets(columns);
  const targetColumn =
    overrideTarget && columns.some((c) => c.name === overrideTarget)
      ? overrideTarget
      : columns.some((c) => c.name === metadata.defaultTarget)
        ? metadata.defaultTarget
        : candidateTargets[0] ?? columns[columns.length - 1]?.name ?? '';

  const totalRecords = rows.length;
  const totalFeatures = columns.length;
  const totalCells = totalRecords * Math.max(1, totalFeatures);
  const totalMissingCells = columns.reduce((acc, c) => acc + c.missingCount, 0);
  const completenessPct = totalCells > 0 ? Number((((totalCells - totalMissingCells) / totalCells) * 100).toFixed(1)) : 100;

  // Build clean target vector (if continuous numeric target, threshold at median)
  const targetColProfile = columns.find((c) => c.name === targetColumn);
  const targetThreshold = targetColProfile?.median ?? 0.5;

  const validIndices: number[] = [];
  const yAll: number[] = [];
  for (let i = 0; i < rows.length; i++) {
    const raw = rows[i][targetColumn];
    if (targetColProfile?.type === 'numeric') {
      const n = toNumeric(raw);
      if (n !== null) {
        validIndices.push(i);
        yAll.push(n > targetThreshold ? 1 : 0);
      }
    } else {
      const b = toBinaryTarget(raw);
      if (b !== null) {
        validIndices.push(i);
        yAll.push(b);
      }
    }
  }

  const positiveCount = yAll.filter((y) => y === 1).length;
  const positiveRatePct = yAll.length > 0 ? Number(((positiveCount / yAll.length) * 100).toFixed(1)) : 0;

  // Prepare feature encoding specs from usable columns (exclude id, period, target)
  const usableCols = columns.filter(
    (c) => c.name !== targetColumn && !isIdentifierColumn(c.name) && !isPeriodColumn(c.name)
  );

  // Stratified deterministic 80/20 split
  const posIdx = validIndices.map((_, idx) => idx).filter((idx) => yAll[idx] === 1);
  const negIdx = validIndices.map((_, idx) => idx).filter((idx) => yAll[idx] === 0);

  const trainIndices: number[] = [];
  const testIndices: number[] = [];
  posIdx.forEach((idx, i) => (i % 5 === 4 ? testIndices.push(idx) : trainIndices.push(idx)));
  negIdx.forEach((idx, i) => (i % 5 === 4 ? testIndices.push(idx) : trainIndices.push(idx)));

  // Build raw feature specs (numeric + binary + top categoricals)
  interface RawFeatureDraft {
    featureName: string;
    sourceColumn: string;
    label: string;
    kind: 'numeric' | 'binary_category';
    categoryValue?: string;
    extract: (row: DataRow) => number | null;
  }

  const drafts: RawFeatureDraft[] = [];
  for (const col of usableCols) {
    if (col.type === 'numeric') {
      drafts.push({
        featureName: col.name,
        sourceColumn: col.name,
        label: col.label,
        kind: 'numeric',
        extract: (r) => toNumeric(r[col.name]),
      });
    } else if (col.type === 'binary') {
      const topCat = col.topCategories?.[0]?.value;
      drafts.push({
        featureName: col.name,
        sourceColumn: col.name,
        label: col.label,
        kind: 'numeric',
        extract: (r) => {
          const b = toBinaryTarget(r[col.name]);
          if (b !== null) return b;
          const v = r[col.name];
          if (isMissingValue(v)) return null;
          return String(v).trim() === topCat ? 1 : 0;
        },
      });
    } else if (col.type === 'categorical' && col.topCategories && col.topCategories.length > 1) {
      // One-hot top 3 categories (excluding lowest-frequency reference category)
      const cats = col.topCategories.slice(0, Math.min(3, col.topCategories.length - 1));
      for (const cat of cats) {
        drafts.push({
          featureName: `${col.name}__${cat.value}`,
          sourceColumn: col.name,
          label: `${col.label}: ${cat.value}`,
          kind: 'binary_category',
          categoryValue: cat.value,
          extract: (r) => {
            const v = r[col.name];
            if (isMissingValue(v)) return null;
            return String(v).trim() === cat.value ? 1 : 0;
          },
        });
      }
    }
  }

  // Fit imputation (median on train) & standardization (mean/std on train)
  const specs: EncodedFeatureSpec[] = drafts.map((d) => {
    const trainVals: number[] = [];
    for (const idx of trainIndices) {
      const row = rows[validIndices[idx]];
      const val = d.extract(row);
      if (val !== null) trainVals.push(val);
    }
    const sorted = [...trainVals].sort((a, b) => a - b);
    const imputeValue = sorted.length > 0 ? computeMedian(sorted) : 0;

    const imputedTrain = trainIndices.map((idx) => {
      const v = d.extract(rows[validIndices[idx]]);
      return v === null ? imputeValue : v;
    });

    const mean =
      imputedTrain.length > 0 ? imputedTrain.reduce((a, b) => a + b, 0) / imputedTrain.length : 0;
    const variance =
      imputedTrain.length > 1
        ? imputedTrain.reduce((a, b) => a + (b - mean) ** 2, 0) / imputedTrain.length
        : 1;
    const std = Math.sqrt(variance) > 1e-6 ? Math.sqrt(variance) : 1;

    return {
      featureName: d.featureName,
      sourceColumn: d.sourceColumn,
      label: d.label,
      kind: d.kind,
      categoryValue: d.categoryValue,
      imputeValue,
      mean,
      std,
      weight: 0,
    };
  });

  // Build standardized X matrix for all valid rows
  const buildVector = (row: DataRow): number[] =>
    drafts.map((d, j) => {
      const raw = d.extract(row);
      const val = raw === null ? specs[j].imputeValue : raw;
      return (val - specs[j].mean) / specs[j].std;
    });

  const XAll = validIndices.map((rowIdx) => buildVector(rows[rowIdx]));

  // Train L2-regularized Logistic Regression on trainIndices
  const numFeatures = specs.length;
  const weights = new Array(numFeatures).fill(0);
  let bias = 0;

  if (numFeatures > 0 && trainIndices.length > 0) {
    const trainPos = trainIndices.filter((i) => yAll[i] === 1).length;
    const trainNeg = trainIndices.length - trainPos;
    const posWeight = trainPos > 0 ? Math.min(4.0, trainNeg / trainPos) : 1.0;

    const lr = 0.14;
    const l2 = 0.015;
    const epochs = 360;

    for (let epoch = 0; epoch < epochs; epoch++) {
      const gradW = new Array(numFeatures).fill(0);
      let gradB = 0;
      let weightSum = 0;

      for (const idx of trainIndices) {
        const x = XAll[idx];
        const y = yAll[idx];
        let z = bias;
        for (let j = 0; j < numFeatures; j++) {
          z += weights[j] * x[j];
        }
        const pred = sigmoid(z);
        const sampleWeight = y === 1 ? posWeight : 1.0;
        const err = (pred - y) * sampleWeight;
        gradB += err;
        for (let j = 0; j < numFeatures; j++) {
          gradW[j] += err * x[j];
        }
        weightSum += sampleWeight;
      }

      const norm = Math.max(1, weightSum);
      bias -= lr * (gradB / norm);
      for (let j = 0; j < numFeatures; j++) {
        weights[j] -= lr * (gradW[j] / norm + l2 * weights[j]);
      }
    }
  }

  for (let j = 0; j < numFeatures; j++) {
    specs[j].weight = Number(weights[j].toFixed(4));
  }

  // Evaluate on held-out testIndices
  const testScores: number[] = [];
  const testTrue: number[] = [];
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;

  for (const idx of testIndices) {
    const x = XAll[idx];
    const y = yAll[idx];
    let z = bias;
    for (let j = 0; j < numFeatures; j++) {
      z += weights[j] * x[j];
    }
    const prob = sigmoid(z);
    testScores.push(prob);
    testTrue.push(y);
    const predLabel = prob >= 0.5 ? 1 : 0;
    if (predLabel === 1 && y === 1) tp++;
    else if (predLabel === 1 && y === 0) fp++;
    else if (predLabel === 0 && y === 0) tn++;
    else fn++;
  }

  const testTotal = Math.max(1, testIndices.length);
  const accuracy = Number((((tp + tn) / testTotal) * 100).toFixed(1));
  const precision = tp + fp > 0 ? Number(((tp / (tp + fp)) * 100).toFixed(1)) : 0;
  const recall = tp + fn > 0 ? Number(((tp / (tp + fn)) * 100).toFixed(1)) : 0;
  const specificity = tn + fp > 0 ? Number(((tn / (tn + fp)) * 100).toFixed(1)) : 0;
  const f1Score =
    precision + recall > 0 ? Number(((2 * precision * recall) / (precision + recall)).toFixed(1)) : 0;
  const rocAuc = computeRocAuc(testTrue, testScores);

  // Feature correlations with target
  const featureWeights: FeatureWeight[] = specs
    .map((spec, j) => {
      const colVals = XAll.map((rowVec) => rowVec[j]);
      const corr = pearsonCorrelation(colVals, yAll);
      return {
        feature: spec.featureName,
        label: spec.label,
        weight: Number(weights[j].toFixed(3)),
        absWeight: Number(Math.abs(weights[j]).toFixed(3)),
        direction: (weights[j] >= 0 ? 'positive' : 'negative') as 'positive' | 'negative',
        correlation: corr,
      };
    })
    .sort((a, b) => b.absWeight - a.absWeight);

  // Compute risk segment stratification across all valid rows
  let lowCount = 0;
  let modCount = 0;
  let highCount = 0;
  for (let i = 0; i < XAll.length; i++) {
    let z = bias;
    for (let j = 0; j < numFeatures; j++) z += weights[j] * XAll[i][j];
    const p = sigmoid(z);
    if (p < 0.35) lowCount++;
    else if (p < 0.65) modCount++;
    else highCount++;
  }
  const segDenom = Math.max(1, XAll.length);
  const riskSegments: RiskSegmentSummary[] = [
    {
      segment: 'Low',
      count: lowCount,
      pct: Number(((lowCount / segDenom) * 100).toFixed(1)),
      color: '#059669',
    },
    {
      segment: 'Moderate',
      count: modCount,
      pct: Number(((modCount / segDenom) * 100).toFixed(1)),
      color: '#D97706',
    },
    {
      segment: 'Elevated',
      count: highCount,
      pct: Number(((highCount / segDenom) * 100).toFixed(1)),
      color: '#DC2626',
    },
  ];

  // Key Dashboard Indicators from dataset
  const numericCols = columns.filter((c) => c.type === 'numeric' && !isIdentifierColumn(c.name));
  const findCol = (candidates: string[]) =>
    columns.find((c) => candidates.some((cand) => c.name.toLowerCase().includes(cand)));

  const ageCol = findCol(['age']);
  const bmiCol = findCol(['bmi']);
  const glucoseCol = findCol(['glucose', 'fasting_glucose']);
  const aqiCol = findCol(['aqi']);
  const pm25Col = findCol(['pm25', 'pm2.5']);

  let primaryMetricLabel = 'Outcome Prevalence';
  let primaryMetricValue = `${positiveRatePct}%`;
  let secondaryMetricLabel = numericCols[0]?.label ? `Mean ${numericCols[0].label}` : 'Features';
  let secondaryMetricValue = numericCols[0]?.mean !== undefined ? `${numericCols[0].mean}` : `${totalFeatures}`;
  let tertiaryMetricLabel = numericCols[1]?.label ? `Mean ${numericCols[1].label}` : 'Completeness';
  let tertiaryMetricValue = numericCols[1]?.mean !== undefined ? `${numericCols[1].mean}` : `${completenessPct}%`;

  if (metadata.id === 'air_quality' || aqiCol) {
    primaryMetricLabel = aqiCol ? 'Mean AQI' : primaryMetricLabel;
    primaryMetricValue = aqiCol?.mean !== undefined ? `${aqiCol.mean}` : primaryMetricValue;
    secondaryMetricLabel = pm25Col ? 'Mean PM2.5 (µg/m³)' : secondaryMetricLabel;
    secondaryMetricValue = pm25Col?.mean !== undefined ? `${pm25Col.mean}` : secondaryMetricValue;
    tertiaryMetricLabel = ageCol ? 'Mean Cohort Age (yrs)' : tertiaryMetricLabel;
    tertiaryMetricValue = ageCol?.mean !== undefined ? `${ageCol.mean}` : tertiaryMetricValue;
  } else {
    if (ageCol?.mean !== undefined) {
      primaryMetricLabel = 'Mean Cohort Age (yrs)';
      primaryMetricValue = `${ageCol.mean}`;
    }
    if (bmiCol?.mean !== undefined) {
      secondaryMetricLabel = 'Mean BMI (kg/m²)';
      secondaryMetricValue = `${bmiCol.mean}`;
    }
    if (glucoseCol?.mean !== undefined) {
      tertiaryMetricLabel = 'Mean Glucose (mg/dL)';
      tertiaryMetricValue = `${glucoseCol.mean}`;
    }
  }

  // Trends: Group by month/period column if available, otherwise group into 6 ordered cohort slices
  const periodCol = columns.find((c) => isPeriodColumn(c.name));
  const trendPrimaryCol = aqiCol ?? glucoseCol ?? bmiCol ?? ageCol ?? numericCols[0];
  const trendSecondaryCol = pm25Col ?? bmiCol ?? ageCol ?? numericCols[1] ?? trendPrimaryCol;

  const trends: TrendPoint[] = [];
  if (periodCol) {
    const groups = new Map<string, number[]>();
    for (let i = 0; i < validIndices.length; i++) {
      const row = rows[validIndices[i]];
      const pVal = row[periodCol.name];
      if (!isMissingValue(pVal)) {
        const key = String(pVal).trim();
        const arr = groups.get(key) ?? [];
        arr.push(i);
        groups.set(key, arr);
      }
    }
    const sortedKeys = [...groups.keys()].sort((a, b) => {
      const idxA = MONTH_ORDER.indexOf(a.toLowerCase().slice(0, 3));
      const idxB = MONTH_ORDER.indexOf(b.toLowerCase().slice(0, 3));
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      return a.localeCompare(b);
    });

    for (const key of sortedKeys) {
      const indices = groups.get(key)!;
      const posRate = (indices.filter((idx) => yAll[idx] === 1).length / indices.length) * 100;
      const pVals = indices
        .map((idx) => (trendPrimaryCol ? toNumeric(rows[validIndices[idx]][trendPrimaryCol.name]) : null))
        .filter((n): n is number => n !== null);
      const sVals = indices
        .map((idx) => (trendSecondaryCol ? toNumeric(rows[validIndices[idx]][trendSecondaryCol.name]) : null))
        .filter((n): n is number => n !== null);
      trends.push({
        period: key,
        positiveRate: Number(posRate.toFixed(1)),
        primaryMetricAvg: pVals.length ? Number((pVals.reduce((a, b) => a + b, 0) / pVals.length).toFixed(1)) : 0,
        secondaryMetricAvg: sVals.length ? Number((sVals.reduce((a, b) => a + b, 0) / sVals.length).toFixed(1)) : 0,
        recordCount: indices.length,
      });
    }
  } else {
    const numBuckets = Math.min(8, Math.max(4, Math.floor(validIndices.length / 10)));
    const bucketSize = Math.max(1, Math.ceil(validIndices.length / numBuckets));
    for (let b = 0; b < numBuckets; b++) {
      const slice = validIndices
        .map((_, idx) => idx)
        .slice(b * bucketSize, (b + 1) * bucketSize);
      if (slice.length === 0) continue;
      const posRate = (slice.filter((idx) => yAll[idx] === 1).length / slice.length) * 100;
      const pVals = slice
        .map((idx) => (trendPrimaryCol ? toNumeric(rows[validIndices[idx]][trendPrimaryCol.name]) : null))
        .filter((n): n is number => n !== null);
      const sVals = slice
        .map((idx) => (trendSecondaryCol ? toNumeric(rows[validIndices[idx]][trendSecondaryCol.name]) : null))
        .filter((n): n is number => n !== null);
      trends.push({
        period: `Batch ${b + 1}`,
        positiveRate: Number(posRate.toFixed(1)),
        primaryMetricAvg: pVals.length ? Number((pVals.reduce((a, b) => a + b, 0) / pVals.length).toFixed(1)) : 0,
        secondaryMetricAvg: sVals.length ? Number((sVals.reduce((a, b) => a + b, 0) / sVals.length).toFixed(1)) : 0,
        recordCount: slice.length,
      });
    }
  }

  // Age-group comparisons
  const ageComparisons: GroupComparisonPoint[] = [];
  if (ageCol) {
    const brackets = [
      { label: '18–34 yrs', min: 0, max: 34 },
      { label: '35–49 yrs', min: 35, max: 49 },
      { label: '50–64 yrs', min: 50, max: 64 },
      { label: '65+ yrs', min: 65, max: 200 },
    ];
    for (const br of brackets) {
      const matches = validIndices
        .map((_, idx) => idx)
        .filter((idx) => {
          const age = toNumeric(rows[validIndices[idx]][ageCol.name]);
          return age !== null && age >= br.min && age <= br.max;
        });
      if (matches.length > 0) {
        const posRate = (matches.filter((idx) => yAll[idx] === 1).length / matches.length) * 100;
        const avgInd = matches
          .map((idx) => (trendPrimaryCol ? toNumeric(rows[validIndices[idx]][trendPrimaryCol.name]) : null))
          .filter((n): n is number => n !== null);
        ageComparisons.push({
          group: br.label,
          count: matches.length,
          positiveRate: Number(posRate.toFixed(1)),
          avgPrimaryIndicator: avgInd.length
            ? Number((avgInd.reduce((a, b) => a + b, 0) / avgInd.length).toFixed(1))
            : 0,
        });
      }
    }
  }

  // Lifestyle / exposure patterns
  const lifestylePatterns: Array<{ factorTitle: string; groups: GroupComparisonPoint[] }> = [];
  const categoricalOrBinaryPredictors = usableCols
    .filter((c) => c.type === 'categorical' || c.type === 'binary')
    .slice(0, 2);

  for (const col of categoricalOrBinaryPredictors) {
    const groupsMap = new Map<string, number[]>();
    for (let i = 0; i < validIndices.length; i++) {
      const val = rows[validIndices[i]][col.name];
      if (!isMissingValue(val)) {
        const label =
          col.type === 'binary' && (val === 1 || val === '1' || val === true)
            ? 'Present (1)'
            : col.type === 'binary' && (val === 0 || val === '0' || val === false)
              ? 'Absent (0)'
              : String(val).trim();
        const arr = groupsMap.get(label) ?? [];
        arr.push(i);
        groupsMap.set(label, arr);
      }
    }
    const groups: GroupComparisonPoint[] = [...groupsMap.entries()]
      .slice(0, 5)
      .map(([group, indices]) => {
        const posRate = (indices.filter((idx) => yAll[idx] === 1).length / indices.length) * 100;
        return {
          group,
          count: indices.length,
          positiveRate: Number(posRate.toFixed(1)),
          avgPrimaryIndicator: 0,
        };
      });
    if (groups.length > 1) {
      lifestylePatterns.push({ factorTitle: col.label, groups });
    }
  }

  // If environmental/numeric-only dataset (like Air Quality), add exposure bracket pattern
  if (lifestylePatterns.length === 0 && aqiCol) {
    const aqiBrackets = [
      { label: 'Good (0–50)', min: 0, max: 50 },
      { label: 'Moderate (51–100)', min: 51, max: 100 },
      { label: 'Sensitive (101–150)', min: 101, max: 150 },
      { label: 'Unhealthy (151+)', min: 151, max: 999 },
    ];
    const groups: GroupComparisonPoint[] = [];
    for (const br of aqiBrackets) {
      const matches = validIndices
        .map((_, idx) => idx)
        .filter((idx) => {
          const val = toNumeric(rows[validIndices[idx]][aqiCol.name]);
          return val !== null && val >= br.min && val <= br.max;
        });
      if (matches.length > 0) {
        groups.push({
          group: br.label,
          count: matches.length,
          positiveRate: Number(((matches.filter((idx) => yAll[idx] === 1).length / matches.length) * 100).toFixed(1)),
          avgPrimaryIndicator: 0,
        });
      }
    }
    if (groups.length > 1) {
      lifestylePatterns.push({ factorTitle: 'AQI Exposure Bracket', groups });
    }
  }

  // Pairwise Correlation Matrix across top 6 numeric/binary columns + target
  const corrCandidates = [
    ...columns.filter((c) => (c.type === 'numeric' || c.type === 'binary') && !isIdentifierColumn(c.name) && c.name !== targetColumn).slice(0, 5),
    ...(targetColProfile ? [targetColProfile] : []),
  ];
  const corrFeatures = corrCandidates.map((c) => c.name);
  const corrValues: Record<string, Record<string, number>> = {};

  const colArrays: Record<string, number[]> = {};
  for (const c of corrCandidates) {
    const arr: number[] = [];
    for (const rowIdx of validIndices) {
      const val = toNumeric(rows[rowIdx][c.name]);
      arr.push(val ?? c.median ?? 0);
    }
    colArrays[c.name] = arr;
  }

  for (const fA of corrFeatures) {
    corrValues[fA] = {};
    for (const fB of corrFeatures) {
      corrValues[fA][fB] = fA === fB ? 1 : pearsonCorrelation(colArrays[fA], colArrays[fB]);
    }
  }

  // Auto-generated observations directly from computed metrics
  const insights: GeneratedInsight[] = [];
  const topFeature = featureWeights[0];
  const secondFeature = featureWeights[1];
  const highestMissingCol = [...columns].sort((a, b) => b.missingPct - a.missingPct)[0];

  if (topFeature) {
    insights.push({
      id: 'top-driver',
      category: 'Statistical Association',
      headline: `${topFeature.label} exhibits the strongest model weight`,
      detail: `Across ${totalRecords} records, ${topFeature.label} shows a standardized log-odds weight of ${topFeature.weight > 0 ? '+' : ''}${topFeature.weight} (Pearson r = ${topFeature.correlation}) with ${formatColumnLabel(targetColumn)}. This indicates statistical co-occurrence, not direct causation.`,
      evidenceMetric: `|w| = ${topFeature.absWeight} · r = ${topFeature.correlation}`,
    });
  }

  if (secondFeature) {
    insights.push({
      id: 'secondary-driver',
      category: 'Contributing Factor',
      headline: `${secondFeature.label} is a key secondary correlate`,
      detail: `${secondFeature.label} contributes a standardized weight of ${secondFeature.weight > 0 ? '+' : ''}${secondFeature.weight} (r = ${secondFeature.correlation}) after adjusting for other features in the multivariate logistic model.`,
      evidenceMetric: `|w| = ${secondFeature.absWeight} · r = ${secondFeature.correlation}`,
    });
  }

  if (ageComparisons.length >= 2) {
    const youngest = ageComparisons[0];
    const oldest = ageComparisons[ageComparisons.length - 1];
    insights.push({
      id: 'age-gradient',
      category: 'Cohort Stratification',
      headline: `Outcome prevalence shifts from ${youngest.positiveRate}% (${youngest.group}) to ${oldest.positiveRate}% (${oldest.group})`,
      detail: `Comparing age cohorts reveals substantial variation across lifespan brackets, underscoring the importance of age-adjusted preventive screening awareness.`,
      evidenceMetric: `Δ ${(oldest.positiveRate - youngest.positiveRate).toFixed(1)} pp across cohorts`,
    });
  }

  if (highestMissingCol && highestMissingCol.missingCount > 0) {
    insights.push({
      id: 'data-quality',
      category: 'Data Completeness',
      headline: `${highestMissingCol.label} has ${highestMissingCol.missingPct}% missing entries (${highestMissingCol.missingCount} rows)`,
      detail: `To prevent row loss during training, missing values were imputed using the training-split median so no test distribution leaks into preprocessing.`,
      evidenceMetric: `${completenessPct}% overall completeness`,
    });
  } else {
    insights.push({
      id: 'data-quality',
      category: 'Data Completeness',
      headline: `Dataset achieves ${completenessPct}% cell completeness across ${totalFeatures} columns`,
      detail: `Zero missing values were detected in the active dataset. All numeric features were z-score standardized on the 80% training split prior to modeling.`,
      evidenceMetric: `0 missing cells`,
    });
  }

  const evaluation = {
    modelName: 'L2-Regularized Logistic Regression (Class-Balanced)',
    trainSize: trainIndices.length,
    testSize: testIndices.length,
    positivePrevalence: positiveRatePct,
    accuracy,
    precision,
    recall,
    f1Score,
    specificity,
    rocAuc,
    confusionMatrix: { tp, fp, tn, fn },
    featureWeights,
    preprocessingSummary: [
      `Stratified 80/20 split: ${trainIndices.length} training records, ${testIndices.length} held-out test records.`,
      `Missing numeric values imputed with training-set median; categorical features one-hot encoded.`,
      `All numeric predictors standardized (mean 0, unit variance) using training parameters only.`,
      `Class-imbalance weighting applied during gradient descent (360 epochs, L2 λ = 0.015).`,
    ],
  };

  return {
    metadata,
    rows,
    targetColumn,
    candidateTargets,
    columns,
    totalRecords,
    totalFeatures,
    completenessPct,
    totalMissingCells,
    positiveCount,
    positiveRatePct,
    primaryMetricLabel,
    primaryMetricValue,
    secondaryMetricLabel,
    secondaryMetricValue,
    tertiaryMetricLabel,
    tertiaryMetricValue,
    riskSegments,
    trends,
    trendPrimaryLabel: trendPrimaryCol?.label ?? 'Primary Indicator',
    trendSecondaryLabel: trendSecondaryCol?.label ?? 'Secondary Indicator',
    ageComparisons,
    lifestylePatterns,
    correlationMatrix: {
      features: corrFeatures,
      values: corrValues,
    },
    evaluation,
    insights,
    encodedSpecs: specs,
    intercept: bias,
  };
}

export function evaluateAssessmentInput(
  analysis: DatasetAnalysisResult,
  userValues: Record<string, string | number>
): AssessmentOutput {
  const { encodedSpecs, intercept, metadata, evaluation } = analysis;
  let z = intercept;
  const contributionsByCol = new Map<string, { label: string; score: number; inputSummary: string }>();

  for (const spec of encodedSpecs) {
    const rawUserVal = userValues[spec.sourceColumn];
    let numericFeatureVal = spec.imputeValue;
    let displayInput = String(rawUserVal ?? 'Default');

    if (spec.kind === 'numeric') {
      const parsed = toNumeric(rawUserVal);
      if (parsed !== null) {
        numericFeatureVal = parsed;
      } else {
        const b = toBinaryTarget(rawUserVal);
        if (b !== null) numericFeatureVal = b;
      }
      displayInput = String(rawUserVal ?? spec.imputeValue);
    } else if (spec.kind === 'binary_category') {
      numericFeatureVal = String(rawUserVal ?? '').trim() === spec.categoryValue ? 1 : 0;
      displayInput = String(rawUserVal ?? 'Not specified');
    }

    const standardized = (numericFeatureVal - spec.mean) / spec.std;
    const contrib = spec.weight * standardized;
    z += contrib;

    const existing = contributionsByCol.get(spec.sourceColumn);
    if (existing) {
      existing.score += contrib;
    } else {
      contributionsByCol.set(spec.sourceColumn, {
        label: formatColumnLabel(spec.sourceColumn),
        score: contrib,
        inputSummary: displayInput,
      });
    }
  }

  const prob = sigmoid(z);
  const probabilityPct = Number((prob * 100).toFixed(1));

  let tier: AssessmentOutput['tier'] = 'Lower Relative Association';
  if (prob >= 0.65) {
    tier = 'Elevated Relative Association';
  } else if (prob >= 0.35) {
    tier = 'Moderate Relative Association';
  }

  const contributions: AssessmentInputContribution[] = [...contributionsByCol.values()]
    .map((c) => ({
      featureLabel: c.label,
      contribution: Number(c.score.toFixed(3)),
      direction: (Math.abs(c.score) < 0.03 ? 'neutral' : c.score > 0 ? 'increases' : 'decreases') as
        | 'increases'
        | 'decreases'
        | 'neutral',
      inputSummary: c.inputSummary,
    }))
    .sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));

  const limitationsNote = metadata.isSample
    ? `This illustrative score is computed live from the ${metadata.shortName} logistic model (held-out ROC-AUC ${evaluation.rocAuc}, F1 ${evaluation.f1Score}%). Because the built-in cohort is a sample dataset, treat this strictly as an educational pattern demonstration—not a clinical risk probability or diagnosis.`
    : `Computed live by the L2 logistic regression trained on your uploaded dataset (${analysis.totalRecords} records, held-out ROC-AUC ${evaluation.rocAuc}, F1 ${evaluation.f1Score}%). Statistical association reflects patterns within that dataset and never replaces professional medical evaluation.`;

  return {
    probabilityPct,
    tier,
    contributions,
    limitationsNote,
  };
}
