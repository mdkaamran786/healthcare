import React from 'react';
import { BookOpen, Cpu, Database, Scale, ShieldCheck } from 'lucide-react';
import { DatasetAnalysisResult } from '../types/analytics';

interface AboutGuidelinesTabProps {
  analysis: DatasetAnalysisResult;
}

export const AboutGuidelinesTab: React.FC<AboutGuidelinesTabProps> = ({ analysis }) => {
  return (
    <div className="space-y-6 max-w-5xl">
      <div className="rounded-xl border border-amber-500/30 bg-amber-950/30 p-5 flex items-start gap-3.5">
        <ShieldCheck className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
        <div className="text-sm text-amber-100 space-y-1">
          <p className="font-semibold text-white">
            Important Medical & Responsible AI Disclaimer
          </p>
          <p className="text-xs leading-relaxed text-amber-200/90">
            VitalLens is strictly an educational data-analytics and preventive-health awareness platform built for the VERTECHX 13.0 Datathon.
            It does NOT diagnose diseases, predict individual clinical outcomes, prescribe treatments, or replace professional medical evaluation by a licensed physician.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-4 w-4 text-emerald-400" />
            <h2 className="font-display text-base font-semibold text-white">
              Problem Statement & Project Objective
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-slate-400">
            Delayed identification of chronic and environmental health risks—combined with uneven access to preventive healthcare insights—creates avoidable morbidity worldwide.
          </p>
          <p className="text-xs leading-relaxed text-slate-400">
            VitalLens demonstrates three core outcomes: <strong className="text-slate-200">1. Analyse</strong> tabular health and environmental cohorts using transparent preprocessing and statistical modeling; <strong className="text-slate-200">2. Visualise</strong> population trends, correlations, and model performance; and <strong className="text-slate-200">3. Enable preventive healthcare awareness</strong> grounded in public-health guidance.
          </p>
        </div>

        <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <Cpu className="h-4 w-4 text-emerald-400" />
            <h2 className="font-display text-base font-semibold text-white">
              Analytical & Machine Learning Pipeline
            </h2>
          </div>
          <ul className="space-y-2 text-xs leading-relaxed text-slate-400">
            <li>
              <strong className="text-slate-200">1. Data Profiling & Missingness:</strong> Automatic column type inference (numeric, binary, categorical) and cell completeness auditing.
            </li>
            <li>
              <strong className="text-slate-200">2. Leakage-Free Preprocessing:</strong> Stratified 80/20 train/test split; missing numeric values imputed with training-set medians; predictors z-score standardized on training stats only.
            </li>
            <li>
              <strong className="text-slate-200">3. Modeling & Evaluation:</strong> Class-balanced L2-regularized Logistic Regression evaluated on held-out test records using Confusion Matrix, Accuracy, Precision, Recall, F1-Score, Specificity, and ROC-AUC.
            </li>
          </ul>
        </div>
      </div>

      <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <Database className="h-4 w-4 text-emerald-400" />
          <h2 className="font-display text-base font-semibold text-white">
            Dataset Schemas, Sample Disclosure & Acknowledgements
          </h2>
        </div>

        <p className="text-xs leading-relaxed text-slate-400">
          VitalLens natively supports three datathon schema families plus live custom CSV uploads. To ensure immediate out-of-the-box demonstration without fabricating empirical claims, the built-in presets are explicitly labeled as{' '}
          <strong className="text-slate-200">illustrative sample cohorts (n = 360 each)</strong> modeled on public schemas. Upload any de-identified public CSV to compute live findings directly on real data.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          <div className="rounded-lg border border-[#1A2933] bg-[#0A1218] p-4 space-y-1.5">
            <h3 className="text-xs font-semibold text-white">1. Stroke Prediction Schema</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Demographic, hypertension, heart disease, average glucose, BMI (with realistic missingness), and smoking status indicators. Modeled after the public Kaggle Stroke Prediction schema.
            </p>
          </div>
          <div className="rounded-lg border border-[#1A2933] bg-[#0A1218] p-4 space-y-1.5">
            <h3 className="text-xs font-semibold text-white">2. Diabetes Health Indicators</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              BMI, blood pressure, cholesterol, fasting glucose, physical activity, dietary intake, and family history indicators. Modeled after the CDC BRFSS Diabetes Health Indicators schema.
            </p>
          </div>
          <div className="rounded-lg border border-[#1A2933] bg-[#0A1218] p-4 space-y-1.5">
            <h3 className="text-xs font-semibold text-white">3. Air Quality & Health Impact</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              AQI, PM2.5, PM10, NO2, O3, temperature, humidity, and outdoor exposure hours paired with respiratory impact segments.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <Scale className="h-4 w-4 text-emerald-400" />
            <h2 className="font-display text-base font-semibold text-white">
              Responsible Healthcare AI & Limitations
            </h2>
          </div>
          <ul className="space-y-2 text-xs leading-relaxed text-slate-400">
            {analysis.metadata.limitations.map((lim, idx) => (
              <li key={idx}>• {lim}</li>
            ))}
            <li>
              • <strong className="text-slate-200">Privacy by Design:</strong> All CSV parsing, imputation, and model training run locally in your browser session; no private patient identifiers are transmitted or stored externally.
            </li>
            <li>
              • <strong className="text-slate-200">Linear Boundary Assumption:</strong> Logistic regression captures linear log-odds associations and may underfit complex non-linear interactions without polynomial features.
            </li>
          </ul>
        </div>

        <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5 space-y-3">
          <h2 className="font-display text-base font-semibold text-white">
            Technology Stack Architecture
          </h2>
          <div className="divide-y divide-[#182832] text-xs">
            <div className="py-2 flex justify-between gap-4">
              <span className="font-medium text-slate-300">Frontend & Type Safety</span>
              <span className="text-slate-400 text-right">React 19 · TypeScript · Vite</span>
            </div>
            <div className="py-2 flex justify-between gap-4">
              <span className="font-medium text-slate-300">UI & Motion</span>
              <span className="text-slate-400 text-right">Tailwind CSS v4 · Lucide · Motion</span>
            </div>
            <div className="py-2 flex justify-between gap-4">
              <span className="font-medium text-slate-300">Data Visualization</span>
              <span className="text-slate-400 text-right">Recharts (Responsive SVG)</span>
            </div>
            <div className="py-2 flex justify-between gap-4">
              <span className="font-medium text-slate-300">CSV Parsing & Export</span>
              <span className="text-slate-400 text-right">PapaParse · Markdown & CSV Reports</span>
            </div>
            <div className="py-2 flex justify-between gap-4">
              <span className="font-medium text-slate-300">In-Browser Analytics Engine</span>
              <span className="text-slate-400 text-right">Custom TypeScript EDA + L2 Logistic Regression</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
