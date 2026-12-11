import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, ArrowRight, CheckCircle2, FileSpreadsheet } from 'lucide-react';
import { DatasetAnalysisResult, NavTab } from '../types/analytics';
import { formatColumnLabel } from '../utils/mlEngine';

interface DashboardTabProps {
  analysis: DatasetAnalysisResult;
  onNavigate: (tab: NavTab) => void;
}

export const DashboardTab: React.FC<DashboardTabProps> = ({ analysis, onNavigate }) => {
  const {
    metadata,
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
    trendPrimaryLabel,
    evaluation,
    insights,
    columns,
  } = analysis;

  const missingCols = columns.filter((c) => c.missingCount > 0);

  return (
    <div className="space-y-6">
      {/* Sample vs Uploaded Dataset Disclosure Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#1B2A34] bg-[#0D161D] px-5 py-4">
        <div className="flex items-start gap-3">
          <FileSpreadsheet className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-medium text-white">{metadata.name}</p>
            <p className="text-slate-400 mt-0.5 text-xs sm:text-sm">
              {metadata.isSample
                ? 'Clearly labeled illustrative sample cohort modeled on public schemas. Upload a verified CSV in the top bar for empirical analysis.'
                : `Live empirical analysis on your uploaded dataset targeting "${formatColumnLabel(analysis.targetColumn)}".`}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('assessment')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:text-emerald-300 whitespace-nowrap shrink-0"
        >
          <span>Open Risk Assessment</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Primary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5">
          <div className="text-xs font-medium text-slate-400">Total Records Analyzed</div>
          <div className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
            {totalRecords.toLocaleString()}
          </div>
          <div className="mt-1.5 text-xs text-slate-400 tabular-nums">
            {totalFeatures} columns · {positiveCount} positive outcome rows ({positiveRatePct}%)
          </div>
        </div>

        <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5">
          <div className="text-xs font-medium text-slate-400">{primaryMetricLabel}</div>
          <div className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
            {primaryMetricValue}
          </div>
          <div className="mt-1.5 text-xs text-slate-400 tabular-nums">
            {secondaryMetricLabel}: {secondaryMetricValue}
          </div>
        </div>

        <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5">
          <div className="text-xs font-medium text-slate-400">{tertiaryMetricLabel}</div>
          <div className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
            {tertiaryMetricValue}
          </div>
          <div className="mt-1.5 text-xs text-slate-400 tabular-nums">
            Target: {formatColumnLabel(analysis.targetColumn)}
          </div>
        </div>

        <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5">
          <div className="text-xs font-medium text-slate-400">Data Completeness</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold text-white tabular-nums">
              {completenessPct}%
            </span>
            <span className="text-xs text-emerald-400 font-medium">
              {totalMissingCells === 0 ? 'Complete' : 'Imputed for ML'}
            </span>
          </div>
          <div className="mt-1.5 text-xs text-slate-400 tabular-nums">
            {totalMissingCells} missing cells across {missingCols.length} column{missingCols.length === 1 ? '' : 's'}
          </div>
        </div>
      </div>

      {/* Main Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Cohort Indicator & Outcome Trends
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Mean {trendPrimaryLabel} alongside positive outcome rate (%) across dataset periods
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-300 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" aria-hidden="true" />
                Outcome Rate (%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-sky-400" aria-hidden="true" />
                {trendPrimaryLabel}
              </span>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="emeraldGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#38BDF8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#182832" vertical={false} />
                <XAxis dataKey="period" tick={{ fontSize: 12, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 12, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 12, fill: '#94A3B8' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0A131A',
                    borderRadius: '8px',
                    border: '1px solid #1E333B',
                    color: '#F1F5F9',
                    fontSize: '12px',
                  }}
                />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="positiveRate"
                  name="Outcome Rate (%)"
                  stroke="#10B981"
                  strokeWidth={2}
                  fill="url(#emeraldGrad)"
                />
                <Area
                  yAxisId="right"
                  type="monotone"
                  dataKey="primaryMetricAvg"
                  name={`Mean ${trendPrimaryLabel}`}
                  stroke="#38BDF8"
                  strokeWidth={2}
                  fill="url(#skyGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Overall Risk Segment Distribution */}
        <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Risk Segment Distribution
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Model-stratified cohort tiers (Low &lt;35%, Moderate 35–65%, Elevated &ge;65%)
            </p>
          </div>

          <div className="h-48 w-full my-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={riskSegments} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#182832" vertical={false} />
                <XAxis dataKey="segment" tick={{ fontSize: 12, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value) => [`${value} records`, 'Cohort Count']}
                  contentStyle={{
                    backgroundColor: '#0A131A',
                    borderRadius: '8px',
                    border: '1px solid #1E333B',
                    color: '#F1F5F9',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={48}>
                  {riskSegments.map((entry) => (
                    <Cell key={entry.segment} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="divide-y divide-[#182832] border-t border-[#182832] pt-2">
            {riskSegments.map((seg) => (
              <div key={seg.segment} className="flex items-center justify-between py-2 text-xs">
                <span className="font-medium text-slate-300">{seg.segment} Association</span>
                <span className="font-mono tabular-nums text-slate-400">
                  {seg.count} ({seg.pct}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: Auto-Generated Insights & Model + Quality Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Automatically Generated Dataset Insights
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Computed directly from active dataset correlations, cohort brackets, and completeness checks
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('insights')}
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300 whitespace-nowrap shrink-0"
            >
              View Full Analysis
            </button>
          </div>

          <div className="divide-y divide-[#182832]">
            {insights.map((item) => (
              <div key={item.id} className="py-3.5 first:pt-1 last:pb-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-emerald-400">{item.category}</span>
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    {item.evidenceMetric}
                  </span>
                </div>
                <h3 className="mt-1 text-sm font-semibold text-white">{item.headline}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5 flex flex-col justify-between space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Validation & Quality Snapshot
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {evaluation.modelName} evaluated on {evaluation.testSize} held-out records
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-[#121F29] px-3.5 py-2.5">
                <div className="text-xs text-slate-400">Test Accuracy</div>
                <div className="mt-0.5 font-mono text-base font-semibold text-white tabular-nums">
                  {evaluation.accuracy}%
                </div>
              </div>
              <div className="rounded-lg bg-[#121F29] px-3.5 py-2.5">
                <div className="text-xs text-slate-400">ROC-AUC</div>
                <div className="mt-0.5 font-mono text-base font-semibold text-emerald-400 tabular-nums">
                  {evaluation.rocAuc}
                </div>
              </div>
              <div className="rounded-lg bg-[#121F29] px-3.5 py-2.5">
                <div className="text-xs text-slate-400">Precision</div>
                <div className="mt-0.5 font-mono text-base font-semibold text-white tabular-nums">
                  {evaluation.precision}%
                </div>
              </div>
              <div className="rounded-lg bg-[#121F29] px-3.5 py-2.5">
                <div className="text-xs text-slate-400">Recall / F1</div>
                <div className="mt-0.5 font-mono text-base font-semibold text-white tabular-nums">
                  {evaluation.recall}% / {evaluation.f1Score}%
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-[#182832] pt-4">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-medium text-slate-300">Missing-Value Readiness</span>
              <span className="font-mono tabular-nums text-slate-300">{completenessPct}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#16242E] overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${completenessPct}%` }}
              />
            </div>
            <div className="mt-3 flex items-start gap-2 text-xs text-slate-400">
              {totalMissingCells > 0 ? (
                <AlertCircle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
              )}
              <span>
                {totalMissingCells > 0
                  ? `${totalMissingCells} missing values handled via training-split median imputation.`
                  : 'All cells populated; zero imputation required.'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
