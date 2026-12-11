import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Check,
  ClipboardCheck,
  Database,
  Eye,
  HeartPulse,
  LayoutDashboard,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { DATASET_CATALOG, SAMPLE_DATASETS } from '../data/sampleDatasets';
import { DatasetAnalysisResult, DatasetId, NavTab } from '../types/analytics';
import { analyzeDataset, formatColumnLabel } from '../utils/mlEngine';

interface OverviewTabProps {
  analysis: DatasetAnalysisResult;
  activeDatasetId: DatasetId;
  onSelectDataset: (id: DatasetId) => void;
  onNavigate: (tab: NavTab) => void;
}

const OUTCOME_PILLARS = [
  {
    step: '01. Analyse',
    title: 'Automated Profiling & Honest Modeling',
    description:
      'Ingests public or uploaded CSV cohorts, audits missing cells, applies leakage-free median imputation and z-score standardization, and trains a held-out evaluated logistic model.',
    icon: Activity,
  },
  {
    step: '02. Visualise',
    title: 'Interactive Population & Factor Insights',
    description:
      'Transforms raw tabular variables into cohort trends, stratified risk segments, Pearson correlation matrices, age-bracket comparisons, and standardized feature weights.',
    icon: Eye,
  },
  {
    step: '03. Prevent',
    title: 'Preventive Healthcare Awareness',
    description:
      'Connects statistical risk drivers to transparent, non-diagnostic indicator summaries and public-health guidance sourced from WHO, CDC, AHA, and USPSTF frameworks.',
    icon: ShieldCheck,
  },
];

const MODULE_DIRECTORY: Array<{
  tab: NavTab;
  title: string;
  summary: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    tab: 'dashboard',
    title: 'Population Dashboard',
    summary: 'Cohort KPIs, monthly trends, risk segments, completeness, and automated insights.',
    icon: LayoutDashboard,
  },
  {
    tab: 'assessment',
    title: 'Risk Assessment',
    summary: 'Schema-adaptive indicator calculator with transparent factor contribution breakdowns.',
    icon: ClipboardCheck,
  },
  {
    tab: 'insights',
    title: 'Health Insights',
    summary: 'Confusion matrix, ROC-AUC, feature importance, correlation matrix, and cohort comparisons.',
    icon: BarChart3,
  },
  {
    tab: 'explorer',
    title: 'Data Explorer',
    summary: 'Searchable table, missing-value chart, scatter explorer, and filtered CSV export.',
    icon: Database,
  },
  {
    tab: 'preventive',
    title: 'Preventive Care',
    summary: 'Actionable public-health awareness on activity, nutrition, sleep, screenings, and AQI.',
    icon: HeartPulse,
  },
];

