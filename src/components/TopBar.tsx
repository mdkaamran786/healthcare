import React, { useRef } from 'react';
import { Download, Menu, Upload } from 'lucide-react';
import { DatasetMetadata, NavTab } from '../types/analytics';

interface TopBarProps {
  activeTab: NavTab;
  metadata: DatasetMetadata;
  recordCount: number;
  onOpenMobileMenu: () => void;
  onUploadCsv: (file: File) => void;
  onExportReport: () => void;
}

const TAB_TITLES: Record<NavTab, string> = {
  overview: 'Platform Overview',
  dashboard: 'Population Dashboard',
  assessment: 'Preventive Risk Assessment',
  insights: 'Statistical Health Insights',
  explorer: 'Dataset Explorer',
  preventive: 'Preventive Care Guidance',
  about: 'About & Responsible AI Guidelines',
};

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  metadata,
  recordCount,
  onOpenMobileMenu,
  onUploadCsv,
  onExportReport,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadCsv(file);
      e.target.value = '';
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-[#091117]/90 backdrop-blur-md border-b border-[#192833] px-4 sm:px-6 lg:px-8 py-3.5">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden inline-flex items-center justify-center rounded-lg border border-[#233745] bg-[#0D1820] p-2 text-slate-300 hover:bg-[#14232E] hover:text-white focus-visible:outline-2 focus-visible:outline-emerald-500"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-base sm:text-lg font-semibold text-white truncate">
              {TAB_TITLES[activeTab]}
            </h1>
            <div className="flex items-center gap-2 text-xs text-slate-400 truncate">
              <span className="truncate">{metadata.shortName}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums shrink-0">{recordCount.toLocaleString()} records</span>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span className="hidden sm:inline shrink-0 text-emerald-400/90">
                {metadata.isSample ? 'Illustrative sample data' : 'User CSV data'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Upload CSV dataset"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-[#263C4B] bg-[#0F1B24] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-[#162733] hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-500"
          >
            <Upload className="h-3.5 w-3.5 text-emerald-400" />
            <span>Upload CSV</span>
          </button>
          <button
            type="button"
            onClick={onExportReport}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-400"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Export Report</span>
            <span className="sm:hidden">Report</span>
          </button>
        </div>
      </div>
    </header>
  );
};
