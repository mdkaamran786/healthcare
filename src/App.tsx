import { useMemo, useState } from 'react';
import Papa from 'papaparse';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { DATASET_CATALOG, SAMPLE_DATASETS } from './data/sampleDatasets';
import { DataRow, DatasetId, DatasetMetadata, NavTab } from './types/analytics';
import { analyzeDataset } from './utils/mlEngine';
import { downloadAnalyticalReport } from './utils/exportUtils';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { OverviewTab } from './components/OverviewTab';
import { DashboardTab } from './components/DashboardTab';
import { RiskAssessmentTab } from './components/RiskAssessmentTab';
import { InsightsTab } from './components/InsightsTab';
import { ExplorerTab } from './components/ExplorerTab';
import { PreventiveCareTab } from './components/PreventiveCareTab';
import { AboutGuidelinesTab } from './components/AboutGuidelinesTab';
import { ScrollFrameBackdrop } from './components/ScrollFrameBackdrop';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [activeDatasetId, setActiveDatasetId] = useState<DatasetId>('stroke');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [customRows, setCustomRows] = useState<DataRow[] | null>(null);
  const [customMeta, setCustomMeta] = useState<DatasetMetadata | null>(null);
  const [targetOverride, setTargetOverride] = useState<string | undefined>(undefined);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const activeRows = useMemo(() => {
    if (activeDatasetId === 'custom' && customRows) {
      return customRows;
    }
    const key = activeDatasetId === 'custom' ? 'stroke' : activeDatasetId;
    return SAMPLE_DATASETS[key];
  }, [activeDatasetId, customRows]);

  const activeMetadata = useMemo(() => {
    if (activeDatasetId === 'custom' && customMeta) {
      return customMeta;
    }
    const key = activeDatasetId === 'custom' ? 'stroke' : activeDatasetId;
    return DATASET_CATALOG[key];
  }, [activeDatasetId, customMeta]);

  const analysis = useMemo(
    () => analyzeDataset(activeRows, activeMetadata, targetOverride),
    [activeRows, activeMetadata, targetOverride]
  );

  const handleSelectDataset = (id: DatasetId) => {
    setActiveDatasetId(id);
    setTargetOverride(undefined);
    setStatusBanner(null);
  };

  const handleUploadCsv = (file: File) => {
    setIsProcessing(true);
    setStatusBanner(null);

    Papa.parse<DataRow>(file, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: (results) => {
        setIsProcessing(false);
        const parsedRows = (results.data ?? []).filter(
          (row) => row && Object.keys(row).length > 1
        );

        if (parsedRows.length < 10) {
          setStatusBanner({
            type: 'error',
            message:
              'Uploaded CSV must contain at least 10 valid rows and 2 columns for statistical analysis and model evaluation.',
          });
          return;
        }

        const cleanName = file.name.replace(/\.csv$/i, '');
        const newMeta: DatasetMetadata = {
          id: 'custom',
          name: `${cleanName} (Uploaded CSV Dataset)`,
          shortName: cleanName.slice(0, 28),
          isSample: false,
          sourceLabel: `User-Uploaded CSV (${file.name})`,
          sourceUrlLabel: `Local browser session · ${(file.size / 1024).toFixed(1)} KB`,
          description: `Live dataset uploaded from "${file.name}" (${parsedRows.length} rows, ${Object.keys(parsedRows[0]).length} columns). All EDA, correlations, missing-value metrics, and logistic regression evaluations are computed directly from this file.`,
          defaultTarget: '',
          positiveLabel: 'Positive Outcome (1)',
          negativeLabel: 'Baseline Outcome (0)',
          keyIndicators: Object.keys(parsedRows[0]).slice(0, 4),
          limitations: [
            'Model performance depends on sample size, label quality, and class balance in the uploaded CSV.',
            'Linear log-odds models reflect statistical correlations in the uploaded cohort, not clinical causality.',
            'Always audit missingness and target encoding in Data Explorer before drawing conclusions.',
          ],
        };

        setCustomRows(parsedRows);
        setCustomMeta(newMeta);
        setActiveDatasetId('custom');
        setTargetOverride(undefined);
        setStatusBanner({
          type: 'success',
          message: `Analyzed "${file.name}" (${parsedRows.length.toLocaleString()} records) and trained held-out validation model.`,
        });
      },
      error: (err) => {
        setIsProcessing(false);
        setStatusBanner({
          type: 'error',
          message: `Failed to parse CSV: ${err.message}`,
        });
      },
    });
  };

  return (
    <>
      <ScrollFrameBackdrop />
      <div className="vitallens-overlay relative z-10 min-h-screen flex bg-transparent text-slate-100">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        activeDatasetId={activeDatasetId}
        onSelectDataset={handleSelectDataset}
        customDatasetName={customMeta?.shortName ?? null}
        targetColumn={analysis.targetColumn}
        candidateTargets={analysis.candidateTargets}
        onChangeTarget={(col) => setTargetOverride(col)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeTab={activeTab}
          metadata={analysis.metadata}
          recordCount={analysis.totalRecords}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onUploadCsv={handleUploadCsv}
          onExportReport={() => downloadAnalyticalReport(analysis)}
        />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {isProcessing && (
            <div className="mb-5 rounded-xl border border-[#1E2E38] bg-[#0D171F] px-4 py-3 text-xs font-medium text-slate-200">
              Parsing CSV, profiling columns, and training held-out evaluation model...
            </div>
          )}

          {statusBanner && (
            <div
              className={`mb-5 rounded-xl border px-4 py-3 flex items-center justify-between gap-3 text-xs ${
                statusBanner.type === 'error'
                  ? 'border-red-500/30 bg-red-950/50 text-red-200'
                  : 'border-emerald-500/30 bg-emerald-950/50 text-emerald-200'
              }`}
            >
              <div className="flex items-center gap-2">
                {statusBanner.type === 'error' ? (
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                )}
                <span>{statusBanner.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setStatusBanner(null)}
                className="p-1 rounded hover:bg-white/10"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeTab}-${activeDatasetId}-${analysis.targetColumn}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeTab === 'overview' && (
                <OverviewTab
                  analysis={analysis}
                  activeDatasetId={activeDatasetId}
                  onSelectDataset={handleSelectDataset}
                  onNavigate={setActiveTab}
                />
              )}
              {activeTab === 'dashboard' && (
                <DashboardTab analysis={analysis} onNavigate={setActiveTab} />
              )}
              {activeTab === 'assessment' && (
                <RiskAssessmentTab analysis={analysis} onNavigate={setActiveTab} />
              )}
              {activeTab === 'insights' && <InsightsTab analysis={analysis} />}
              {activeTab === 'explorer' && <ExplorerTab analysis={analysis} />}
              {activeTab === 'preventive' && <PreventiveCareTab />}
              {activeTab === 'about' && <AboutGuidelinesTab analysis={analysis} />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
    </>
  );
}
