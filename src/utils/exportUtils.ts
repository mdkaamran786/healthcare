import Papa from 'papaparse';
import { DataRow, DatasetAnalysisResult } from '../types/analytics';
import { formatColumnLabel } from './mlEngine';

export function downloadCsvFile(rows: DataRow[], filename: string): void {
  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadAnalyticalReport(analysis: DatasetAnalysisResult): void {
  const { metadata, evaluation, insights, columns, riskSegments } = analysis;
  const lines: string[] = [
    `# VitalLens Healthcare Risk Intelligence — Analytical Report`,
    `Generated: ${new Date().toISOString()}`,
    `Dataset: ${metadata.name}`,
    `Source Status: ${metadata.isSample ? 'Illustrative Sample Cohort (Non-Clinical)' : 'User-Uploaded CSV Dataset'}`,
    `Target Variable: ${formatColumnLabel(analysis.targetColumn)} (${analysis.positiveRatePct}% positive prevalence)`,
    ``,
    `> Educational Notice: VitalLens is an educational and preventive-health awareness platform. It does not diagnose medical conditions or replace clinical advice.`,
    ``,
    `## 1. Cohort Overview & Data Quality`,
    `- Total Records Analyzed: ${analysis.totalRecords}`,
    `- Total Features: ${analysis.totalFeatures}`,
    `- Overall Cell Completeness: ${analysis.completenessPct}% (${analysis.totalMissingCells} missing cells)`,
    `- ${analysis.primaryMetricLabel}: ${analysis.primaryMetricValue}`,
    `- ${analysis.secondaryMetricLabel}: ${analysis.secondaryMetricValue}`,
    `- ${analysis.tertiaryMetricLabel}: ${analysis.tertiaryMetricValue}`,
    ``,
    `## 2. Stratified Risk Segments (Model-Derived Cohort Distribution)`,
    ...riskSegments.map((s) => `- ${s.segment} Segment: ${s.count} records (${s.pct}%)`),
    ``,
    `## 3. Machine Learning Model Evaluation (${evaluation.modelName})`,
    `- Train / Test Split: ${evaluation.trainSize} train / ${evaluation.testSize} test`,
    `- Accuracy: ${evaluation.accuracy}%`,
    `- Precision: ${evaluation.precision}%`,
    `- Recall (Sensitivity): ${evaluation.recall}%`,
    `- F1-Score: ${evaluation.f1Score}%`,
    `- Specificity: ${evaluation.specificity}%`,
    `- ROC-AUC: ${evaluation.rocAuc}`,
    `- Confusion Matrix (Test): TP=${evaluation.confusionMatrix.tp}, FP=${evaluation.confusionMatrix.fp}, TN=${evaluation.confusionMatrix.tn}, FN=${evaluation.confusionMatrix.fn}`,
    ``,
    `### Top Standardized Feature Weights`,
    ...evaluation.featureWeights
      .slice(0, 8)
      .map(
        (fw, idx) =>
          `${idx + 1}. ${fw.label}: weight = ${fw.weight > 0 ? '+' : ''}${fw.weight}, Pearson r = ${fw.correlation}`
      ),
    ``,
    `## 4. Automatically Generated Observations`,
    ...insights.map((ins) => `- **${ins.headline}** (${ins.evidenceMetric}): ${ins.detail}`),
    ``,
    `## 5. Missing-Value & Feature Summary`,
    `| Feature | Type | Missing | Mean / Top | Median |`,
    `| --- | --- | --- | --- | --- |`,
    ...columns.map((c) => {
      const meanOrTop =
        c.mean !== undefined
          ? String(c.mean)
          : c.topCategories?.[0]
            ? `${c.topCategories[0].value} (${c.topCategories[0].pct}%)`
            : '-';
      const med = c.median !== undefined ? String(c.median) : '-';
      return `| ${c.label} | ${c.type} | ${c.missingCount} (${c.missingPct}%) | ${meanOrTop} | ${med} |`;
    }),
    ``,
    `## 6. Model & Dataset Limitations`,
    ...metadata.limitations.map((l) => `- ${l}`),
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const safeName = metadata.shortName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.download = `vitallens-report-${safeName}.md`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
