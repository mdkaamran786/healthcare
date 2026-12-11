import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChevronLeft, ChevronRight, Download, Search, SlidersHorizontal } from 'lucide-react';
import { DatasetAnalysisResult } from '../types/analytics';
import { downloadCsvFile } from '../utils/exportUtils';
import { formatColumnLabel, isMissingValue } from '../utils/mlEngine';

interface ExplorerTabProps {
  analysis: DatasetAnalysisResult;
}

export const ExplorerTab: React.FC<ExplorerTabProps> = ({ analysis }) => {
  const { metadata, rows, columns } = analysis;

  const [searchQuery, setSearchQuery] = useState('');
  const [filterCol, setFilterCol] = useState<string>('all');
  const [filterVal, setFilterVal] = useState<string>('all');
  const [visibleCols, setVisibleCols] = useState<string[]>(() =>
    columns.slice(0, 8).map((c) => c.name)
  );
  const [showColPicker, setShowColPicker] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const numericColumns = useMemo(
    () => columns.filter((c) => c.type === 'numeric' && !c.name.toLowerCase().includes('id')),
    [columns]
  );

  const [scatterX, setScatterX] = useState<string>(numericColumns[0]?.name ?? columns[0]?.name ?? '');
  const [scatterY, setScatterY] = useState<string>(
    numericColumns[1]?.name ?? numericColumns[0]?.name ?? columns[0]?.name ?? ''
  );

  useEffect(() => {
    setVisibleCols(columns.slice(0, 9).map((c) => c.name));
    setSearchQuery('');
    setFilterCol('all');
    setFilterVal('all');
    setPage(1);
    setScatterX(numericColumns[0]?.name ?? columns[0]?.name ?? '');
    setScatterY(numericColumns[1]?.name ?? numericColumns[0]?.name ?? columns[0]?.name ?? '');
  }, [analysis.metadata.id, analysis.metadata.name, columns, numericColumns]);

  const filterableColumns = useMemo(
    () => columns.filter((c) => c.type === 'categorical' || c.type === 'binary'),
    [columns]
  );

  const filterValueOptions = useMemo(() => {
    if (filterCol === 'all') return [];
    const vals = new Set<string>();
    for (const r of rows) {
      const v = r[filterCol];
      if (!isMissingValue(v)) vals.add(String(v).trim());
    }
    return [...vals].sort().slice(0, 20);
  }, [filterCol, rows]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((row) => {
      if (filterCol !== 'all' && filterVal !== 'all') {
        const cell = row[filterCol];
        if (isMissingValue(cell) || String(cell).trim() !== filterVal) return false;
      }
      if (q === '') return true;
      return Object.values(row).some((val) =>
        val !== null && val !== undefined && String(val).toLowerCase().includes(q)
      );
    });
  }, [rows, searchQuery, filterCol, filterVal]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const scatterPoints = useMemo(() => {
    if (!scatterX || !scatterY) return [];
    return filteredRows
      .slice(0, 250)
      .map((r) => ({
        x: Number(r[scatterX]),
        y: Number(r[scatterY]),
      }))
      .filter((pt) => Number.isFinite(pt.x) && Number.isFinite(pt.y));
  }, [filteredRows, scatterX, scatterY]);

  const missingChartData = useMemo(
    () =>
      columns.map((c) => ({
        name: c.label,
        missingPct: c.missingPct,
        missingCount: c.missingCount,
      })),
    [columns]
  );

  const toggleColumn = (colName: string) => {
    setVisibleCols((prev) =>
      prev.includes(colName)
        ? prev.length > 1
          ? prev.filter((c) => c !== colName)
          : prev
        : [...prev, colName]
    );
  };

  const handleDownloadFiltered = () => {
    const projected = filteredRows.map((row) => {
      const out: Record<string, unknown> = {};
      for (const col of visibleCols) out[col] = row[col];
      return out as typeof row;
    });
    const slug = metadata.shortName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadCsvFile(projected, `vitallens-${slug}-filtered.csv`);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-white">{metadata.name}</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {metadata.sourceLabel} · {metadata.sourceUrlLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadFiltered}
            className="inline-flex items-center gap-2 rounded-lg border border-[#263C4B] bg-[#101C24] px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-[#162733] transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5 text-emerald-400" />
            <span>Download Filtered CSV ({filteredRows.length})</span>
          </button>
        </div>
        <p className="mt-3 text-sm text-slate-300 leading-relaxed">{metadata.description}</p>
      </div>

      <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] overflow-hidden">
        <div className="p-4 border-b border-[#182832] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search any record value..."
                className="w-full rounded-lg border border-[#233745] bg-[#081016] pl-9 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <select
              value={filterCol}
              onChange={(e) => {
                setFilterCol(e.target.value);
                setFilterVal('all');
                setPage(1);
              }}
              aria-label="Filter by column"
              className="rounded-lg border border-[#233745] bg-[#081016] px-3 py-1.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
            >
              <option value="all">Filter column: All</option>
              {filterableColumns.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.label}
                </option>
              ))}
            </select>

            {filterCol !== 'all' && (
              <select
                value={filterVal}
                onChange={(e) => {
                  setFilterVal(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter value"
                className="rounded-lg border border-[#233745] bg-[#081016] px-3 py-1.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
              >
                <option value="all">All values</option>
                {filterValueOptions.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setShowColPicker((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#233745] bg-[#101C24] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-[#162733]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-emerald-400" />
              <span>Columns ({visibleCols.length}/{columns.length})</span>
            </button>

            {showColPicker && (
              <div className="absolute right-0 mt-2 w-60 max-h-72 overflow-y-auto rounded-xl border border-[#233745] bg-[#0B151D] p-3 shadow-2xl z-20 space-y-1.5">
                {columns.map((c) => (
                  <label key={c.name} className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer py-1">
                    <input
                      type="checkbox"
                      checked={visibleCols.includes(c.name)}
                      onChange={() => toggleColumn(c.name)}
                      className="rounded border-[#2B4352] bg-[#081016] text-emerald-500 focus:ring-emerald-500"
                    />
                    <span className="truncate">{c.label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0A1218] border-b border-[#182832] text-slate-400">
                {visibleCols.map((col) => (
                  <th key={col} className="px-4 py-2.5 font-semibold whitespace-nowrap">
                    {formatColumnLabel(col)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#15222C]">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={visibleCols.length} className="px-4 py-10 text-center text-slate-400">
                    No matching records found for the current search or filter criteria.
                  </td>
                </tr>
              ) : (
                pageRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#111E28] transition-colors">
                    {visibleCols.map((col) => {
                      const val = row[col];
                      const missing = isMissingValue(val);
                      const isNum = typeof val === 'number';
                      return (
                        <td
                          key={col}
                          className={`px-4 py-2.5 whitespace-nowrap ${
                            isNum ? 'font-mono tabular-nums text-slate-200' : 'text-slate-300'
                          }`}
                        >
                          {missing ? <span className="text-amber-400 font-mono">null</span> : String(val)}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-[#182832] flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex items-center gap-2 tabular-nums">
            <span>
              Showing {filteredRows.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
              {Math.min(safePage * pageSize, filteredRows.length)} of {filteredRows.length} rows
            </span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              aria-label="Rows per page"
              className="rounded border border-[#233745] bg-[#081016] px-1.5 py-0.5 text-xs text-slate-200"
            >
              <option value={15}>15 / page</option>
              <option value={30}>30 / page</option>
              <option value={50}>50 / page</option>
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded border border-[#233745] bg-[#0A1218] px-2.5 py-1 text-slate-200 hover:bg-[#13202B] disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Prev</span>
            </button>
            <span className="px-2 font-mono tabular-nums text-slate-300">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded border border-[#233745] bg-[#0A1218] px-2.5 py-1 text-slate-200 hover:bg-[#13202B] disabled:opacity-40"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Interactive Feature Scatter
              </h3>
              <p className="text-xs text-slate-400">Compare any two numeric features across filtered records</p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={scatterX}
                onChange={(e) => setScatterX(e.target.value)}
                aria-label="X-axis feature"
                className="rounded-lg border border-[#233745] bg-[#081016] px-2.5 py-1 text-xs text-slate-200"
              >
                {numericColumns.map((c) => (
                  <option key={c.name} value={c.name}>
                    X: {c.label}
                  </option>
                ))}
              </select>
              <select
                value={scatterY}
                onChange={(e) => setScatterY(e.target.value)}
                aria-label="Y-axis feature"
                className="rounded-lg border border-[#233745] bg-[#081016] px-2.5 py-1 text-xs text-slate-200"
              >
                {numericColumns.map((c) => (
                  <option key={c.name} value={c.name}>
                    Y: {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#182832" />
                <XAxis
                  type="number"
                  dataKey="x"
                  name={formatColumnLabel(scatterX)}
                  tick={{ fontSize: 11, fill: '#94A3B8' }}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  name={formatColumnLabel(scatterY)}
                  tick={{ fontSize: 11, fill: '#94A3B8' }}
                />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  contentStyle={{
                    backgroundColor: '#0A131A',
                    borderRadius: '8px',
                    border: '1px solid #1E333B',
                    color: '#F1F5F9',
                    fontSize: '12px',
                  }}
                />
                <Scatter data={scatterPoints} fill="#10B981" fillOpacity={0.65} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] p-5">
          <h3 className="font-display text-base font-semibold text-white">
            Missing-Value Analysis by Column
          </h3>
          <p className="text-xs text-slate-400 mt-0.5 mb-4">
            Percentage of null / missing entries per column prior to median/mode imputation
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={missingChartData} margin={{ top: 8, right: 12, left: -16, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#182832" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: '#94A3B8' }}
                  interval={0}
                  angle={-25}
                  textAnchor="end"
                  height={48}
                />
                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} unit="%" />
                <Tooltip
                  formatter={(value, _name, props) => [
                    `${value}% (${props.payload.missingCount} rows)`,
                    'Missing',
                  ]}
                  contentStyle={{
                    backgroundColor: '#0A131A',
                    borderRadius: '8px',
                    border: '1px solid #1E333B',
                    color: '#F1F5F9',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="missingPct" fill="#F59E0B" radius={[4, 4, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-[#1B2A34] bg-[#0D161D] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#182832]">
          <h3 className="font-display text-base font-semibold text-white">
            Descriptive Statistical Summaries
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Computed across all {analysis.totalRecords} records in {metadata.shortName}
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0A1218] border-b border-[#182832] text-slate-400">
                <th className="px-4 py-2.5 font-semibold">Column</th>
                <th className="px-4 py-2.5 font-semibold">Type</th>
                <th className="px-4 py-2.5 font-semibold text-right">Missing</th>
                <th className="px-4 py-2.5 font-semibold text-right">Unique</th>
                <th className="px-4 py-2.5 font-semibold text-right">Mean</th>
                <th className="px-4 py-2.5 font-semibold text-right">Median</th>
                <th className="px-4 py-2.5 font-semibold text-right">Std Dev</th>
                <th className="px-4 py-2.5 font-semibold text-right">Min / Max</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#15222C]">
              {columns.map((c) => (
                <tr key={c.name} className="hover:bg-[#111E28]">
                  <td className="px-4 py-2.5 font-medium text-white whitespace-nowrap">{c.label}</td>
                  <td className="px-4 py-2.5 text-slate-400 capitalize">{c.type}</td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-300">
                    {c.missingCount} ({c.missingPct}%)
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-300">
                    {c.uniqueCount}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-300">
                    {c.mean !== undefined ? c.mean : '—'}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-300">
                    {c.median !== undefined ? c.median : '—'}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-300">
                    {c.stdDev !== undefined ? c.stdDev : '—'}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-300 whitespace-nowrap">
                    {c.min !== undefined && c.max !== undefined ? `${c.min} / ${c.max}` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
