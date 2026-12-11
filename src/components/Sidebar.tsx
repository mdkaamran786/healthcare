import React from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  Compass,
  Database,
  HeartPulse,
  LayoutDashboard,
  X,
} from 'lucide-react';
import { DatasetId, NavTab } from '../types/analytics';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  activeDatasetId: DatasetId;
  onSelectDataset: (id: DatasetId) => void;
  customDatasetName: string | null;
  targetColumn: string;
  candidateTargets: string[];
  onChangeTarget: (col: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: Compass },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'assessment', label: 'Risk Assessment', icon: ClipboardCheck },
  { id: 'insights', label: 'Health Insights', icon: BarChart3 },
  { id: 'explorer', label: 'Data Explorer', icon: Database },
  { id: 'preventive', label: 'Preventive Care', icon: HeartPulse },
  { id: 'about', label: 'About & Guidelines', icon: BookOpen },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  activeDatasetId,
  onSelectDataset,
  customDatasetName,
  targetColumn,
  candidateTargets,
  onChangeTarget,
  mobileOpen,
  onCloseMobile,
}) => {
  const sidebarBody = (
    <div className="flex h-full flex-col bg-[#091117] text-slate-200 select-none">
      {/* Brand Lockup */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-[#192833]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
            <Activity className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-lg font-bold tracking-tight text-white truncate">
              VitalLens
            </div>
            <div className="text-xs text-emerald-400/80 truncate">
              Healthcare Risk Intelligence
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden rounded-md p-1.5 text-slate-400 hover:bg-[#13202A] hover:text-white focus-visible:outline-2 focus-visible:outline-emerald-400"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
        <div className="px-3 pb-2 text-xs font-medium text-slate-400">
          Platform Views
        </div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-emerald-400 whitespace-nowrap ${
                isActive
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'text-slate-300 hover:bg-[#121F29] hover:text-white'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}

        {/* Dataset Switcher */}
        <div className="pt-6 mt-6 border-t border-[#192833] px-2 space-y-3">
          <div>
            <label
              htmlFor="sidebar-dataset-select"
              className="block text-xs font-medium text-slate-400 mb-1.5"
            >
              Active Cohort Dataset
            </label>
            <select
              id="sidebar-dataset-select"
              value={activeDatasetId}
              onChange={(e) => onSelectDataset(e.target.value as DatasetId)}
              className="w-full rounded-lg border border-[#233745] bg-[#0D1820] px-3 py-2 text-xs font-medium text-slate-100 focus:border-emerald-500 focus:outline-none"
            >
              <option value="stroke">Stroke Prediction (Sample)</option>
              <option value="diabetes">Diabetes Indicators (Sample)</option>
              <option value="air_quality">Air Quality & Health (Sample)</option>
              {customDatasetName && (
                <option value="custom">Uploaded: {customDatasetName}</option>
              )}
            </select>
          </div>

          {candidateTargets.length > 0 && (
            <div>
              <label
                htmlFor="sidebar-target-select"
                className="block text-xs font-medium text-slate-400 mb-1.5"
              >
                Outcome Target Column
              </label>
              <select
                id="sidebar-target-select"
                value={targetColumn}
                onChange={(e) => onChangeTarget(e.target.value)}
                className="w-full rounded-lg border border-[#233745] bg-[#0D1820] px-3 py-2 text-xs font-mono text-slate-200 focus:border-emerald-500 focus:outline-none"
              >
                {candidateTargets.map((col) => (
                  <option key={col} value={col}>
                    {col}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </nav>

      {/* Educational Notice Footer */}
      <div className="border-t border-[#192833] px-5 py-4 text-xs leading-relaxed text-slate-400">
        <p className="font-medium text-slate-200 mb-1">Preventive Awareness Only</p>
        <p>
          Educational analytics for VERTECHX 13.0. Not a medical diagnosis or clinical decision tool.
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#192833] h-screen sticky top-0">
        {sidebarBody}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {sidebarBody}
          </div>
        </div>
      )}
    </>
  );
};
