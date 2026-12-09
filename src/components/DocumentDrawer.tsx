import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  HardDrive,
  Pencil,
  X,
} from 'lucide-react';
import {
  buildDummyPdfBlobUrl,
  cleanString,
  getCategoryById,
} from '../data/initialData';
import type { ArchiveRecord, MasterCategory } from '../types/archive';

interface DocumentDrawerProps {
  record: ArchiveRecord | null;
  masterCategories: MasterCategory[];
  repositoryDriveUrl: string;
  brandLogoDataUrl: string;
  onClose: () => void;
  onEditMetadata: (recordId: number) => void;
  onSaveDriveFileId: (recordId: number, driveFileId: string) => void;
  onToast: (message: string, type?: 'success' | 'warning' | 'error') => void;
}

export const DocumentDrawer: React.FC<DocumentDrawerProps> = ({
  record,
  masterCategories,
  repositoryDriveUrl,
  brandLogoDataUrl,
  onClose,
  onEditMetadata,
  onSaveDriveFileId,
  onToast,
}) => {
  const [driveInput, setDriveInput] = useState('');
  const [previewMode, setPreviewMode] = useState<'cover' | 'pdf'>('cover');
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string>('');

  useEffect(() => {
    if (record) {
      setDriveInput(cleanString(record.drive_file_id));
      setPreviewMode('cover');
    }
  }, [record]);

  useEffect(() => {
    if (!record || previewMode !== 'pdf' || cleanString(record.drive_file_id)) {
      setPdfBlobUrl('');
      return;
    }
    const url = buildDummyPdfBlobUrl(record, masterCategories);
    setPdfBlobUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [record, previewMode, masterCategories]);

  if (!record) return null;

  const cat = getCategoryById(masterCategories, record.list_id);
  const isClosed = cleanString(record.date_closed) !== '';
  const driveId = cleanString(record.drive_file_id);
  const fileRef =
    [
      cleanString(record.comp_no),
      cleanString(record.efile_no),
      cleanString(record.hard_file_no),
    ]
      .filter(Boolean)
      .join(' · ') || `Archive ID #${record.id}`;

  const handleCopyUuid = async () => {
    const uuidText = cleanString(record.pdf_stored_name);
    try {
      await navigator.clipboard.writeText(uuidText);
    } catch {
      const temp = document.createElement('input');
      temp.value = uuidText;
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      document.body.removeChild(temp);
    }
    onToast(`Copied "${uuidText}" — paste in Drive folder search`);
  };

  const handleDownloadPdf = () => {
    const filename = cleanString(record.pdf_stored_name) || `archive_record_${record.id}.pdf`;
    if (driveId) {
      window.open(
        `https://drive.google.com/uc?export=download&id=${driveId}`,
        '_blank',
        'noopener,noreferrer'
      );
      onToast(`Downloading "${filename}"`);
      return;
    }
    const url = buildDummyPdfBlobUrl(record, masterCategories);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onToast(`Downloaded "${filename}"`);
  };

  return (
    <div className="fixed inset-0 z-50">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
      />

      {/* Drawer Panel */}
      <div className="fixed inset-y-0 right-0 max-w-5xl w-full bg-white shadow-2xl flex flex-col border-l border-slate-200 z-10">
        {/* Top Bar */}
        <div className="px-6 py-4 bg-navy-900 text-white flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-amber-300 font-medium">
              <span className="tabular-nums">Record #{record.id}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{cat.name}</span>
            </div>
            <h2 className="text-sm sm:text-base font-bold text-white truncate mt-0.5">
              {cleanString(record.subject)}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onEditMetadata(record.id)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-navy-800 hover:bg-navy-700 text-slate-100 border border-navy-700 inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit Metadata</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Document Drawer"
              className="w-8 h-8 rounded-lg bg-navy-800 hover:bg-rose-600 text-white flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Split-Screen Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {/* Left Pane: Official Metadata */}
          <div className="lg:col-span-5 p-6 space-y-5 bg-slate-50/70 overflow-y-auto">
            <div>
              <h3 className="text-xs font-bold tracking-wide text-slate-600 mb-3">
                Official File Metadata
              </h3>
              <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs">
                <div className="p-3 flex justify-between gap-3">
                  <span className="text-slate-500 font-medium">Computer No.</span>
                  <span className="font-mono font-semibold text-slate-900 text-right tabular-nums">
                    {cleanString(record.comp_no) || 'Not Recorded'}
                  </span>
                </div>
                <div className="p-3 flex justify-between gap-3">
                  <span className="text-slate-500 font-medium">E-File No.</span>
                  <span className="font-mono font-semibold text-slate-900 text-right">
                    {cleanString(record.efile_no) || 'Not Recorded'}
                  </span>
                </div>
                <div className="p-3 flex justify-between gap-3">
                  <span className="text-slate-500 font-medium">Hard File No.</span>
                  <span className="font-mono font-semibold text-slate-900 text-right">
                    {cleanString(record.hard_file_no) || 'Not Recorded'}
                  </span>
                </div>
                <div className="p-3 flex justify-between gap-3">
                  <span className="text-slate-500 font-medium">Volume Label</span>
                  <span className="font-semibold text-indigo-700 text-right">
                    {cleanString(record.volume_label) || 'Single / Main Volume'}
                  </span>
                </div>
                <div className="p-3 flex justify-between gap-3">
                  <span className="text-slate-500 font-medium">Financial Year</span>
                  <span className="font-semibold text-slate-900 text-right tabular-nums">
                    {cleanString(record.financial_year) || '—'}
                  </span>
                </div>
                <div className="p-3 flex justify-between gap-3">
                  <span className="text-slate-500 font-medium">Date Opened</span>
                  <span className="text-slate-800 text-right tabular-nums">
                    {cleanString(record.date_opened) || '—'}
                  </span>
                </div>
                <div className="p-3 flex justify-between gap-3">
                  <span className="text-slate-500 font-medium">Date Closed</span>
                  <span className="text-right tabular-nums">
                    {isClosed ? (
                      <span className="font-semibold text-slate-800">
                        {cleanString(record.date_closed)} · Closed
                      </span>
                    ) : (
                      <span className="text-emerald-700 font-semibold">
                        Active / Open File
                      </span>
                    )}
                  </span>
                </div>
                <div className="p-3 flex justify-between gap-3">
                  <span className="text-slate-500 font-medium">Department</span>
                  <span className="text-slate-800 text-right">
                    {cleanString(record.department) || 'SPM-NIWAS'}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold tracking-wide text-slate-600 mb-2">
                Complete Subject Description
              </h3>
              <div className="bg-white rounded-xl border border-slate-200 p-3.5 text-xs leading-relaxed text-slate-800">
                {cleanString(record.subject)}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold tracking-wide text-slate-600 mb-2">
                Stored Scanned PDF Asset
              </h3>
              <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2 bg-slate-50 p-2 rounded-lg border border-slate-200">
                  <code className="text-[11px] font-mono text-slate-700 truncate">
                    {cleanString(record.pdf_stored_name)}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyUuid}
                    className="px-2 py-1 text-[11px] font-medium bg-white hover:bg-slate-100 border border-slate-300 rounded text-slate-700 inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </button>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-medium text-slate-600">
                    Direct Google Drive File ID (Optional for embedded preview)
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={driveInput}
                      onChange={(e) => setDriveInput(e.target.value)}
                      placeholder="Paste Drive File ID..."
                      className="flex-1 text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 font-mono focus:outline-none focus:ring-2 focus:ring-navy-700"
                    />
                    <button
                      type="button"
                      onClick={() => onSaveDriveFileId(record.id, cleanString(driveInput))}
                      className="px-3 py-1.5 bg-navy-900 text-white text-xs font-medium rounded-lg hover:bg-navy-800 cursor-pointer"
                    >
                      Link
                    </button>
                  </div>
                </div>

                <div className="pt-1 flex flex-col gap-2">
                  <a
                    href={repositoryDriveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition"
                  >
                    <HardDrive className="w-3.5 h-3.5" />
                    <span>Open DMS Scanned Folder in Google Drive</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Right Pane: Document Preview Pane */}
          <div className="lg:col-span-7 p-6 bg-slate-200/70 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-xs font-bold tracking-wide text-slate-700 inline-flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-rose-600" />
                <span>Document Preview Pane</span>
              </span>
              <div className="flex items-center gap-2">
                {!driveId && (
                  <div className="bg-white p-0.5 rounded-lg border border-slate-300 inline-flex items-center text-[11px]">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('cover')}
                      className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                        previewMode === 'cover'
                          ? 'bg-navy-900 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Cover Sheet
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('pdf')}
                      className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                        previewMode === 'pdf'
                          ? 'bg-navy-900 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      PDF Preview
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  title="Download PDF"
                  className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
              </div>
            </div>

            {driveId ? (
              <iframe
                src={`https://drive.google.com/file/d/${driveId}/preview`}
                title="Live Google Drive PDF Embed"
                className="w-full flex-1 min-h-[520px] rounded-xl border border-slate-300 bg-white"
              />
            ) : previewMode === 'pdf' && pdfBlobUrl ? (
              <iframe
                src={pdfBlobUrl}
                title="Generated Scanned Dossier PDF Preview"
                className="w-full flex-1 min-h-[520px] rounded-xl border border-slate-300 bg-white"
              />
            ) : (
              <div className="flex-1 bg-white rounded-xl border border-slate-300 p-8 flex flex-col justify-between min-h-[520px]">
                <div className="space-y-6">
                  {/* Official Header */}
                  <div className="border-b-2 border-navy-900 pb-4 text-center space-y-1">
                    {brandLogoDataUrl && (
                      <div className="mx-auto mb-2 w-12 h-12 rounded-xl overflow-hidden flex items-center justify-center">
                        <img
                          src={brandLogoDataUrl}
                          alt="Institutional Emblem"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain"
                        />
                      </div>
                    )}
                    <div className="text-[11px] font-bold tracking-widest uppercase text-slate-500">
                      Government of India · Ministry of Jal Shakti
                    </div>
                    <div className="text-base font-bold text-navy-900">
                      SYAMA PRASAD MOOKERJEE NATIONAL INSTITUTE OF WATER AND SANITATION
                      (SPM-NIWAS)
                    </div>
                    <div className="text-xs text-slate-500">
                      (Erstwhile ICDWQ / NCDWSQ · Diamond Harbour Road, Joka, Kolkata)
                    </div>
                  </div>

                  {/* File Docket Stamp Box */}
                  <div className="grid grid-cols-2 gap-4 bg-slate-50 border border-slate-300 rounded-lg p-4 text-xs">
                    <div>
                      <span className="text-[10px] font-bold text-slate-500 block">
                        Computer / File Reference
                      </span>
                      <span className="font-mono font-bold text-slate-900 text-sm tabular-nums">
                        {fileRef}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-bold text-slate-500 block">
                        Financial Year &amp; Status
                      </span>
                      <span className="font-semibold text-slate-800 tabular-nums">
                        FY {cleanString(record.financial_year) || 'N/A'} ·{' '}
                        {isClosed ? 'CLOSED' : 'OPEN'}
                      </span>
                    </div>
                  </div>

                  {/* Subject Block */}
                  <div className="space-y-2">
                    <div className="text-[11px] font-bold tracking-wide text-slate-500">
                      Subject / File Title
                    </div>
                    <p className="text-sm font-medium text-slate-900 leading-relaxed border border-slate-200 rounded-lg px-4 py-3 bg-slate-50/70">
                      {cleanString(record.subject)}
                    </p>
                  </div>

                  {/* Digitization Audit Block */}
                  <div className="bg-blue-50/70 border border-blue-200 rounded-lg p-4 text-xs space-y-2">
                    <div className="font-bold text-navy-900 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                      <span>Digitized PDF Linked in Google Drive Repository</span>
                    </div>
                    <p className="text-slate-600 leading-relaxed">
                      The scanned PDF file{' '}
                      <code className="font-mono font-semibold text-slate-900 bg-white px-1.5 py-0.5 rounded border border-blue-200">
                        {cleanString(record.pdf_stored_name)}
                      </code>{' '}
                      is stored in the institutional Google Drive folder (
                      <code className="font-mono text-[11px]">DMS_Scanned Documents</code>).
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Tip: Copy the UUID above and paste it into the Google Drive search bar
                      after clicking <strong>&ldquo;Open DMS Scanned Folder&rdquo;</strong>,
                      or paste the individual Google Drive File ID on the left to embed the
                      live PDF directly here.
                    </p>
                  </div>
                </div>

                <div className="pt-6 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
                  <span>SPM-NIWAS Digital Archive System</span>
                  <span>
                    Archive ID: #{record.id} | List #{record.list_id}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
