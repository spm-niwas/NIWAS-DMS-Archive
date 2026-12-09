import React, { useMemo } from 'react';
import { FileText, FolderOpen, Search, X } from 'lucide-react';
import { cleanString, getCategoryById } from '../data/initialData';
import type { ArchiveRecord, MasterCategory } from '../types/archive';

interface UserViewProps {
  records: ArchiveRecord[];
  masterCategories: MasterCategory[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onClearFilters: () => void;
  onOpenDrawer: (recordId: number) => void;
}

export const UserView: React.FC<UserViewProps> = ({
  records,
  masterCategories,
  searchQuery,
  onSearchChange,
  onClearFilters,
  onOpenDrawer,
}) => {
  const visibleRecords = useMemo(() => {
    const visibleIds = new Set(
      masterCategories.filter((c) => c.visibleToUsers).map((c) => Number(c.id))
    );
    return records.filter((r) => visibleIds.has(Number(r.list_id)));
  }, [records, masterCategories]);

  const tokens = useMemo(
    () =>
      cleanString(searchQuery)
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean),
    [searchQuery]
  );

  const filteredRecords = useMemo(() => {
    if (tokens.length === 0) return [];
    return visibleRecords.filter((rec) => {
      const cat = getCategoryById(masterCategories, rec.list_id);
      const isClosed = cleanString(rec.date_closed) !== '';
      const haystack = [
        `#${rec.id}`,
        rec.id,
        rec.comp_no,
        rec.efile_no,
        rec.hard_file_no,
        rec.subject,
        rec.volume_label,
        rec.financial_year,
        rec.created_date,
        rec.date_opened,
        rec.date_closed,
        isClosed ? 'closed' : 'open active',
        rec.department,
        rec.format_type,
        rec.pdf_stored_name,
        rec.drive_file_id,
        cat.id,
        cat.code,
        cat.name,
      ]
        .map((v) => cleanString(v).toLowerCase())
        .join(' ');

      return tokens.every((token) => haystack.includes(token));
    });
  }, [visibleRecords, tokens, masterCategories]);

  if (tokens.length === 0) {
    return (
      <section className="min-h-[calc(100vh-144px)] w-full flex items-center justify-center px-4">
        <div className="w-full max-w-2xl">
          <div className="relative">
            <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label="Search archive files across all metadata"
              placeholder="Search files across all metadata (subject, Comp No., E-File, year, department, category, PDF...)"
              className="w-full pl-12 pr-12 py-4 text-sm sm:text-base bg-white border border-slate-300 rounded-2xl shadow-sm focus:outline-none focus:ring-2 focus:ring-navy-700 focus:border-navy-700 transition"
            />
            {searchQuery !== '' && (
              <button
                type="button"
                onClick={onClearFilters}
                aria-label="Clear search"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-5">
      <div className="max-w-3xl mx-auto">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            autoFocus
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search archive files across all metadata"
            placeholder="Search files across all metadata..."
            className="w-full pl-11 pr-20 py-3.5 text-sm bg-white border border-slate-300 rounded-2xl shadow-sm focus:outline-none focus:ring-2 focus:ring-navy-700 focus:border-navy-700 transition"
          />
          <button
            type="button"
            onClick={onClearFilters}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg transition cursor-pointer"
          >
            Clear
          </button>
        </div>
        <div className="mt-2 px-1 text-xs text-slate-500 tabular-nums">
          Found <strong className="text-slate-800">{filteredRecords.length}</strong>{' '}
          {filteredRecords.length === 1 ? 'file' : 'files'} matching all tokens
        </div>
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
                {filteredRecords.map((rec) => {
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
                      className="cursor-pointer hover:bg-blue-50/50 transition"
                    >
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-500 align-top tabular-nums">
                        #{rec.id}
                      </td>
                      <td className="py-3.5 px-4 align-top space-y-1">
                        {comp && (
                          <div className="font-mono text-xs font-semibold text-navy-900 tabular-nums">
                            {comp}
                          </div>
                        )}
                        {efile && (
                          <div className="font-mono text-[11px] text-slate-600">
                            {efile}
                          </div>
                        )}
                        {hard && (
                          <div className="font-mono text-[10px] text-slate-400">
                            Hard: {hard}
                          </div>
                        )}
                        {!comp && !efile && !hard && (
                          <span className="text-[11px] italic text-slate-400">
                            Unnumbered File
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 align-top">
                        <p className="text-xs sm:text-sm font-medium text-slate-800 leading-snug line-clamp-2">
                          {cleanString(rec.subject)}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] text-slate-500">
                          {vol && (
                            <>
                              <span className="font-semibold text-indigo-700">
                                {vol}
                              </span>
                              <span aria-hidden="true">·</span>
                            </>
                          )}
                          {cleanString(rec.department) && (
                            <>
                              <span>{cleanString(rec.department)}</span>
                              <span aria-hidden="true">·</span>
                            </>
                          )}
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
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-14 px-6 text-center">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <FolderOpen className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900">
              No matching files found
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              No archive records matched all search tokens across their metadata.
            </p>
          </div>
        )}
      </div>
    </section>
  );
};
