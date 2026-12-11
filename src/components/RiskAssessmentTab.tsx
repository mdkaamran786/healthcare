import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Info, RotateCcw, ShieldAlert } from 'lucide-react';
import {
  AssessmentOutput,
  ColumnProfile,
  DatasetAnalysisResult,
  NavTab,
} from '../types/analytics';
import { evaluateAssessmentInput, formatColumnLabel } from '../utils/mlEngine';

interface RiskAssessmentTabProps {
  analysis: DatasetAnalysisResult;
  onNavigate: (tab: NavTab) => void;
}

function getInputHint(colName: string): string {
  const n = colName.toLowerCase();
  if (n.includes('age')) return 'Years (adult cohort range)';
  if (n.includes('bmi')) return 'Body Mass Index (kg/m²)';
  if (n.includes('glucose')) return 'Blood glucose (mg/dL)';
  if (n.includes('hypertension') || n.includes('high_bp')) return 'Elevated blood pressure indicator';
  if (n.includes('high_chol')) return 'Elevated cholesterol indicator';
  if (n.includes('phys_activity') || n.includes('physical_activity')) return 'Regular physical activity';
  if (n.includes('aqi')) return 'Ambient Air Quality Index (0–300+)';
  if (n.includes('pm25')) return 'Fine particulate matter (µg/m³)';
  if (n.includes('pm10')) return 'Coarse particulate matter (µg/m³)';
  if (n.includes('no2')) return 'Nitrogen dioxide (µg/m³)';
  if (n.includes('family_history')) return 'Reported family history';
  if (n.includes('gen_hlth')) return 'Self-rated general health (1=Excellent, 5=Poor)';
  return 'Dataset-supported indicator';
}

function isBinaryZeroOne(col: ColumnProfile): boolean {
  if (col.type !== 'binary') return false;
  if (!col.topCategories) return true;
  return col.topCategories.every((c) => c.value === '0' || c.value === '1');
}

