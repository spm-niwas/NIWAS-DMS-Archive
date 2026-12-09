import React, { useMemo } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Download,
  FileText,
  FolderOpen,
  Layers,
  List,
  Search,
} from 'lucide-react';
import { cleanString, getCategoryById, normalizeGroupKey } from '../data/initialData';
import type {
  ArchiveRecord,
  DisplayMode,
  MasterCategory,
  StatusFilter,
} from '../types/archive';

interface UserViewProps {
  records: ArchiveRecord[];
  masterCategories: MasterCategory[];
  selectedListId: number | 'ALL';
  searchQuery: string;
  selectedFy: string;
  selectedStatus: StatusFilter;
  displayMode: DisplayMode;
  expandedGroups: Set<string>;
  onSelectListId: (id: number | 'ALL') => void;
  onSearchChange: (q: string) => void;
  onFyChange: (fy: string) => void;
  onStatusChange: (s: StatusFilter) => void;
  onDisplayModeChange: (m: DisplayMode) => void;
  onToggleGroup: (key: string) => void;
  onClearFilters: () => void;
  onOpenDrawer: (recordId: number) => void;
  onExportExcel: (filtered: ArchiveRecord[]) => void;
}

export const UserView: React.FC<UserViewProps> = ({
  records,
  masterCategories,
  selectedListId,
  searchQuery,
  selectedFy,
  selectedStatus,
  displayMode,
  expandedGroups,
  onSelectListId,
  onSearchChange,
  onFyChange,
  onStatusChange,
  onDisplayModeChange,
  onToggleGroup,
  onClearFilters,
  onOpenDrawer,
  onExportExcel,
}) => {
  const visibleCategories = useMemo(
    () => masterCategories.filter((c) => c.visibleToUsers),
    [masterCategories]
  );

  const visibleRecords = useMemo(() => {
    const visibleIds = new Set(visibleCategories.map((c) => Number(c.id)));
    return records.filter((r) => visibleIds.has(Number(r.list_id)));
  }, [records, visibleCategories]);

  const financialYears = useMemo(() => {
    return [
      ...new Set(records.map((r) => cleanString(r.financial_year)).filter(Boolean)),
    ]
      .sort()
      .reverse();
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = cleanString(searchQuery).toLowerCase();
    return visibleRecords.filter((rec) => {
      if (selectedListId !== 'ALL' && Number(rec.list_id) !== Number(selectedListId)) {
        return false;
      }
      if (selectedFy !== 'ALL' && cleanString(rec.financial_year) !== selectedFy) {
        return false;
      }
      const isClosed = cleanString(rec.date_closed) !== '';
      if (selectedStatus === 'OPEN' && isClosed) return false;
      if (selectedStatus === 'CLOSED' && !isClosed) return false;

      if (q) {
        const cat = getCategoryById(masterCategories, rec.list_id);
        const haystack = [
          rec.id,
          rec.comp_no,
          rec.efile_no,
          rec.hard_file_no,
          rec.subject,
          rec.volume_label,
          rec.financial_year,
          rec.pdf_stored_name,
          cat.name,
        ]
          .map((v) => cleanString(v).toLowerCase())
          .join(' ');
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    visibleRecords,
    selectedListId,
    selectedFy,
    selectedStatus,
    searchQuery,
    masterCategories,
  ]);

  const groupedEntries = useMemo(() => {
    if (displayMode !== 'grouped') return [];
    const groups = new Map<string, ArchiveRecord[]>();
    filteredRecords.forEach((rec) => {
      const key = normalizeGroupKey(rec);
      const list = groups.get(key) || [];
      list.push(rec);
      groups.set(key, list);
    });
    return Array.from(groups.entries());
  }, [filteredRecords, displayMode]);

  const hasActiveFilters =
    searchQuery !== '' ||
    selectedListId !== 'ALL' ||
    selectedFy !== 'ALL' ||
    selectedStatus !== 'ALL';

  const activeCategoryLabel =
    selectedListId === 'ALL'
      ? 'across all categories'
      : `in "${getCategoryById(masterCategories, selectedListId).name}"`;

  const renderRecordRow = (rec: ArchiveRecord, isChild = false) => {
    const cat = getCategoryById(masterCategories, rec.list_id);
    const isClosed = cleanString(rec.date_closed) !== '';
    const comp = cleanString(rec.comp_no);
    const efile = cleanString(rec.efile_no);
    const hard = cleanString(rec.hard_file_no);
    const vol = cleanString(rec.volume_label);

    return (
      <tr
        key={rec.id}
        onClick={() => onOpenDrawer(rec.id)}
        className={`cursor-pointer transition ${
          isChild ? 'bg-indigo-50/30 hover:bg-indigo-50/70' : 'hover:bg-blue-50/50'
        }`}
      >
        <td className="py-3.5 px-4 font-mono text-xs text-slate-500 align-top tabular-nums">
          {isChild && <span className="text-indigo-400 mr-1">↳</span>}#{rec.id}
        </td>
        <td className="py-3.5 px-4 align-top space-y-1">
          {comp && (
            <div className="font-mono text-xs font-semibold text-navy-900 tabular-nums">
              {comp}
            </div>
          )}
          {efile && (
            <div className="font-mono text-[11px] text-slate-600">{efile}</div>
          )}
          {hard && (
            <div className="font-mono text-[10px] text-slate-400">Hard: {hard}</div>
          )}
          {!comp && !efile && !hard && (
            <span className="text-[11px] italic text-slate-400">Unnumbered File</span>
          )}
        </td>
        <td className="py-3.5 px-4 align-top">
          <p className="text-xs sm:text-sm font-medium text-slate-800 leading-snug line-clamp-2">
            {cleanString(rec.subject)}
          </p>
          <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] text-slate-500">
            {vol && (
              <>
                <span className="font-semibold text-indigo-700">{vol}</span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span className="xl:hidden font-medium text-slate-600">{cat.code}</span>
            <span className="xl:hidden" aria-hidden="true">·</span>
            <span className="font-mono text-[10px] text-slate-400 truncate max-w-[200px]">
              {cleanString(rec.pdf_stored_name)}
            </span>
          </div>
        </td>
        <td className="py-3.5 px-4 align-top hidden xl:table-cell text-xs font-medium text-slate-700">
          {cat.code}
        </td>
        <td className="py-3.5 px-4 align-top text-xs font-medium text-slate-700 tabular-nums">
          {cleanString(rec.financial_year) || '—'}
        </td>
        <td className="py-3.5 px-4 align-top">
          {isClosed ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
              Closed
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
              Open
            </span>
          )}
        </td>
        <td className="py-3.5 px-4 align-top text-right">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenDrawer(rec.id);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-navy-900 text-navy-900 hover:text-white border border-slate-300 hover:border-navy-900 transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileText className="w-3.5 h-3.5 text-rose-600" />
            <span>View</span>
          </button>
        </td>
      </tr>
    );
  };

  return (
    <section className="space-y-5">
      {/* Global Search & View Controls Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by Subject, Comp No. (e.g., 15127), E-File No., Hard File No., Volume, or PDF UUID..."
              className="w-full pl-10 pr-20 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-700 focus:bg-white transition"
            />
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onClearFilters}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-200/80 px-2 py-1 rounded cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedFy}
              onChange={(e) => onFyChange(e.target.value)}
              aria-label="Filter by Financial Year"
              className="text-xs font-medium bg-white border border-slate-300 rounded-lg px-3 py-2.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-navy-700"
            >
              <option value="ALL">All Financial Years ({financialYears.length})</option>
              {financialYears.map((fy) => (
                <option key={fy} value={fy}>
                  {fy}
                </option>
              ))}
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => onStatusChange(e.target.value as StatusFilter)}
              aria-label="Filter by File Status"
              className="text-xs font-medium bg-white border border-slate-300 rounded-lg px-3 py-2.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-navy-700"
            >
              <option value="ALL">Status: All Files</option>
              <option value="OPEN">Status: Open (Active)</option>
              <option value="CLOSED">Status: Closed</option>
            </select>

            <div className="bg-slate-100 p-1 rounded-lg border border-slate-200 inline-flex items-center">
              <button
                type="button"
                onClick={() => onDisplayModeChange('flat')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
                  displayMode === 'flat'
                    ? 'bg-white text-navy-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>Flat List</span>
              </button>
              <button
                type="button"
                onClick={() => onDisplayModeChange('grouped')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
                  displayMode === 'grouped'
                    ? 'bg-white text-navy-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Group Volumes</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Two-Column Layout: Faceted Sidebar + Main Results Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-3 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-xs font-bold tracking-wide text-slate-700">
                Master Category Lists
              </h2>
              <span className="text-[11px] text-slate-500 font-medium tabular-nums">
                {visibleCategories.length} Lists
              </span>
            </div>
            <div className="p-2 space-y-1">
              <button
                type="button"
                onClick={() => onSelectListId('ALL')}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-xs flex items-center justify-between gap-2 transition cursor-pointer ${
                  selectedListId === 'ALL'
                    ? 'bg-navy-900 text-white font-semibold'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="truncate">All Accessible Categories</span>
                <span
                  className={`text-[11px] font-mono tabular-nums ${
                    selectedListId === 'ALL' ? 'text-amber-300' : 'text-slate-500'
                  }`}
                >
                  {visibleRecords.length}
                </span>
              </button>

              {visibleCategories.map((cat) => {
                const count = visibleRecords.filter(
                  (r) => Number(r.list_id) === Number(cat.id)
                ).length;
                const active = Number(selectedListId) === Number(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onSelectListId(cat.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg text-xs flex items-start justify-between gap-2 transition cursor-pointer ${
                      active
                        ? 'bg-navy-900 text-white font-semibold'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div className="min-w-0">
                      <div
                        className={`text-[10px] font-bold tracking-wider ${
                          active ? 'text-amber-300' : 'text-slate-400'
                        }`}
                      >
                        List #{cat.id}
                      </div>
                      <div className="leading-snug mt-0.5 line-clamp-2">{cat.name}</div>
                    </div>
                    <span
                      className={`text-[11px] font-mono tabular-nums shrink-0 mt-0.5 ${
                        active ? 'text-white' : 'text-slate-500'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2.5">
            <h3 className="text-xs font-bold tracking-wide text-slate-700">
              Archive Conventions
            </h3>
            <ul className="text-xs text-slate-600 space-y-2">
              <li>
                <strong className="text-emerald-700">Open</strong> · Files with no{' '}
                <code className="font-mono text-[11px]">date_closed</code> recorded.
              </li>
              <li>
                <strong className="text-slate-700">Closed</strong> · Archived files with a
                recorded closure date.
              </li>
              <li>
                Use <strong>Group Volumes</strong> to collapse multi-volume files (Vol I,
                II, III) by Comp/E-File No.
              </li>
            </ul>
          </div>
        </aside>

        <div className="lg:col-span-9 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="text-sm text-slate-600">
              Showing{' '}
              <strong className="text-slate-900 tabular-nums">
                {filteredRecords.length}
              </strong>{' '}
              records <span className="text-slate-500">{activeCategoryLabel}</span>
            </div>
            <button
              type="button"
              onClick={() => onExportExcel(filteredRecords)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-navy-900 bg-white border border-slate-300 hover:border-slate-400 px-3 py-1.5 rounded-lg transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>Export Filtered (.xlsx)</span>
            </button>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            {filteredRecords.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold tracking-wide text-slate-600">
                      <th className="py-3 px-4 w-16">ID</th>
                      <th className="py-3 px-4 w-44">File Identifiers</th>
                      <th className="py-3 px-4">Subject &amp; Volume</th>
                      <th className="py-3 px-4 w-40 hidden xl:table-cell">Category List</th>
                      <th className="py-3 px-4 w-24">FY</th>
                      <th className="py-3 px-4 w-24">Status</th>
                      <th className="py-3 px-4 w-28 text-right">Document</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {displayMode === 'flat'
                      ? filteredRecords.map((rec) => renderRecordRow(rec, false))
                      : groupedEntries.map(([key, items]) => {
                          if (items.length === 1) {
                            return renderRecordRow(items[0], false);
                          }
                          const first = items[0];
                          const isExpanded = expandedGroups.has(key);
                          const cat = getCategoryById(masterCategories, first.list_id);
                          const identifier =
                            cleanString(first.comp_no) || cleanString(first.efile_no);

                          return (
                            <React.Fragment key={key}>
                              <tr
                                onClick={() => onToggleGroup(key)}
                                className="cursor-pointer bg-slate-50/90 hover:bg-indigo-50/60 transition"
                              >
                                <td className="py-3.5 px-4 font-mono text-xs font-bold text-indigo-700 align-top">
                                  {isExpanded ? (
                                    <ChevronDown className="w-4 h-4 inline" />
                                  ) : (
                                    <ChevronRight className="w-4 h-4 inline" />
                                  )}
                                </td>
                                <td className="py-3.5 px-4 align-top">
                                  <div className="font-mono text-xs font-bold text-navy-900">
                                    {identifier}
                                  </div>
                                  <div className="mt-1 text-[11px] font-semibold text-indigo-700 inline-flex items-center gap-1">
                                    <Layers className="w-3 h-3" />
                                    <span className="tabular-nums">{items.length} Volumes</span>
                                  </div>
                                </td>
                                <td className="py-3.5 px-4 align-top">
                                  <p className="text-xs sm:text-sm font-semibold text-slate-900 line-clamp-1">
                                    {cleanString(first.subject)}
                                  </p>
                                  <div className="text-[11px] text-indigo-700 font-medium mt-1">
                                    Click to {isExpanded ? 'collapse' : 'expand'} volumes:{' '}
                                    {items
                                      .map((i) => cleanString(i.volume_label) || `#${i.id}`)
                                      .join(', ')}
                                  </div>
                                </td>
                                <td className="py-3.5 px-4 align-top hidden xl:table-cell text-xs font-medium text-slate-700">
                                  {cat.code}
                                </td>
                                <td className="py-3.5 px-4 align-top text-xs text-slate-600">
                                  Multi-FY
                                </td>
                                <td className="py-3.5 px-4 align-top text-xs font-semibold text-indigo-700">
                                  Thread
                                </td>
                                <td className="py-3.5 px-4 align-top text-right">
                                  <button
                                    type="button"
                                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 transition cursor-pointer"
                                  >
                                    {isExpanded ? 'Collapse' : 'Expand'}
                                  </button>
                                </td>
                              </tr>
                              {isExpanded &&
                                items.map((subRec) => renderRecordRow(subRec, true))}
                            </React.Fragment>
                          );
                        })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-16 px-6 text-center">
                <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                  <FolderOpen className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900">
                  No matching archive records found
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                  Try adjusting your search keywords, clearing the Financial Year filter, or
                  selecting &ldquo;All Accessible Categories&rdquo; on the left.
                </p>
                <button
                  type="button"
                  onClick={onClearFilters}
                  className="mt-4 px-4 py-2 bg-navy-900 text-white text-xs font-medium rounded-lg hover:bg-navy-800 transition cursor-pointer"
                >
                  Reset All Filters
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
