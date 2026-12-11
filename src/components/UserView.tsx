import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  HardDrive,
  Info,
  Search,
  X,
} from 'lucide-react';
import { cleanString, getCategoryById } from '../data/initialData';
import {
  extractDriveFileId,
  fetchDrivePdfBlobUrl,
  isDirectPdfUrl,
  resolveDriveFileIdByName,
} from '../services/driveResolver';
import type { ArchiveRecord, MasterCategory } from '../types/archive';

interface UserViewProps {
  records: ArchiveRecord[];
  masterCategories: MasterCategory[];
  searchQuery: string;
  repositoryDriveUrl: string;
  driveAccessToken: string | null;
  homeResetKey?: number;
  onSearchChange: (q: string) => void;
  onClearFilters: () => void;
  onConnectGoogleDrive: () => void;
  onClearDriveToken: () => void;
  onToast: (message: string, type?: 'success' | 'warning' | 'error') => void;
}

export const UserView: React.FC<UserViewProps> = ({
  records,
  masterCategories,
  searchQuery,
  repositoryDriveUrl,
  driveAccessToken,
  homeResetKey = 0,
  onSearchChange,
  onClearFilters,
  onConnectGoogleDrive,
  onClearDriveToken,
  onToast,
}) => {
  const [selectedRecordId, setSelectedRecordId] = useState<number | null>(null);
  const [profileExpanded, setProfileExpanded] = useState(false);
  const [resolvedDriveId, setResolvedDriveId] = useState('');
  const [driveBlobUrl, setDriveBlobUrl] = useState('');
  const [isResolvingPdf, setIsResolvingPdf] = useState(false);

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

  const selectedRecord = useMemo(
    () =>
      selectedRecordId !== null
        ? visibleRecords.find((r) => Number(r.id) === Number(selectedRecordId)) || null
        : null,
    [visibleRecords, selectedRecordId]
  );

  // Clear selection when returning home or clearing search
  useEffect(() => {
    if (homeResetKey > 0) {
      setSelectedRecordId(null);
      setProfileExpanded(false);
    }
  }, [homeResetKey]);

  useEffect(() => {
    if (tokens.length === 0) {
      setSelectedRecordId(null);
      setProfileExpanded(false);
    }
  }, [tokens.length]);

  useEffect(() => {
    setProfileExpanded(false);
  }, [selectedRecordId]);

  useEffect(() => {
    if (!selectedRecord) {
      setResolvedDriveId('');
      setIsResolvingPdf(false);
      return;
    }

    const explicitId =
      extractDriveFileId(selectedRecord.drive_file_id) ||
      extractDriveFileId(selectedRecord.pdf_stored_name);

    if (explicitId) {
      setResolvedDriveId(explicitId);
      setIsResolvingPdf(false);
      return;
    }

    if (isDirectPdfUrl(selectedRecord.pdf_stored_name)) {
      setResolvedDriveId('');
      setIsResolvingPdf(false);
      return;
    }

    let cancelled = false;
    setResolvedDriveId('');
    setIsResolvingPdf(true);
    void resolveDriveFileIdByName(
      repositoryDriveUrl,
      cleanString(selectedRecord.pdf_stored_name),
      driveAccessToken,
      onClearDriveToken
    ).then((foundId) => {
      if (!cancelled) {
        setResolvedDriveId(foundId);
        setIsResolvingPdf(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [selectedRecord, repositoryDriveUrl, driveAccessToken, onClearDriveToken]);

  const activeSelectedDriveId = useMemo(() => {
    if (!selectedRecord) return '';
    return (
      resolvedDriveId ||
      extractDriveFileId(selectedRecord.drive_file_id) ||
      extractDriveFileId(selectedRecord.pdf_stored_name)
    );
  }, [selectedRecord, resolvedDriveId]);

  useEffect(() => {
    if (!activeSelectedDriveId || !driveAccessToken) {
      setDriveBlobUrl('');
      return;
    }

    let cancelled = false;
    let createdUrl = '';
    void fetchDrivePdfBlobUrl(
      activeSelectedDriveId,
      driveAccessToken,
      onClearDriveToken
    ).then((url) => {
      if (cancelled) {
        if (url) URL.revokeObjectURL(url);
        return;
      }
      if (url) {
        createdUrl = url;
        setDriveBlobUrl(url);
      } else {
        setDriveBlobUrl('');
      }
    });

    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [activeSelectedDriveId, driveAccessToken, onClearDriveToken]);

  const handleSelectRecord = (recordId: number) => {
    setSelectedRecordId(recordId);
    setProfileExpanded(false);
  };

  const handleDownloadPdf = (rec: ArchiveRecord) => {
    const filename = cleanString(rec.pdf_stored_name) || `archive_record_${rec.id}.pdf`;
    if (driveBlobUrl && Number(rec.id) === Number(selectedRecordId)) {
      const a = document.createElement('a');
      a.href = driveBlobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      onToast(`Downloaded "${filename}"`);
      return;
    }
    const activeDriveId =
      resolvedDriveId ||
      extractDriveFileId(rec.drive_file_id) ||
      extractDriveFileId(rec.pdf_stored_name);
    if (activeDriveId) {
      const a = document.createElement('a');
      a.href = `https://drive.google.com/uc?export=download&id=${activeDriveId}`;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      onToast(`Downloading "${filename}"`);
      return;
    }
    if (isDirectPdfUrl(rec.pdf_stored_name)) {
      const a = document.createElement('a');
      a.href = cleanString(rec.pdf_stored_name);
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      onToast(`Downloading "${filename}"`);
      return;
    }
    onToast('Actual PDF file is not linked to Google Drive yet.', 'warning');
  };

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

  if (selectedRecord) {
    const cat = getCategoryById(masterCategories, selectedRecord.list_id);
    const isClosed = cleanString(selectedRecord.date_closed) !== '';
    const activeDriveId = activeSelectedDriveId;
    const directPdfUrl = isDirectPdfUrl(selectedRecord.pdf_stored_name)
      ? cleanString(selectedRecord.pdf_stored_name)
      : '';
    const actualPdfSrc =
      driveBlobUrl ||
      (activeDriveId
        ? `https://drive.google.com/file/d/${activeDriveId}/preview`
        : directPdfUrl);

    return (
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs flex flex-col">
        {/* Light File Header Bar */}
        <div className="px-4 sm:px-6 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500">
              <span className="tabular-nums font-semibold text-navy-900">
                Record #{selectedRecord.id}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{cat.name}</span>
            </div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 leading-snug mt-0.5">
              {cleanString(selectedRecord.subject)}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <button
              type="button"
              onClick={() => setProfileExpanded((prev) => !prev)}
              aria-expanded={profileExpanded}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition cursor-pointer"
            >
              <Info className="w-3.5 h-3.5 text-navy-700" />
              <span>Profile</span>
              <ChevronDown
                className={`w-3 h-3 text-slate-500 transition-transform ${
                  profileExpanded ? 'rotate-180' : ''
                }`}
              />
            </button>
            <button
              type="button"
              onClick={() => handleDownloadPdf(selectedRecord)}
              disabled={!actualPdfSrc}
              title={actualPdfSrc ? 'Download PDF' : 'Actual PDF not linked yet'}
              aria-label="Download PDF"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none text-slate-700 text-xs font-semibold transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedRecordId(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          </div>
        </div>

        {/* Collapsible Profile View below File Header */}
        {profileExpanded && (
          <div className="px-4 sm:px-6 py-4 bg-slate-50/70 border-b border-slate-200 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 block">
                  Archive ID &amp; Status
                </span>
                <span className="font-semibold text-slate-800 tabular-nums">
                  #{selectedRecord.id} ·{' '}
                  {isClosed
                    ? `Closed (${cleanString(selectedRecord.date_closed)})`
                    : 'Open / Active'}
                </span>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 block">
                  Computer / E-File / Hard File No.
                </span>
                <span className="font-mono font-semibold text-slate-800">
                  {[
                    cleanString(selectedRecord.comp_no),
                    cleanString(selectedRecord.efile_no),
                    cleanString(selectedRecord.hard_file_no),
                  ]
                    .filter(Boolean)
                    .join(' / ') || 'Unnumbered'}
                </span>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 block">
                  Category &amp; Volume
                </span>
                <span className="font-semibold text-slate-800">
                  {cat.name}
                  {cleanString(selectedRecord.volume_label)
                    ? ` · ${cleanString(selectedRecord.volume_label)}`
                    : ''}
                </span>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 block">
                  FY, Dates &amp; Department
                </span>
                <span className="font-semibold text-slate-800 tabular-nums">
                  {cleanString(selectedRecord.financial_year) || '—'} ·{' '}
                  {cleanString(selectedRecord.department) || 'SPM-NIWAS'}
                  {cleanString(selectedRecord.date_opened)
                    ? ` · Opened ${cleanString(selectedRecord.date_opened)}`
                    : ''}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Single-Pane Actual File Viewer */}
        <div className="bg-slate-700 p-3 sm:p-4">
          <div className="flex items-center justify-between text-[11px] text-slate-200 mb-2 px-1">
            <span className="flex items-center gap-1.5 font-medium">
              <FileText className="w-3.5 h-3.5 text-rose-400" />
              <span className="font-mono">
                {cleanString(selectedRecord.pdf_stored_name) || 'document.pdf'}
              </span>
            </span>
            <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-300 font-mono text-[10px]">
              {activeDriveId
                ? 'Live Google Drive PDF'
                : directPdfUrl
                  ? 'Actual PDF Document'
                  : isResolvingPdf
                    ? 'Locating PDF in Drive...'
                    : 'Drive File ID Required'}
            </span>
          </div>

          {actualPdfSrc ? (
            <iframe
              src={actualPdfSrc}
              title="Actual Scanned PDF Document Viewer"
              className="w-full h-[680px] rounded-lg border border-slate-600 bg-white shadow-lg"
            />
          ) : (
            <div className="w-full h-[420px] rounded-lg border border-slate-600 bg-slate-800/90 text-slate-100 flex flex-col items-center justify-center p-6 text-center">
              <FileText className="w-10 h-10 text-slate-400 mb-3" />
              <h3 className="text-sm font-semibold text-white">
                {isResolvingPdf
                  ? 'Searching Google Drive repository for this PDF...'
                  : 'Actual scanned PDF is not linked for inline preview yet'}
              </h3>
              <p className="text-xs text-slate-300 mt-1.5 max-w-md leading-relaxed">
                Stored file:{' '}
                <code className="font-mono text-amber-300">
                  {cleanString(selectedRecord.pdf_stored_name) || 'Not specified'}
                </code>
                .{' '}
                {!isResolvingPdf && !driveAccessToken
                  ? 'Connect Google Drive to load this PDF from your repository folder.'
                  : !isResolvingPdf
                    ? 'This filename was not found in the configured Google Drive folder or has not been linked yet.'
                    : ''}
              </p>
              {!isResolvingPdf && (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                  {!driveAccessToken && (
                    <button
                      type="button"
                      onClick={onConnectGoogleDrive}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition cursor-pointer"
                    >
                      <HardDrive className="w-3.5 h-3.5" />
                      <span>Connect Google Drive</span>
                    </button>
                  )}
                  {repositoryDriveUrl && (
                    <a
                      href={repositoryDriveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition"
                    >
                      <HardDrive className="w-3.5 h-3.5" />
                      <span>Open DMS Folder in Google Drive</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              )}
            </div>
          )}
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
                      onClick={() => handleSelectRecord(rec.id)}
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
                            handleSelectRecord(rec.id);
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