export const RiskAssessmentTab: React.FC<RiskAssessmentTabProps> = ({ analysis, onNavigate }) => {
  const predictorColumns = useMemo(() => {
    const usedSourceCols = new Set(analysis.encodedSpecs.map((s) => s.sourceColumn));
    return analysis.columns.filter((c) => usedSourceCols.has(c.name));
  }, [analysis]);

  const buildDefaults = useMemo(() => {
    const defaults: Record<string, string | number> = {};
    for (const col of predictorColumns) {
      if (col.type === 'numeric') {
        defaults[col.name] = col.median ?? col.mean ?? 0;
      } else if (isBinaryZeroOne(col)) {
        defaults[col.name] = 0;
      } else {
        defaults[col.name] = col.topCategories?.[0]?.value ?? '';
      }
    }
    return defaults;
  }, [predictorColumns]);

  const [formValues, setFormValues] = useState<Record<string, string | number>>(buildDefaults);
  const [submittedOutput, setSubmittedOutput] = useState<AssessmentOutput | null>(null);

  useEffect(() => {
    setFormValues(buildDefaults);
    setSubmittedOutput(null);
  }, [buildDefaults]);

  const handleFieldChange = (colName: string, val: string | number) => {
    setFormValues((prev) => ({ ...prev, [colName]: val }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = evaluateAssessmentInput(analysis, formValues);
    setSubmittedOutput(result);
  };

  const handleReset = () => {
    setFormValues(buildDefaults);
    setSubmittedOutput(null);
  };

  const tierTone =
    submittedOutput?.tier === 'Elevated Relative Association'
      ? {
          bg: 'bg-red-950/40',
          border: 'border-red-500/35',
          text: 'text-red-300',
          accent: 'text-red-400',
        }
      : submittedOutput?.tier === 'Moderate Relative Association'
        ? {
            bg: 'bg-amber-950/40',
            border: 'border-amber-500/35',
            text: 'text-amber-300',
            accent: 'text-amber-400',
          }
        : {
            bg: 'bg-emerald-950/40',
            border: 'border-emerald-500/35',
            text: 'text-emerald-300',
            accent: 'text-emerald-400',
          };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5 flex items-start gap-3.5">
        <ShieldAlert className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
        <div className="text-sm text-slate-300 space-y-1">
          <p className="font-semibold text-white">
            Educational Preventive Awareness Calculator (Non-Diagnostic)
          </p>
          <p className="text-xs sm:text-sm text-slate-400">
            Fields below are dynamically generated from the active dataset ({analysis.metadata.shortName}).
            Submitting computes a statistical association estimate using the live{' '}
            <span className="font-medium text-slate-200">{analysis.evaluation.modelName}</span>{' '}
            (held-out ROC-AUC{' '}
            <span className="font-mono tabular-nums text-emerald-400">{analysis.evaluation.rocAuc}</span>, F1{' '}
            <span className="font-mono tabular-nums text-emerald-400">{analysis.evaluation.f1Score}%</span>).
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-xl border border-[#1B2A34] bg-[#0D161D] p-6 space-y-6"
        >
          <div className="flex items-center justify-between gap-4 border-b border-[#182832] pb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Enter Indicator Profile
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Baseline values are pre-filled with cohort medians from {analysis.totalRecords} records
              </p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#243B47] bg-[#101C24] px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-[#162733] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Baseline</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {predictorColumns.map((col) => {
              const currentVal = formValues[col.name] ?? '';
              const binaryZeroOne = isBinaryZeroOne(col);

              return (
                <div key={col.name} className="space-y-1.5">
                  <label
                    htmlFor={`assess-${col.name}`}
                    className="block text-xs font-semibold text-slate-200"
                  >
                    {formatColumnLabel(col.name)}
                  </label>

                  {col.type === 'numeric' ? (
                    <div className="space-y-1">
                      <input
                        id={`assess-${col.name}`}
                        type="number"
                        step="any"
                        min={col.min !== undefined ? Math.floor(col.min) : undefined}
                        max={col.max !== undefined ? Math.ceil(col.max * 1.25) : undefined}
                        value={currentVal}
                        onChange={(e) => handleFieldChange(col.name, e.target.value)}
                        className="w-full rounded-lg border border-[#233745] bg-[#081016] px-3 py-2 text-sm font-mono tabular-nums text-white focus:border-emerald-500 focus:outline-none"
                      />
                      <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono tabular-nums">
                        <span>{getInputHint(col.name)}</span>
                        {col.min !== undefined && col.max !== undefined && (
                          <span>
                            Range: {col.min}–{col.max}
                          </span>
                        )}
                      </div>
                    </div>
                  ) : binaryZeroOne ? (
                    <div className="space-y-1">
                      <select
                        id={`assess-${col.name}`}
                        value={String(currentVal)}
                        onChange={(e) => handleFieldChange(col.name, Number(e.target.value))}
                        className="w-full rounded-lg border border-[#233745] bg-[#081016] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                      >
                        <option value="0">No / Absent (0)</option>
                        <option value="1">Yes / Present (1)</option>
                      </select>
                      <div className="text-[11px] text-slate-400">{getInputHint(col.name)}</div>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <select
                        id={`assess-${col.name}`}
                        value={String(currentVal)}
                        onChange={(e) => handleFieldChange(col.name, e.target.value)}
                        className="w-full rounded-lg border border-[#233745] bg-[#081016] px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                      >
                        {(col.topCategories ?? []).map((cat) => (
                          <option key={cat.value} value={cat.value}>
                            {cat.value}
                          </option>
                        ))}
                      </select>
                      <div className="text-[11px] text-slate-400">{getInputHint(col.name)}</div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-[#182832]">
            <span className="text-xs text-slate-400">
              Target outcome modeled: {formatColumnLabel(analysis.targetColumn)}
            </span>
            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-400"
            >
              Compute Awareness Summary
            </button>
          </div>
        </form>

        <div className="lg:col-span-5 space-y-5">
          {!submittedOutput ? (
            <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-6 text-center space-y-3">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400">
                <Info className="h-5 w-5" />
              </div>
              <h3 className="font-display text-base font-semibold text-white">
                Ready for Profile Evaluation
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Adjust the indicator values on the left and click{' '}
                <span className="font-medium text-slate-200">Compute Awareness Summary</span> to
                inspect the cohort-relative model output and per-factor log-odds contributions.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-6 space-y-5">
              <div className={`rounded-lg border ${tierTone.border} ${tierTone.bg} p-4`}>
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-semibold ${tierTone.accent}`}>
                    {submittedOutput.tier}
                  </span>
                  <span className="text-xs text-slate-400">
                    {analysis.metadata.isSample ? 'Illustrative Sample Model' : 'Uploaded CSV Model'}
                  </span>
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className={`font-display text-3xl font-bold tabular-nums ${tierTone.text}`}>
                    {submittedOutput.probabilityPct}%
                  </span>
                  <span className="text-xs text-slate-400">
                    cohort-relative statistical score
                  </span>
                </div>
              </div>

              <div>
                <h3 className="font-display text-sm font-semibold text-white">
                  Factor Contribution Breakdown (Log-Odds)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Positive values shift the score upward relative to cohort average; negative values shift downward.
                </p>

                <div className="h-60 w-full mt-3">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      layout="vertical"
                      data={submittedOutput.contributions.slice(0, 7)}
                      margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#182832" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                      <YAxis
                        type="category"
                        dataKey="featureLabel"
                        width={110}
                        tick={{ fontSize: 11, fill: '#CBD5E1' }}
                      />
                      <ReferenceLine x={0} stroke="#475569" />
                      <Tooltip
                        formatter={(val) => [Number(val).toFixed(3), 'Log-odds shift']}
                        contentStyle={{
                          backgroundColor: '#0A131A',
                          borderRadius: '8px',
                          border: '1px solid #1E333B',
                          color: '#F1F5F9',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="contribution" radius={[4, 4, 4, 4]} maxBarSize={20}>
                        {submittedOutput.contributions.slice(0, 7).map((entry) => (
                          <Cell
                            key={entry.featureLabel}
                            fill={entry.contribution >= 0 ? '#F59E0B' : '#10B981'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="border-t border-[#182832] pt-4 space-y-3">
                <p className="text-xs leading-relaxed text-slate-400">
                  {submittedOutput.limitationsNote}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('preventive')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 hover:text-emerald-300"
                >
                  <span>Explore Preventive Healthcare Guidance</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
