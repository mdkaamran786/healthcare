import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle } from 'lucide-react';
import { DatasetAnalysisResult } from '../types/analytics';
import { formatColumnLabel } from '../utils/mlEngine';

interface InsightsTabProps {
  analysis: DatasetAnalysisResult;
}

function getCorrelationColor(r: number): string {
  if (r >= 0.5) return 'bg-emerald-600 text-white';
  if (r >= 0.25) return 'bg-emerald-500/40 text-emerald-100';
  if (r > 0.08) return 'bg-emerald-950/80 text-emerald-300';
  if (r <= -0.5) return 'bg-sky-600 text-white';
  if (r <= -0.25) return 'bg-sky-500/40 text-sky-100';
  if (r < -0.08) return 'bg-sky-950/80 text-sky-300';
  return 'bg-[#101A22] text-slate-300';
}

export const InsightsTab: React.FC<InsightsTabProps> = ({ analysis }) => {
  const {
    evaluation,
    correlationMatrix,
    ageComparisons,
    lifestylePatterns,
    insights,
    targetColumn,
  } = analysis;

  const { confusionMatrix } = evaluation;
  const topWeights = evaluation.featureWeights.slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5 flex items-start gap-3.5">
        <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-slate-300">
          <span className="font-semibold text-white">Correlation vs. Causation Notice: </span>
          Pearson coefficients and logistic model weights quantify statistical co-occurrence in the active dataset.
          Observational associations can reflect confounding factors (such as age or socioeconomic access) and do not prove causal mechanisms.
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Standardized Feature Importance
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Absolute standardized logistic regression weights predicting {formatColumnLabel(targetColumn)}
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" aria-hidden="true" />
                Positive weight (+)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" aria-hidden="true" />
                Inverse weight (−)
              </span>
            </div>
          </div>

          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={topWeights}
                margin={{ top: 4, right: 20, left: 16, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#182832" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={130}
                  tick={{ fontSize: 11, fill: '#CBD5E1' }}
                />
                <Tooltip
                  formatter={(_val, _name, props) => {
                    const item = props.payload;
                    return [
                      `Weight: ${item.weight > 0 ? '+' : ''}${item.weight} | Pearson r: ${item.correlation}`,
                      item.label,
                    ];
                  }}
                  contentStyle={{
                    backgroundColor: '#0A131A',
                    borderRadius: '8px',
                    border: '1px solid #1E333B',
                    color: '#F1F5F9',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="absWeight" radius={[0, 4, 4, 0]} maxBarSize={20}>
                  {topWeights.map((entry) => (
                    <Cell
                      key={entry.feature}
                      fill={entry.direction === 'positive' ? '#F59E0B' : '#10B981'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5 space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Model Training & Held-Out Evaluation
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {evaluation.modelName} ({evaluation.trainSize} train / {evaluation.testSize} test)
            </p>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-300 mb-2">
              Held-Out Test Confusion Matrix (n = {evaluation.testSize})
            </div>
            <div className="grid grid-cols-3 gap-1.5 text-center text-xs">
              <div />
              <div className="py-1 font-medium text-slate-400">Pred: Neg</div>
              <div className="py-1 font-medium text-slate-400">Pred: Pos</div>

              <div className="flex items-center justify-end pr-2 font-medium text-slate-400">
                Actual: Neg
              </div>
              <div className="rounded-lg bg-emerald-950/60 border border-emerald-500/30 py-3">
                <div className="font-mono text-base font-bold text-emerald-300 tabular-nums">
                  {confusionMatrix.tn}
                </div>
                <div className="text-[11px] text-emerald-400">True Neg</div>
              </div>
              <div className="rounded-lg bg-amber-950/50 border border-amber-500/30 py-3">
                <div className="font-mono text-base font-bold text-amber-300 tabular-nums">
                  {confusionMatrix.fp}
                </div>
                <div className="text-[11px] text-amber-400">False Pos</div>
              </div>

              <div className="flex items-center justify-end pr-2 font-medium text-slate-400">
                Actual: Pos
              </div>
              <div className="rounded-lg bg-amber-950/50 border border-amber-500/30 py-3">
                <div className="font-mono text-base font-bold text-amber-300 tabular-nums">
                  {confusionMatrix.fn}
                </div>
                <div className="text-[11px] text-amber-400">False Neg</div>
              </div>
              <div className="rounded-lg bg-emerald-950/80 border border-emerald-500/40 py-3">
                <div className="font-mono text-base font-bold text-emerald-300 tabular-nums">
                  {confusionMatrix.tp}
                </div>
                <div className="text-[11px] text-emerald-400">True Pos</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 pt-1">
            <div className="rounded-lg bg-[#121F29] p-3">
              <div className="text-[11px] text-slate-400">Accuracy</div>
              <div className="font-mono text-sm font-semibold text-white tabular-nums">
                {evaluation.accuracy}%
              </div>
            </div>
            <div className="rounded-lg bg-[#121F29] p-3">
              <div className="text-[11px] text-slate-400">Precision</div>
              <div className="font-mono text-sm font-semibold text-white tabular-nums">
                {evaluation.precision}%
              </div>
            </div>
            <div className="rounded-lg bg-[#121F29] p-3">
              <div className="text-[11px] text-slate-400">Recall</div>
              <div className="font-mono text-sm font-semibold text-white tabular-nums">
                {evaluation.recall}%
              </div>
            </div>
            <div className="rounded-lg bg-[#121F29] p-3">
              <div className="text-[11px] text-slate-400">F1-Score</div>
              <div className="font-mono text-sm font-semibold text-white tabular-nums">
                {evaluation.f1Score}%
              </div>
            </div>
            <div className="rounded-lg bg-[#121F29] p-3">
              <div className="text-[11px] text-slate-400">Specificity</div>
              <div className="font-mono text-sm font-semibold text-white tabular-nums">
                {evaluation.specificity}%
              </div>
            </div>
            <div className="rounded-lg bg-[#121F29] p-3">
              <div className="text-[11px] text-slate-400">ROC-AUC</div>
              <div className="font-mono text-sm font-semibold text-emerald-400 tabular-nums">
                {evaluation.rocAuc}
              </div>
            </div>
          </div>

          <ul className="space-y-1 text-xs text-slate-400 border-t border-[#182832] pt-3">
            {evaluation.preprocessingSummary.map((line, i) => (
              <li key={i}>• {line}</li>
            ))}
          </ul>
        </div>
      </div>

      {correlationMatrix.features.length > 1 && (
        <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-white">
              Pearson Correlation Matrix
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Linear correlation coefficients (−1.0 to +1.0) across primary numeric indicators and outcome
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr>
                  <th className="p-2 text-left font-medium text-slate-400" />
                  {correlationMatrix.features.map((f) => (
                    <th key={f} className="p-2 text-center font-medium text-slate-300 whitespace-nowrap">
                      {formatColumnLabel(f)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {correlationMatrix.features.map((rowFeat) => (
                  <tr key={rowFeat}>
                    <td className="p-2 font-medium text-slate-300 whitespace-nowrap">
                      {formatColumnLabel(rowFeat)}
                    </td>
                    {correlationMatrix.features.map((colFeat) => {
                      const val = correlationMatrix.values[rowFeat]?.[colFeat] ?? 0;
                      return (
                        <td key={colFeat} className="p-1">
                          <div
                            className={`rounded-md py-2 px-2 text-center font-mono tabular-nums font-medium ${getCorrelationColor(val)}`}
                          >
                            {val.toFixed(2)}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {ageComparisons.length > 0 && (
          <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5">
            <h2 className="font-display text-base font-semibold text-white">
              Age-Group Outcome Prevalence
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 mb-4">
              Percentage of cohort records with positive {formatColumnLabel(targetColumn)} by age bracket
            </p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ageComparisons} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#182832" vertical={false} />
                  <XAxis dataKey="group" tick={{ fontSize: 12, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#94A3B8' }} axisLine={false} tickLine={false} unit="%" />
                  <Tooltip
                    formatter={(value, _name, props) => [
                      `${value}% (n = ${props.payload.count})`,
                      'Positive Rate',
                    ]}
                    contentStyle={{
                      backgroundColor: '#0A131A',
                      borderRadius: '8px',
                      border: '1px solid #1E333B',
                      color: '#F1F5F9',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="positiveRate" fill="#38BDF8" radius={[6, 6, 0, 0]} maxBarSize={52} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {lifestylePatterns.length > 0 && (
          <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5">
            <h2 className="font-display text-base font-semibold text-white">
              Factor Pattern: {lifestylePatterns[0].factorTitle}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 mb-4">
              Outcome prevalence (%) stratified by {lifestylePatterns[0].factorTitle.toLowerCase()}
            </p>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={lifestylePatterns[0].groups}
                  margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#182832" vertical={false} />
                  <XAxis dataKey="group" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#94A3B8' }} axisLine={false} tickLine={false} unit="%" />
                  <Tooltip
                    formatter={(value, _name, props) => [
                      `${value}% (n = ${props.payload.count})`,
                      'Positive Rate',
                    ]}
                    contentStyle={{
                      backgroundColor: '#0A131A',
                      borderRadius: '8px',
                      border: '1px solid #1E333B',
                      color: '#F1F5F9',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="positiveRate" fill="#10B981" radius={[6, 6, 0, 0]} maxBarSize={52} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5">
        <h2 className="font-display text-base font-semibold text-white mb-3">
          Dataset-Derived Analytical Observations
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {insights.map((ins) => (
            <div key={ins.id} className="rounded-lg border border-[#1A2933] bg-[#0A1218] p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-emerald-400">{ins.category}</span>
                <span className="font-mono tabular-nums text-slate-400">{ins.evidenceMetric}</span>
              </div>
              <h3 className="mt-1.5 text-sm font-semibold text-white">{ins.headline}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">{ins.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