export const OverviewTab: React.FC<OverviewTabProps> = ({
  analysis,
  activeDatasetId,
  onSelectDataset,
  onNavigate,
}) => {
  const sampleSummaries = useMemo(() => {
    const keys: Array<Exclude<DatasetId, 'custom'>> = ['stroke', 'diabetes', 'air_quality'];
    return keys.map((key) => {
      const res = analyzeDataset(SAMPLE_DATASETS[key], DATASET_CATALOG[key]);
      return {
        id: key,
        meta: DATASET_CATALOG[key],
        records: res.totalRecords,
        features: res.totalFeatures,
        completeness: res.completenessPct,
        positiveRate: res.positiveRatePct,
        rocAuc: res.evaluation.rocAuc,
        topDriver: res.evaluation.featureWeights[0]?.label ?? '—',
      };
    });
  }, []);

  const topDriver = analysis.evaluation.featureWeights[0];

  return (
    <div className="space-y-6">
      {/* Executive Dark-Emerald Hero Split */}
      <section className="relative overflow-hidden rounded-xl border border-emerald-500/20 bg-gradient-to-br from-[#0A1D18]/75 via-[#0C161D]/68 to-[#091118]/75 backdrop-blur-md p-6 lg:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Hero Narrative */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-emerald-400">
                <span>VERTECHX 13.0 Datathon</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span>Preventive Healthcare Analytics</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="text-slate-400">Educational & Non-Diagnostic</span>
              </div>

              <h2 className="font-display text-2xl sm:text-3xl lg:text-[2.15rem] font-bold tracking-tight text-white leading-tight text-balance">
                Early risk-pattern intelligence for proactive preventive care
              </h2>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                Delayed identification of cardiometabolic and environmental risks limits timely intervention. VitalLens transforms de-identified health and air-quality datasets into live statistical modeling, interactive visual diagnostics, and evidence-aligned preventive awareness.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-400"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('assessment')}
                className="inline-flex items-center gap-2 rounded-lg border border-[#243B47] bg-[#0F1B24] px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-[#162733] hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                <span>Run Risk Assessment</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="px-2 py-2 text-sm font-medium text-slate-400 hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0"
              >
                Methodology & Guidelines
              </button>
            </div>
          </div>

          {/* Right Live Cohort Signal Preview */}
          <div className="lg:col-span-5 rounded-xl border border-[#1E333B] bg-[#0B141B]/90 p-5 flex flex-col justify-between space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-medium text-emerald-400">Live Cohort Signal Preview</div>
                <div className="font-display text-sm font-semibold text-white truncate mt-0.5">
                  {analysis.metadata.shortName}
                </div>
              </div>
              <TrendingUp className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
            </div>

            <div className="h-36 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analysis.trends} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="overviewEmeraldGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.38} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#182832" vertical={false} />
                  <XAxis
                    dataKey="period"
                    tick={{ fontSize: 10, fill: '#94A3B8' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: '#94A3B8' }}
                    axisLine={false}
                    tickLine={false}
                    unit="%"
                  />
                  <Tooltip
                    formatter={(val) => [`${val}%`, 'Outcome Rate']}
                    contentStyle={{
                      backgroundColor: '#0D1820',
                      borderRadius: '8px',
                      border: '1px solid #1E333B',
                      color: '#F1F5F9',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="positiveRate"
                    stroke="#10B981"
                    strokeWidth={2}
                    fill="url(#overviewEmeraldGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#182832] text-xs">
              <span className="text-slate-400 truncate">
                Top correlate: <span className="text-slate-200 font-medium">{topDriver?.label ?? '—'}</span>
              </span>
              <span className="font-mono tabular-nums text-emerald-400 shrink-0">
                r = {topDriver?.correlation ?? 0}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column Live Telemetry Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5">
          <div className="text-xs font-medium text-slate-400">Active Cohort Size</div>
          <div className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
            {analysis.totalRecords.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-400 tabular-nums">
            {analysis.totalFeatures} tracked features · {analysis.positiveRatePct}% target rate
          </div>
        </div>

        <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5">
          <div className="text-xs font-medium text-slate-400">Held-Out Model ROC-AUC</div>
          <div className="mt-2 font-display text-2xl font-bold text-emerald-400 tabular-nums">
            {analysis.evaluation.rocAuc}
          </div>
          <div className="mt-1 text-xs text-slate-400 tabular-nums">
            F1-Score {analysis.evaluation.f1Score}% · {analysis.evaluation.testSize} test records
          </div>
        </div>

        <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5">
          <div className="text-xs font-medium text-slate-400">Dataset Completeness</div>
          <div className="mt-2 font-display text-2xl font-bold text-white tabular-nums">
            {analysis.completenessPct}%
          </div>
          <div className="mt-1 text-xs text-slate-400 tabular-nums">
            {analysis.totalMissingCells} missing cells imputed on train split
          </div>
        </div>

        <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5">
          <div className="text-xs font-medium text-slate-400">Modeled Target Column</div>
          <div className="mt-2 font-display text-xl font-bold text-white truncate">
            {formatColumnLabel(analysis.targetColumn)}
          </div>
          <div className="mt-1 text-xs text-emerald-400/90 tabular-nums">
            {analysis.positiveCount} positive outcome rows
          </div>
        </div>
      </section>

      {/* Three Expected Outcomes */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {OUTCOME_PILLARS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.step}
              className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-emerald-400">{item.step}</span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <h3 className="font-display text-base font-semibold text-white">{item.title}</h3>
              <p className="text-xs leading-relaxed text-slate-400">{item.description}</p>
            </div>
          );
        })}
      </section>

      {/* Supported Datathon Cohort Switcher */}
      <section className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Datathon Cohorts & Live CSV Integration
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Built-in presets are clearly labeled illustrative sample cohorts; upload any public CSV via the top bar for empirical analysis.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {sampleSummaries.map((ds) => {
            const isSelected = activeDatasetId === ds.id;
            return (
              <div
                key={ds.id}
                className={`rounded-xl border p-5 flex flex-col justify-between space-y-4 transition-colors ${
                  isSelected
                    ? 'border-emerald-500/60 bg-emerald-950/20'
                    : 'border-[#1E2E38] bg-[#0A1218] hover:border-[#2C4352]'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-sm font-semibold text-white">
                      {ds.meta.shortName}
                    </h3>
                    {isSelected && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 shrink-0">
                        <Check className="h-3.5 w-3.5" />
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{ds.meta.description}</p>
                </div>

                <div className="space-y-3 pt-3 border-t border-[#182832]">
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <div className="text-[11px] text-slate-500">Records</div>
                      <div className="font-mono tabular-nums font-semibold text-slate-200">
                        {ds.records}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">Prevalence</div>
                      <div className="font-mono tabular-nums font-semibold text-slate-200">
                        {ds.positiveRate}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">Test AUC</div>
                      <div className="font-mono tabular-nums font-semibold text-emerald-400">
                        {ds.rocAuc}
                      </div>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-400 truncate">
                    Primary driver: <span className="text-slate-200">{ds.topDriver}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectDataset(ds.id);
                      onNavigate('dashboard');
                    }}
                    className={`w-full inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                      isSelected
                        ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                        : 'border border-[#263C4B] bg-[#0F1B24] text-slate-200 hover:bg-[#162733]'
                    }`}
                  >
                    <span>{isSelected ? 'View in Dashboard' : 'Load & Open Dashboard'}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Platform Module Directory + Responsible Use Reminder */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5 space-y-3">
          <h2 className="font-display text-base font-semibold text-white">
            Explore Platform Modules
          </h2>
          <div className="divide-y divide-[#182832]">
            {MODULE_DIRECTORY.map((mod) => {
              const Icon = mod.icon;
              return (
                <button
                  key={mod.tab}
                  type="button"
                  onClick={() => onNavigate(mod.tab)}
                  className="w-full py-3 flex items-center justify-between gap-4 text-left hover:bg-[#13202B] px-2.5 -mx-2.5 rounded-lg transition-colors group"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <Icon className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-100 group-hover:text-emerald-300 transition-colors">
                        {mod.title}
                      </div>
                      <div className="text-xs text-slate-400 truncate sm:whitespace-normal">
                        {mod.summary}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-500 group-hover:text-emerald-400 shrink-0" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-white">
              <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0" />
              <h2 className="font-display text-base font-semibold">Responsible Healthcare Scope</h2>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              VitalLens is built exclusively for educational data analysis and preventive health literacy. It does not diagnose disease, compute clinical treatment probabilities, or store personal patient records.
            </p>
            <p className="text-xs leading-relaxed text-slate-400">
              All statistical metrics, confusion matrices, and risk associations shown across the platform are calculated transparently from the currently active dataset.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('about')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:text-emerald-300"
          >
            <span>Read Full Guidelines & Limitations</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
