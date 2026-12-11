import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpDown,
  Bookmark,
  ChevronDown,
  CloudUpload,
  Copy,
  Download,
  ExternalLink,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  HardDrive,
  Image as ImageIcon,
  Info,
  Landmark,
  LayoutTemplate,
  LogIn,
  Mail,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { cleanString, getCategoryById } from '../data/initialData';
import { SUPER_ADMIN_EMAIL } from '../firebase';
import {
  extractDriveFileId,
  fetchDrivePdfBlobUrl,
  isDirectPdfUrl,
  resolveDriveFileIdByName,
} from '../services/driveResolver';
import type { AccessEmailDraft } from '../services/gmailNotifier';
import type {
  AdminTab,
  AdminUserEntry,
  AppUserEntry,
  ArchiveRecord,
  MasterCategory,
  SortColumn,
  SortDirection,
} from '../types/archive';

interface AdminViewProps {
  records: ArchiveRecord[];
  masterCategories: MasterCategory[];
  addedRecordIds: number[];
  adminTab: AdminTab;
  repositoryDriveUrl: string;
  driveAccessToken: string | null;
  gmailConnected: boolean;
  pendingAccessEmail: AccessEmailDraft | null;
  isSyncingDrive: boolean;
  brandLogoDataUrl: string;
  brandLogoFileName: string;
  datasetSourceLabel: string;
  isCustomDataset: boolean;
  isCloudAdmin: boolean;
  isSuperAdmin: boolean;
  isCloudSuperAdmin: boolean;
  adminsList: AdminUserEntry[];
  isLoadingAdmins: boolean;
  usersList: AppUserEntry[];
  isLoadingUsers: boolean;
  homeResetKey?: number;
  onAdminTabChange: (tab: AdminTab) => void;
  onSaveRecord: (payload: ArchiveRecord, isEdit: boolean) => void;
  onDeleteRecord: (id: number) => void;
  onSaveDriveUrl: (url: string) => void;
  onSyncDriveFiles: () => void;
  onConnectGoogleDrive: () => void;
  onClearDriveToken: () => void;
  onConnectGmail: () => void;
  onSendPendingEmailViaGmail: () => void;
  onDismissPendingEmail: () => void;
  onImportExcelDataset: (
    nextRecords: ArchiveRecord[],
    nextCategories: MasterCategory[] | null,
    fileName: string
  ) => void;
  onAddAdmin: (email: string, name: string) => Promise<void>;
  onRemoveAdmin: (adminDocId: string, email: string) => Promise<void>;
  onAddUser: (email: string, name: string) => Promise<void>;
  onRemoveUser: (userDocId: string, email: string) => Promise<void>;
  onUploadLogo: (dataUrl: string, fileName: string) => void;
  onResetLogo: () => void;
  onToast: (message: string, type?: 'success' | 'warning' | 'error') => void;
}

interface SmartFieldProps {
  label: string;
  value: string;
  options: string[];
  placeholder?: string;
  required?: boolean;
  onChange: (val: string) => void;
}

const SmartFieldControl: React.FC<SmartFieldProps> = ({
  label,
  value,
  options,
  placeholder,
  required,
  onChange,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const cleanOpts = useMemo(
    () => [...new Set(options.map((o) => cleanString(o)).filter(Boolean))],
    [options]
  );

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const filteredOpts = useMemo(() => {
    const q = value.toLowerCase();
    return cleanOpts.filter((o) => o.toLowerCase().includes(q));
  }, [cleanOpts, value]);

  if (cleanOpts.length >= 10) {
    return (
      <div className="relative" ref={wrapperRef}>
        <label className="block font-semibold text-slate-700 mb-1">{label}</label>
        <input
          type="text"
          value={value}
          required={required}
          placeholder={placeholder || 'Type to search or select...'}
          onFocus={() => setMenuOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setMenuOpen(true);
          }}
          className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
        />
        {menuOpen && filteredOpts.length > 0 && (
          <div className="absolute left-0 right-0 mt-1 max-h-44 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lg z-30 divide-y divide-slate-100">
            {filteredOpts.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  onChange(opt);
                  setMenuOpen(false);
                }}
                className="w-full text-left px-3 py-1.5 text-xs hover:bg-blue-50 text-slate-700 cursor-pointer"
              >
                {opt}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (cleanOpts.length > 0) {
    return (
      <div>
        <label className="block font-semibold text-slate-700 mb-1">{label}</label>
        <select
          value={value}
          required={required}
          onChange={(e) => onChange(e.target.value)}
          className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
        >
          {!required && <option value="">— Select —</option>}
          {cleanOpts.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <div>
      <label className="block font-semibold text-slate-700 mb-1">{label}</label>
      <input
        type="text"
        value={value}
        required={required}
        placeholder={placeholder}
        onChange={(e) => {
          const v = e.target.value;
          onChange(v ? v.charAt(0).toUpperCase() + v.slice(1) : v);
        }}
        className="w-full border border-slate-300 rounded-lg px-3 py-2"
      />
    </div>
  );
};

export const AdminView: React.FC<AdminViewProps> = ({
  records,
  masterCategories,
  addedRecordIds,
  adminTab,
  repositoryDriveUrl,
  driveAccessToken,
  gmailConnected,
  pendingAccessEmail,
  isSyncingDrive,
  brandLogoDataUrl,
  brandLogoFileName,
  datasetSourceLabel,
  isCustomDataset,
  isCloudAdmin,
  isSuperAdmin,
  isCloudSuperAdmin,
  adminsList,
  isLoadingAdmins,
  usersList,
  isLoadingUsers,
  homeResetKey = 0,
  onAdminTabChange,
  onSaveRecord,
  onDeleteRecord,
  onSaveDriveUrl,
  onSyncDriveFiles,
  onConnectGoogleDrive,
  onClearDriveToken,
  onConnectGmail,
  onSendPendingEmailViaGmail,
  onDismissPendingEmail,
  onImportExcelDataset,
  onAddAdmin,
  onRemoveAdmin,
  onAddUser,
  onRemoveUser,
  onUploadLogo,
  onResetLogo,
  onToast,
}) => {
  // Manage Files sub-views: 'list' | 'form' | 'viewer'
  const [manageMode, setManageMode] = useState<'list' | 'form' | 'viewer'>('list');
  const [manageSearch, setManageSearch] = useState('');
  const [sortCol, setSortCol] = useState<SortColumn>('subject');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');
  const [page, setPage] = useState(1);
  const pageSize = 50;

  // Inline PDF Viewer state
  const [viewerRecordId, setViewerRecordId] = useState<number | null>(null);
  const [profileExpanded, setProfileExpanded] = useState(false);
  const [resolvedViewerDriveId, setResolvedViewerDriveId] = useState('');
  const [viewerDriveBlobUrl, setViewerDriveBlobUrl] = useState('');
  const [isResolvingViewerPdf, setIsResolvingViewerPdf] = useState(false);

  // Inline Add/Edit Form state
  const today = new Date().toISOString().slice(0, 10);
  const [editId, setEditId] = useState<number | null>(null);
  const [formCompNo, setFormCompNo] = useState('');
  const [formEfileNo, setFormEfileNo] = useState('');
  const [formHardFileNo, setFormHardFileNo] = useState('');
  const [formDepartment, setFormDepartment] = useState('SPM-NIWAS');
  const [formFormatType, setFormFormatType] = useState('HARD_COPY');
  const [formSubject, setFormSubject] = useState('');
  const [formListId, setFormListId] = useState<number>(1);
  const [formVolume, setFormVolume] = useState('');
  const [formFy, setFormFy] = useState('2025-26');
  const [formCreatedDate, setFormCreatedDate] = useState(today);
  const [formOpened, setFormOpened] = useState(today);
  const [formClosed, setFormClosed] = useState('');
  const [formPdfName, setFormPdfName] = useState('');
  const [formDriveId, setFormDriveId] = useState('');
  const [formError, setFormError] = useState('');

  // Repository URL input
  const [driveUrlInput, setDriveUrlInput] = useState(repositoryDriveUrl);

  // Manage Admins form state (Super Admin only)
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [adminFormError, setAdminFormError] = useState('');
  const [isSavingAdmin, setIsSavingAdmin] = useState(false);

  // Manage Users form state (Admin only)
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [userFormError, setUserFormError] = useState('');
  const [isSavingUser, setIsSavingUser] = useState(false);

  useEffect(() => {
    setDriveUrlInput(repositoryDriveUrl);
  }, [repositoryDriveUrl]);

  useEffect(() => {
    if (homeResetKey > 0) {
      setManageMode('list');
      setManageSearch('');
      setViewerRecordId(null);
      setEditId(null);
      setFormError('');
      setPage(1);
    }
  }, [homeResetKey]);

  const openInlineForm = (recordId: number | null) => {
    setFormError('');
    if (recordId !== null) {
      const rec = records.find((r) => Number(r.id) === Number(recordId));
      if (rec) {
        setEditId(rec.id);
        setFormCompNo(cleanString(rec.comp_no));
        setFormEfileNo(cleanString(rec.efile_no));
        setFormHardFileNo(cleanString(rec.hard_file_no));
        setFormDepartment(cleanString(rec.department || 'SPM-NIWAS'));
        setFormFormatType(cleanString(rec.format_type || 'HARD_COPY'));
        setFormSubject(cleanString(rec.subject));
        setFormListId(Number(rec.list_id));
        setFormVolume(cleanString(rec.volume_label));
        setFormFy(cleanString(rec.financial_year));
        setFormCreatedDate(cleanString(rec.created_date || today));
        setFormOpened(cleanString(rec.date_opened));
        setFormClosed(cleanString(rec.date_closed));
        setFormPdfName(cleanString(rec.pdf_stored_name));
        setFormDriveId(cleanString(rec.drive_file_id));
        setManageMode('form');
        return;
      }
    }
    setEditId(null);
    setFormCompNo('');
    setFormEfileNo('');
    setFormHardFileNo('');
    setFormDepartment('SPM-NIWAS');
    setFormFormatType('HARD_COPY');
    setFormSubject('');
    setFormListId(Number(masterCategories[0]?.id || 1));
    setFormVolume('');
    setFormFy('2025-26');
    setFormCreatedDate(today);
    setFormOpened(today);
    setFormClosed('');
    setFormPdfName(
      `${typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Date.now()}.pdf`
    );
    setFormDriveId('');
    setManageMode('form');
  };

  const viewerRecord = useMemo(
    () =>
      viewerRecordId !== null
        ? records.find((r) => Number(r.id) === Number(viewerRecordId)) || null
        : null,
    [records, viewerRecordId]
  );

  useEffect(() => {
    if (manageMode !== 'viewer' || !viewerRecord) {
      setResolvedViewerDriveId('');
      setIsResolvingViewerPdf(false);
      return;
    }

    const explicitId =
      extractDriveFileId(viewerRecord.drive_file_id) ||
      extractDriveFileId(viewerRecord.pdf_stored_name);

    if (explicitId) {
      setResolvedViewerDriveId(explicitId);
      setIsResolvingViewerPdf(false);
      return;
    }

    if (isDirectPdfUrl(viewerRecord.pdf_stored_name)) {
      setResolvedViewerDriveId('');
      setIsResolvingViewerPdf(false);
      return;
    }

    let cancelled = false;
    setResolvedViewerDriveId('');
    setIsResolvingViewerPdf(true);
    void resolveDriveFileIdByName(
      repositoryDriveUrl,
      cleanString(viewerRecord.pdf_stored_name),
      driveAccessToken,
      onClearDriveToken
    ).then((foundId) => {
      if (!cancelled) {
        setResolvedViewerDriveId(foundId);
        setIsResolvingViewerPdf(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [manageMode, viewerRecord, repositoryDriveUrl, driveAccessToken, onClearDriveToken]);

  const activeViewerDriveId = useMemo(() => {
    if (!viewerRecord) return '';
    return (
      resolvedViewerDriveId ||
      extractDriveFileId(viewerRecord.drive_file_id) ||
      extractDriveFileId(viewerRecord.pdf_stored_name)
    );
  }, [viewerRecord, resolvedViewerDriveId]);

  useEffect(() => {
    if (manageMode !== 'viewer' || !activeViewerDriveId || !driveAccessToken) {
      setViewerDriveBlobUrl('');
      return;
    }

    let cancelled = false;
    let createdUrl = '';
    void fetchDrivePdfBlobUrl(
      activeViewerDriveId,
      driveAccessToken,
      onClearDriveToken
    ).then((url) => {
      if (cancelled) {
        if (url) URL.revokeObjectURL(url);
        return;
      }
      if (url) {
        createdUrl = url;
        setViewerDriveBlobUrl(url);
      } else {
        setViewerDriveBlobUrl('');
      }
    });

    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [manageMode, activeViewerDriveId, driveAccessToken, onClearDriveToken]);

  const nextId = useMemo(
    () => (records.length ? Math.max(...records.map((r) => Number(r.id))) + 1 : 1),
    [records]
  );

  const uniqueCompNos = useMemo(
    () => [...new Set(records.map((r) => cleanString(r.comp_no)).filter(Boolean))],
    [records]
  );

  const filteredAndSortedAdded = useMemo(() => {
    const addedSet = new Set(addedRecordIds.map(Number));
    const tokens = cleanString(manageSearch)
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);

    const matching = records.filter((r) => {
      if (!addedSet.has(Number(r.id))) return false;
      if (tokens.length === 0) return true;

      const cat = getCategoryById(masterCategories, r.list_id);
      const statusLabel = cleanString(r.date_closed) !== '' ? 'closed' : 'open active';
      const haystack = [
        r.id,
        `#${r.id}`,
        r.subject,
        r.comp_no,
        r.efile_no,
        r.hard_file_no,
        r.volume_label,
        r.financial_year,
        r.created_date,
        r.date_opened,
        r.date_closed,
        r.department,
        r.format_type,
        r.pdf_stored_name,
        r.drive_file_id,
        cat.name,
        cat.code,
        statusLabel,
      ]
        .map((v) => cleanString(v).toLowerCase())
        .join(' ');

      return tokens.every((token) => haystack.includes(token));
    });

    const dirMultiplier = sortDir === 'asc' ? 1 : -1;
    return [...matching].sort((a, b) => {
      let valA = '';
      let valB = '';
      if (sortCol === 'list_id') {
        valA = getCategoryById(masterCategories, a.list_id).code.toLowerCase();
        valB = getCategoryById(masterCategories, b.list_id).code.toLowerCase();
      } else {
        valA = cleanString(a[sortCol]).toLowerCase();
        valB = cleanString(b[sortCol]).toLowerCase();
      }
      return (
        valA.localeCompare(valB, undefined, { numeric: true, sensitivity: 'base' }) *
        dirMultiplier
      );
    });
  }, [records, addedRecordIds, manageSearch, sortCol, sortDir, masterCategories]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSortedAdded.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredAndSortedAdded.slice(start, start + pageSize);
  }, [filteredAndSortedAdded, safePage]);

  const handleToggleSort = (col: SortColumn) => {
    if (sortCol === col) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortCol(col);
      setSortDir('asc');
    }
    setPage(1);
  };

  const renderSortIcon = (col: SortColumn) => {
    if (sortCol !== col) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-navy-900" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-navy-900" />
    );
  };

  const handleInlineFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formOpened && formClosed && formClosed < formOpened) {
      setFormError('Date Closed cannot be earlier than Date Opened.');
      return;
    }
    const pdfName = cleanString(formPdfName);
    const isDuplicatePdf = records.some(
      (r) =>
        Number(r.id) !== Number(editId) &&
        cleanString(r.pdf_stored_name).toLowerCase() === pdfName.toLowerCase()
    );
    if (isDuplicatePdf) {
      onToast('A file with this PDF stored name already exists in the archive.', 'error');
      return;
    }
    setFormError('');

    const normalizedDriveId =
      extractDriveFileId(formDriveId) || cleanString(formDriveId);

    const payload: ArchiveRecord = {
      id: editId !== null ? editId : nextId,
      list_id: Number(formListId || 1),
      comp_no: cleanString(formCompNo),
      efile_no: cleanString(formEfileNo),
      hard_file_no: cleanString(formHardFileNo),
      department: cleanString(formDepartment || 'SPM-NIWAS'),
      format_type: cleanString(formFormatType || 'HARD_COPY'),
      subject: cleanString(formSubject),
      volume_label: cleanString(formVolume),
      financial_year: cleanString(formFy),
      created_date: cleanString(formCreatedDate || today),
      date_opened: cleanString(formOpened),
      date_closed: cleanString(formClosed),
      pdf_stored_name: pdfName,
      drive_file_id: normalizedDriveId,
    };

    onSaveRecord(payload, editId !== null);
    setManageMode('list');
    setPage(1);
  };

  const handleOpenViewer = (recordId: number) => {
    setViewerRecordId(recordId);
    setProfileExpanded(false);
    setManageMode('viewer');
  };

  const handleDownloadViewerPdf = () => {
    if (!viewerRecord) return;
    const filename =
      cleanString(viewerRecord.pdf_stored_name) || `archive_record_${viewerRecord.id}.pdf`;
    if (viewerDriveBlobUrl) {
      const a = document.createElement('a');
      a.href = viewerDriveBlobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      onToast(`Downloaded "${filename}"`);
      return;
    }
    const activeDriveId =
      resolvedViewerDriveId ||
      extractDriveFileId(viewerRecord.drive_file_id) ||
      extractDriveFileId(viewerRecord.pdf_stored_name);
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
    if (isDirectPdfUrl(viewerRecord.pdf_stored_name)) {
      const a = document.createElement('a');
      a.href = cleanString(viewerRecord.pdf_stored_name);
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

  const handleExcelFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });

        let nextCategories: MasterCategory[] | null = null;
        const listSheetName = workbook.SheetNames.find((n) =>
          n.toLowerCase().includes('list')
        );
        if (listSheetName) {
          const listRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
            workbook.Sheets[listSheetName]
          );
          if (listRows.length > 0) {
            nextCategories = listRows.map((row, idx) => {
              const id = Number(row.list_id || row.id || idx + 1);
              const name = cleanString(
                row.list_name || row.category || row.name || `Category #${id}`
              );
              return {
                id,
                name,
                code: `List ${id}`,
                visibleToUsers: true,
              };
            });
          }
        }

        const dataSheetName =
          workbook.SheetNames.find((n) => n.toLowerCase().includes('data')) ||
          workbook.SheetNames[0];
        const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
          workbook.Sheets[dataSheetName],
          { defval: '' }
        );

        if (rawRows.length === 0) {
          onToast('No rows found in the uploaded spreadsheet.', 'error');
          return;
        }

        const parsedRecords: ArchiveRecord[] = rawRows.map((row, index) => {
          const pdfVal = cleanString(row.pdf_stored_name || row.filename || '');
          const rawDriveVal = cleanString(
            row.drive_file_id ||
              row.drive_id ||
              row.drive_url ||
              row.drive_link ||
              row.pdf_url ||
              row.file_url ||
              row.link ||
              row.url ||
              ''
          );
          const extractedDriveId =
            extractDriveFileId(rawDriveVal) || extractDriveFileId(pdfVal);
          return {
            id: Number(row.id || index + 1),
            list_id: Number(row.list_id || 1),
            efile_no: cleanString(row.efile_no),
            comp_no: cleanString(row.comp_no),
            hard_file_no: cleanString(row.hard_file_no),
            subject: cleanString(row.subject),
            volume_label: cleanString(row.volume_label),
            financial_year: cleanString(row.financial_year),
            created_date: cleanString(row.created_date || today),
            date_opened: cleanString(row.date_opened),
            date_closed: cleanString(row.date_closed),
            department: cleanString(row.department || 'SPM-NIWAS'),
            format_type: cleanString(row.format_type || 'HARD_COPY'),
            pdf_stored_name: pdfVal,
            drive_file_id: extractedDriveId,
          };
        });

        onImportExcelDataset(parsedRecords, nextCategories, file.name);
        setPage(1);
      } catch (err) {
        console.error(err);
        onToast('Failed to parse Excel file. Please check the file format.', 'error');
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validTypes = ['image/jpeg', 'image/jpg', 'image/svg+xml', 'image/png'];
    const validExt = /\.(jpe?g|svg|png)$/i.test(file.name);
    if (!validTypes.includes(file.type) && !validExt) {
      onToast('Please select a valid .jpg, .svg, or .png file.', 'error');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = (evt) => {
      if (typeof evt.target?.result === 'string') {
        onUploadLogo(evt.target.result, file.name);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <section className="w-full min-h-[calc(100vh-88px)] flex flex-col lg:flex-row bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* LEFT MENU PANE (30% Width on Desktop) */}
      <aside className="w-full lg:w-[30%] shrink-0 bg-slate-50/90 border-b lg:border-b-0 lg:border-r border-slate-200 p-5 sm:p-6 flex flex-col gap-5">
        <div className="pb-3 border-b border-slate-200/80">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {isSuperAdmin ? 'Super Admin' : 'Admin Settings'}
          </h2>
        </div>

        <nav className="space-y-1.5" aria-label="Admin Settings Navigation">
          {!isSuperAdmin && (
            <>
              <button
                type="button"
                onClick={() => {
                  onAdminTabChange('addFile');
                  setManageMode('list');
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition cursor-pointer ${
                  adminTab === 'addFile'
                    ? 'bg-navy-900 text-white'
                    : 'text-slate-700 hover:bg-slate-200/70'
                }`}
              >
                <FilePlus2
                  className={`w-4 h-4 shrink-0 ${
                    adminTab === 'addFile' ? 'text-amber-300' : 'text-slate-500'
                  }`}
                />
                <span>Manage Files</span>
              </button>

              <button
                type="button"
                onClick={() => onAdminTabChange('users')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition cursor-pointer ${
                  adminTab === 'users'
                    ? 'bg-navy-900 text-white'
                    : 'text-slate-700 hover:bg-slate-200/70'
                }`}
              >
                <Users
                  className={`w-4 h-4 shrink-0 ${
                    adminTab === 'users' ? 'text-amber-300' : 'text-slate-500'
                  }`}
                />
                <span>Manage Users</span>
              </button>
            </>
          )}

          {isSuperAdmin && (
            <>
              <button
                type="button"
                onClick={() => onAdminTabChange('repository')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition cursor-pointer ${
                  adminTab === 'repository'
                    ? 'bg-navy-900 text-white'
                    : 'text-slate-700 hover:bg-slate-200/70'
                }`}
              >
                <FolderOpen
                  className={`w-4 h-4 shrink-0 ${
                    adminTab === 'repository' ? 'text-amber-300' : 'text-slate-500'
                  }`}
                />
                <span>Google Drive Repository</span>
              </button>

              <button
                type="button"
                onClick={() => onAdminTabChange('logo')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition cursor-pointer ${
                  adminTab === 'logo'
                    ? 'bg-navy-900 text-white'
                    : 'text-slate-700 hover:bg-slate-200/70'
                }`}
              >
                <ImageIcon
                  className={`w-4 h-4 shrink-0 ${
                    adminTab === 'logo' ? 'text-amber-300' : 'text-slate-500'
                  }`}
                />
                <span>Logo</span>
              </button>

              <button
                type="button"
                onClick={() => onAdminTabChange('admins')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition cursor-pointer ${
                  adminTab === 'admins'
                    ? 'bg-navy-900 text-white'
                    : 'text-slate-700 hover:bg-slate-200/70'
                }`}
              >
                <ShieldCheck
                  className={`w-4 h-4 shrink-0 ${
                    adminTab === 'admins' ? 'text-amber-300' : 'text-slate-500'
                  }`}
                />
                <span>Manage Admin</span>
              </button>
            </>
          )}
        </nav>
      </aside>

      {/* RIGHT WORKSPACE PANE (70% Width on Desktop) */}
      <div className="w-full lg:w-[70%] flex-1 p-5 sm:p-6 lg:p-8 bg-white overflow-x-hidden">
        {/* PANE 1: MANAGE FILES (ADMIN ONLY) */}
        {adminTab === 'addFile' && !isSuperAdmin && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Manage Files</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Manage files and add new files to the Archive
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {manageMode === 'list' ? (
                  <button
                    type="button"
                    onClick={() => openInlineForm(null)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold transition shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setManageMode('list');
                      setViewerRecordId(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition shrink-0 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                )}
              </div>
            </div>

            {/* LIST VIEW */}
            {manageMode === 'list' && (
              <div className="space-y-4">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={manageSearch}
                    onChange={(e) => {
                      setManageSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Search files across all fields (Subject, Comp No., E-File, Hard File, Category, FY, Status, PDF UUID...)"
                    className="w-full pl-9 pr-20 py-2.5 text-xs bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-navy-700 focus:bg-white transition"
                  />
                  {manageSearch && (
                    <button
                      type="button"
                      onClick={() => {
                        setManageSearch('');
                        setPage(1);
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-slate-600 hover:text-slate-900 bg-slate-200/80 hover:bg-slate-300/80 px-2 py-0.5 rounded-md transition cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold tracking-wide text-slate-700">
                        Files Added
                      </h4>
                      <span className="text-xs font-mono font-semibold text-navy-900 tabular-nums">
                        ({filteredAndSortedAdded.length})
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-500">
                      Click column headers to sort
                    </span>
                  </div>

                  {filteredAndSortedAdded.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-bold tracking-wide text-slate-600 select-none">
                            <th
                              onClick={() => handleToggleSort('subject')}
                              className="py-2.5 px-4 cursor-pointer hover:bg-slate-100 hover:text-navy-900 transition"
                            >
                              <div className="inline-flex items-center gap-1.5">
                                <span>File Subject &amp; Asset</span>
                                {renderSortIcon('subject')}
                              </div>
                            </th>
                            <th
                              onClick={() => handleToggleSort('comp_no')}
                              className="py-2.5 px-4 w-44 cursor-pointer hover:bg-slate-100 hover:text-navy-900 transition"
                            >
                              <div className="inline-flex items-center gap-1.5">
                                <span>File Numbers</span>
                                {renderSortIcon('comp_no')}
                              </div>
                            </th>
                            <th
                              onClick={() => handleToggleSort('list_id')}
                              className="py-2.5 px-4 w-40 cursor-pointer hover:bg-slate-100 hover:text-navy-900 transition"
                            >
                              <div className="inline-flex items-center gap-1.5">
                                <span>Category &amp; Dept</span>
                                {renderSortIcon('list_id')}
                              </div>
                            </th>
                            <th
                              onClick={() => handleToggleSort('financial_year')}
                              className="py-2.5 px-4 w-36 cursor-pointer hover:bg-slate-100 hover:text-navy-900 transition"
                            >
                              <div className="inline-flex items-center gap-1.5">
                                <span>FY &amp; Dates</span>
                                {renderSortIcon('financial_year')}
                              </div>
                            </th>
                            <th
                              onClick={() => handleToggleSort('created_date')}
                              className="py-2.5 px-4 w-32 cursor-pointer hover:bg-slate-100 hover:text-navy-900 transition"
                            >
                              <div className="inline-flex items-center gap-1.5">
                                <span>Status / Created</span>
                                {renderSortIcon('created_date')}
                              </div>
                            </th>
                            <th className="py-2.5 px-4 w-36 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                          {paginatedItems.map((rec) => {
                            const cat = getCategoryById(masterCategories, rec.list_id);
                            const comp = cleanString(rec.comp_no);
                            const efile = cleanString(rec.efile_no);
                            const hard = cleanString(rec.hard_file_no);
                            const vol = cleanString(rec.volume_label);
                            const dept = cleanString(rec.department);
                            const fmt = cleanString(rec.format_type);
                            const opened = cleanString(rec.date_opened);
                            const closed = cleanString(rec.date_closed);
                            const isClosed = closed !== '';

                            return (
                              <tr key={rec.id} className="hover:bg-slate-50 transition align-top">
                                <td className="py-3 px-4">
                                  <div className="font-medium text-slate-900 line-clamp-2">
                                    {cleanString(rec.subject)}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-[11px] text-slate-500">
                                    <span className="font-mono font-semibold tabular-nums">
                                      #{rec.id}
                                    </span>
                                    {vol && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="font-semibold text-indigo-700">
                                          {vol}
                                        </span>
                                      </>
                                    )}
                                    {fmt && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="font-mono">{fmt}</span>
                                      </>
                                    )}
                                    <span aria-hidden="true">·</span>
                                    <span
                                      className="font-mono text-[10px] text-slate-400 truncate max-w-[180px]"
                                      title={cleanString(rec.pdf_stored_name)}
                                    >
                                      {cleanString(rec.pdf_stored_name)}
                                    </span>
                                  </div>
                                </td>
                                <td className="py-3 px-4 font-mono text-[11px] space-y-0.5 tabular-nums">
                                  {comp && (
                                    <div className="font-semibold text-navy-900">{comp}</div>
                                  )}
                                  {efile && <div className="text-slate-700">{efile}</div>}
                                  {hard && (
                                    <div className="text-[10px] text-slate-500">
                                      Hard: {hard}
                                    </div>
                                  )}
                                  {!comp && !efile && !hard && (
                                    <span className="text-slate-400">—</span>
                                  )}
                                </td>
                                <td className="py-3 px-4 space-y-0.5">
                                  <div className="font-medium text-slate-800">{cat.code}</div>
                                  {dept && (
                                    <div className="text-[11px] text-slate-500">{dept}</div>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-[11px] space-y-0.5 tabular-nums">
                                  <div className="text-slate-800 font-semibold">
                                    {cleanString(rec.financial_year) || '—'}
                                  </div>
                                  {opened && (
                                    <div className="text-[10px] text-slate-500">
                                      Opened: {opened}
                                    </div>
                                  )}
                                  {closed && (
                                    <div className="text-[10px] text-slate-500">
                                      Closed: {closed}
                                    </div>
                                  )}
                                </td>
                                <td className="py-3 px-4 space-y-1 tabular-nums">
                                  {isClosed ? (
                                    <div className="text-xs font-semibold text-slate-600">
                                      Closed
                                    </div>
                                  ) : (
                                    <div className="text-xs font-semibold text-emerald-700">
                                      Open
                                    </div>
                                  )}
                                  <div className="font-mono text-[10px] text-slate-400">
                                    {cleanString(rec.created_date) || '—'}
                                  </div>
                                </td>
                                <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenViewer(rec.id)}
                                    className="px-2.5 py-1 rounded bg-white hover:bg-navy-900 text-slate-700 hover:text-white border border-slate-300 text-[11px] font-medium transition cursor-pointer"
                                  >
                                    View
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openInlineForm(rec.id)}
                                    className="px-2.5 py-1 rounded bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-[11px] font-medium transition cursor-pointer"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteRecord(rec.id)}
                                    title="Remove record"
                                    aria-label={`Remove record #${rec.id}`}
                                    className="p-1.5 rounded bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200 transition cursor-pointer inline-flex items-center justify-center align-middle"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="py-10 px-4 text-center text-xs text-slate-500">
                      {manageSearch ? (
                        <>
                          No files match <strong>&ldquo;{manageSearch}&rdquo;</strong>.{' '}
                          <button
                            type="button"
                            onClick={() => {
                              setManageSearch('');
                              setPage(1);
                            }}
                            className="underline text-navy-900 font-semibold ml-1 cursor-pointer"
                          >
                            Clear search
                          </button>
                        </>
                      ) : (
                        <>
                          No files indexed yet. Click <strong>Add</strong> above to index
                          a file.
                        </>
                      )}
                    </div>
                  )}

                  {filteredAndSortedAdded.length > pageSize && (
                    <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600">
                      <div className="tabular-nums">
                        Showing{' '}
                        <strong className="text-slate-900">
                          {(safePage - 1) * pageSize + 1}–
                          {Math.min(safePage * pageSize, filteredAndSortedAdded.length)}
                        </strong>{' '}
                        of{' '}
                        <strong className="text-slate-900">
                          {filteredAndSortedAdded.length}
                        </strong>{' '}
                        files
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={safePage === 1}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                          className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none font-medium text-slate-700 cursor-pointer"
                        >
                          Prev
                        </button>
                        {Array.from({ length: totalPages }, (_, i) => i + 1)
                          .filter(
                            (p) =>
                              totalPages <= 7 ||
                              p === 1 ||
                              p === totalPages ||
                              Math.abs(p - safePage) <= 1
                          )
                          .map((p, idx, arr) => (
                            <React.Fragment key={p}>
                              {idx > 0 && arr[idx - 1] !== p - 1 && (
                                <span className="px-1 text-slate-400">…</span>
                              )}
                              <button
                                type="button"
                                onClick={() => setPage(p)}
                                className={`px-2.5 py-1 rounded-lg border transition cursor-pointer tabular-nums ${
                                  p === safePage
                                    ? 'bg-navy-900 text-white border-navy-900 font-semibold'
                                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                                }`}
                              >
                                {p}
                              </button>
                            </React.Fragment>
                          ))}
                        <button
                          type="button"
                          disabled={safePage === totalPages}
                          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                          className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none font-medium text-slate-700 cursor-pointer"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* INLINE PDF VIEWER PANE */}
            {manageMode === 'viewer' && viewerRecord && (() => {
              const activeDriveId = activeViewerDriveId;
              const directPdfUrl = isDirectPdfUrl(viewerRecord.pdf_stored_name)
                ? cleanString(viewerRecord.pdf_stored_name)
                : '';
              const actualPdfSrc =
                viewerDriveBlobUrl ||
                (activeDriveId
                  ? `https://drive.google.com/file/d/${activeDriveId}/preview`
                  : directPdfUrl);

              return (
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-bold text-slate-900 leading-snug">
                      {cleanString(viewerRecord.subject)}
                    </h4>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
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
                      onClick={handleDownloadViewerPdf}
                      disabled={!actualPdfSrc}
                      title={actualPdfSrc ? 'Download PDF' : 'Actual PDF not linked yet'}
                      aria-label="Download PDF"
                      className="w-8 h-8 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none text-slate-700 flex items-center justify-center transition cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openInlineForm(viewerRecord.id)}
                      title="Edit File Metadata"
                      aria-label="Edit File Metadata"
                      className="w-8 h-8 rounded-lg bg-navy-900 hover:bg-navy-800 text-white flex items-center justify-center transition cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {profileExpanded && (
                  <div className="px-4 py-3.5 bg-slate-50/70 border-b border-slate-200 text-xs">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                        <span className="text-[10px] font-bold text-slate-500 block">
                          Archive ID &amp; Status
                        </span>
                        <span className="font-semibold text-slate-800 tabular-nums">
                          #{viewerRecord.id} ·{' '}
                          {cleanString(viewerRecord.date_closed) !== ''
                            ? 'Closed'
                            : 'Open'}
                        </span>
                      </div>
                      <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                        <span className="text-[10px] font-bold text-slate-500 block">
                          Computer / E-File No.
                        </span>
                        <span className="font-mono font-semibold text-slate-800">
                          {[
                            cleanString(viewerRecord.comp_no),
                            cleanString(viewerRecord.efile_no),
                            cleanString(viewerRecord.hard_file_no),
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
                          {getCategoryById(masterCategories, viewerRecord.list_id).code}
                          {cleanString(viewerRecord.volume_label)
                            ? ` · ${cleanString(viewerRecord.volume_label)}`
                            : ''}
                        </span>
                      </div>
                      <div className="bg-white p-2.5 rounded-lg border border-slate-200">
                        <span className="text-[10px] font-bold text-slate-500 block">
                          FY &amp; Department
                        </span>
                        <span className="font-semibold text-slate-800 tabular-nums">
                          {cleanString(viewerRecord.financial_year) || '—'} ·{' '}
                          {cleanString(viewerRecord.department) || 'SPM-NIWAS'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="bg-slate-700 p-3 sm:p-4">
                  <div className="flex items-center justify-between text-[11px] text-slate-200 mb-2 px-1">
                    <span className="flex items-center gap-1.5 font-medium">
                      <FileText className="w-3.5 h-3.5 text-rose-400" />
                      <span className="font-mono">
                        {cleanString(viewerRecord.pdf_stored_name) || 'document.pdf'}
                      </span>
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-300 font-mono text-[10px]">
                      {activeDriveId
                        ? 'Live Google Drive PDF'
                        : directPdfUrl
                          ? 'Actual PDF Document'
                          : isResolvingViewerPdf
                            ? 'Locating PDF in Drive...'
                            : 'Drive File ID Required'}
                    </span>
                  </div>
                  {actualPdfSrc ? (
                    <iframe
                      src={actualPdfSrc}
                      title="Actual Scanned PDF Document Viewer"
                      className="w-full h-[640px] rounded-lg border border-slate-600 bg-white shadow-lg"
                    />
                  ) : (
                    <div className="w-full h-[420px] rounded-lg border border-slate-600 bg-slate-800/90 text-slate-100 flex flex-col items-center justify-center p-6 text-center">
                      <FileText className="w-10 h-10 text-slate-400 mb-3" />
                      <h5 className="text-sm font-semibold text-white">
                        {isResolvingViewerPdf
                          ? 'Searching Google Drive repository for this PDF...'
                          : 'Actual scanned PDF is not linked for inline preview yet'}
                      </h5>
                      <p className="text-xs text-slate-300 mt-1.5 max-w-md leading-relaxed">
                        Stored file:{' '}
                        <code className="font-mono text-amber-300">
                          {cleanString(viewerRecord.pdf_stored_name) || 'Not specified'}
                        </code>
                        .{' '}
                        {!isResolvingViewerPdf && !driveAccessToken
                          ? 'Connect Google Drive to locate and display this PDF from your repository folder.'
                          : !isResolvingViewerPdf
                            ? 'This filename was not found in the Drive folder yet. You can edit the record to paste its Google Drive link or File ID.'
                            : ''}
                      </p>
                      {!isResolvingViewerPdf && (
                        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                          {!driveAccessToken && (
                            <button
                              type="button"
                              onClick={onConnectGoogleDrive}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition cursor-pointer"
                            >
                              <HardDrive className="w-3.5 h-3.5" />
                              <span>Connect Google Drive</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openInlineForm(viewerRecord.id)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-navy-900 hover:bg-navy-800 border border-slate-500 text-white transition cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Link Drive File ID</span>
                          </button>
                          {repositoryDriveUrl && (
                            <a
                              href={repositoryDriveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition"
                            >
                              <HardDrive className="w-3.5 h-3.5" />
                              <span>Open Drive Folder</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
              );
            })()}

            {/* INLINE ADD / EDIT FORM */}
            {manageMode === 'form' && (
              <form
                onSubmit={handleInlineFormSubmit}
                className="bg-white rounded-xl border border-slate-200 p-6 space-y-4 text-xs"
              >
                <div className="pb-3 border-b border-slate-100">
                  <h4 className="text-sm font-bold text-slate-900">
                    {editId !== null ? `Edit File #${editId}` : 'Add File'}
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {editId !== null
                      ? 'Update indexing details for this archived file in the DMS'
                      : 'Add indexing details for new file in the DMS'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">ID</label>
                    <input
                      type="number"
                      readOnly
                      value={editId !== null ? editId : nextId}
                      className="w-full border border-slate-200 bg-slate-50 text-slate-500 rounded-lg px-3 py-2 font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Computer No.
                    </label>
                    <input
                      type="text"
                      list="compNoDatalist"
                      value={formCompNo}
                      onChange={(e) => setFormCompNo(e.target.value)}
                      onBlur={() => {
                        const v = cleanString(formCompNo);
                        if (/^\d+$/.test(v)) setFormCompNo(`(Comp ${v})`);
                      }}
                      pattern="^(\(Comp(\s+No\.)?\s*\d+\)|\d+)?$"
                      title="Enter numbers only (e.g., 15127) or format like (Comp 15127)"
                      placeholder="e.g., (Comp 15127) or digits"
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono"
                    />
                    <datalist id="compNoDatalist">
                      {uniqueCompNos.map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      E-File No.
                    </label>
                    <input
                      type="text"
                      value={formEfileNo}
                      onChange={(e) => setFormEfileNo(e.target.value)}
                      placeholder="e.g., S-11011/4/2018-SBM"
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Hard File No.
                    </label>
                    <input
                      type="text"
                      value={formHardFileNo}
                      onChange={(e) => setFormHardFileNo(e.target.value)}
                      placeholder="e.g., F.No. 12-1/2018-EBR"
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono"
                    />
                  </div>
                  <SmartFieldControl
                    label="Department"
                    value={formDepartment}
                    options={records
                      .map((r) => r.department)
                      .concat(['SPM-NIWAS', 'Admin', 'Finance', 'Technical'])}
                    onChange={setFormDepartment}
                  />
                  <SmartFieldControl
                    label="Format Type"
                    value={formFormatType}
                    options={['HARD_COPY', 'E_FILE', 'DIGITAL']}
                    onChange={setFormFormatType}
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Subject *
                  </label>
                  <textarea
                    rows={3}
                    required
                    minLength={5}
                    value={formSubject}
                    onChange={(e) => {
                      const v = e.target.value;
                      setFormSubject(v ? v.charAt(0).toUpperCase() + v.slice(1) : v);
                    }}
                    placeholder="Official subject title..."
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Category List *
                    </label>
                    <select
                      required
                      value={formListId}
                      onChange={(e) => setFormListId(Number(e.target.value))}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
                    >
                      {masterCategories.map((c) => (
                        <option key={c.id} value={c.id}>
                          #{c.id} - {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <SmartFieldControl
                    label="Volume Label"
                    value={formVolume}
                    options={records
                      .map((r) => r.volume_label)
                      .concat(['Vol I', 'Vol 2', 'Vol III', 'Part A', 'Q1-Q2'])}
                    onChange={setFormVolume}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <SmartFieldControl
                    label="Financial Year"
                    value={formFy}
                    options={records
                      .map((r) => r.financial_year)
                      .concat(['2025-26', '2024-25', '2023-24'])}
                    onChange={setFormFy}
                  />
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Created Date
                    </label>
                    <input
                      type="date"
                      value={formCreatedDate}
                      onChange={(e) => setFormCreatedDate(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Date Opened
                    </label>
                    <input
                      type="date"
                      value={formOpened}
                      onChange={(e) => {
                        setFormOpened(e.target.value);
                        setFormError('');
                      }}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Date Closed
                    </label>
                    <input
                      type="date"
                      value={formClosed}
                      onChange={(e) => {
                        setFormClosed(e.target.value);
                        setFormError('');
                      }}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2"
                    />
                  </div>
                </div>

                {formError && (
                  <p className="text-rose-600 text-xs font-medium">{formError}</p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      PDF Stored Name *
                    </label>
                    <input
                      type="text"
                      required
                      pattern="^[a-zA-Z0-9._-]+\.pdf$"
                      title="Must be a valid filename ending in .pdf"
                      value={formPdfName}
                      onChange={(e) => setFormPdfName(e.target.value)}
                      placeholder="uuid.pdf"
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Google Drive File ID or Share Link
                    </label>
                    <input
                      type="text"
                      value={formDriveId}
                      onChange={(e) => setFormDriveId(e.target.value)}
                      onBlur={() => {
                        const extracted = extractDriveFileId(formDriveId);
                        if (extracted) setFormDriveId(extracted);
                      }}
                      placeholder="Paste Drive File ID or https://drive.google.com/file/d/..."
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setManageMode('list')}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-medium hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-navy-900 text-white font-semibold hover:bg-navy-800 cursor-pointer"
                  >
                    {editId !== null ? 'Update File' : 'Save File'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* PANE 2: GOOGLE DRIVE REPOSITORY (SUPER ADMIN ONLY) */}
        {adminTab === 'repository' && isSuperAdmin && (
          <div className="space-y-4">
            <div className="pb-3 border-b border-slate-200">
              <h3 className="text-lg font-bold text-slate-900">
                Google Drive Repository
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Configure the Google Drive folder URL used both for ingesting indexed
                scanned files into the archive and adding more files to the archive.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/90 p-5 space-y-3">
              <div>
                <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <HardDrive className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Google Drive Repository Folder URL</span>
                </h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Set the Google Drive folder link where files are indexed—both for taking
                  in files to the archive and adding more files to the archive.
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const nextUrl = cleanString(driveUrlInput);
                  if (nextUrl) onSaveDriveUrl(nextUrl);
                }}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
              >
                <input
                  type="url"
                  required
                  value={driveUrlInput}
                  onChange={(e) => setDriveUrlInput(e.target.value)}
                  placeholder="https://drive.google.com/drive/folders/..."
                  className="flex-1 text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-navy-700"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold shrink-0 transition cursor-pointer"
                >
                  Save URL
                </button>
                <button
                  type="button"
                  disabled={isSyncingDrive}
                  onClick={onSyncDriveFiles}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold shrink-0 transition cursor-pointer"
                >
                  <HardDrive className="w-3.5 h-3.5" />
                  <span>
                    {isSyncingDrive
                      ? 'Syncing PDFs...'
                      : driveAccessToken
                        ? 'Sync PDFs from Drive'
                        : 'Connect & Sync Drive'}
                  </span>
                </button>
                <a
                  href={repositoryDriveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold shrink-0 transition"
                >
                  <span>Open Drive</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </form>
              <div className="text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2 pt-1">
                <span>
                  Linked PDFs:{' '}
                  <strong className="text-slate-900 tabular-nums">
                    {records.filter((r) => Boolean(cleanString(r.drive_file_id))).length}
                  </strong>{' '}
                  of{' '}
                  <strong className="text-slate-900 tabular-nums">{records.length}</strong>{' '}
                  records
                </span>
                <span>
                  {driveAccessToken
                    ? 'Google Drive connected — click "Sync PDFs from Drive" to match stored PDF filenames.'
                    : 'Click "Connect & Sync Drive" to match stored PDF filenames inside this folder.'}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Import Files Metadata</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Upload an Excel register (<code className="font-mono">.xlsx</code>,{' '}
                    <code className="font-mono">.xls</code>, or{' '}
                    <code className="font-mono">.csv</code>) to bulk-import file indexing
                    metadata into the archive.
                  </p>
                </div>
                <span
                  className={`text-[11px] font-medium shrink-0 ${
                    isCustomDataset ? 'text-emerald-700' : 'text-slate-500'
                  }`}
                >
                  {datasetSourceLabel}
                </span>
              </div>

              <label
                htmlFor="quickExcelInput"
                className="flex flex-col items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed border-slate-300 hover:border-navy-700 bg-slate-50/70 hover:bg-blue-50/30 cursor-pointer transition text-center"
              >
                <div className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center">
                  <CloudUpload className="w-5 h-5" />
                </div>
                <div className="text-xs font-semibold text-slate-800">
                  Click to select Excel metadata file (
                  <span className="font-mono">.xlsx</span> /{' '}
                  <span className="font-mono">.csv</span>)
                </div>
                <div className="text-[11px] text-slate-500">
                  Automatically parses <code className="font-mono">Data Uploaded</code>{' '}
                  and <code className="font-mono">List Values</code> sheets
                </div>
                <input
                  type="file"
                  id="quickExcelInput"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleExcelFileChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        )}

        {/* PANE 3: LOGO BRANDING (SUPER ADMIN ONLY) */}
        {adminTab === 'logo' && isSuperAdmin && (
          <div className="space-y-5">
            <div className="pb-3 border-b border-slate-200">
              <h3 className="text-lg font-bold text-slate-900">Logo</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Upload an institutional emblem (<code className="font-mono">.jpg</code>,{' '}
                <code className="font-mono">.svg</code>,{' '}
                <code className="font-mono">.png</code>) to update the title bar, browser
                favicon, and login screen branding.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-6 space-y-5">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
                <div className="w-20 h-20 rounded-2xl bg-navy-900 border border-navy-700 flex items-center justify-center shadow-inner shrink-0 overflow-hidden">
                  {brandLogoDataUrl ? (
                    <img
                      src={brandLogoDataUrl}
                      alt="Institutional Logo Preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain p-1.5"
                    />
                  ) : (
                    <Landmark className="w-7 h-7 text-amber-400" />
                  )}
                </div>

                <div className="space-y-2.5 flex-1">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">
                      Institutional Brand Emblem
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {brandLogoDataUrl
                        ? `Active brand asset: ${brandLogoFileName || 'Custom Logo'} — applied to Title Bar, Favicon & Login Page.`
                        : 'Default emblem active. Accepted formats: JPG, SVG, PNG.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <label
                      htmlFor="institutionalLogoInput"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold cursor-pointer transition"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Logo (.jpg, .svg, .png)</span>
                      <input
                        type="file"
                        id="institutionalLogoInput"
                        accept=".jpg,.jpeg,.svg,.png,image/jpeg,image/svg+xml,image/png"
                        onChange={handleLogoFileChange}
                        className="hidden"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={onResetLogo}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium transition cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset Default</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px] text-slate-600">
                <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-lg border border-slate-200">
                  <LayoutTemplate className="w-3.5 h-3.5 text-navy-700" />
                  <span>Header Title Bar</span>
                </div>
                <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-lg border border-slate-200">
                  <Bookmark className="w-3.5 h-3.5 text-navy-700" />
                  <span>Browser Tab Favicon</span>
                </div>
                <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-lg border border-slate-200">
                  <LogIn className="w-3.5 h-3.5 text-navy-700" />
                  <span>Login Page</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PANE 4: MANAGE ADMINS (SUPER ADMIN ONLY) */}
        {adminTab === 'admins' && isSuperAdmin && (
          <div className="space-y-5">
            <div className="pb-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Manage Admin</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Add and manage authorized Google administrator accounts. Automatic welcome and removal emails are sent via Gmail.
                </p>
              </div>
              <button
                type="button"
                onClick={onConnectGmail}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer shrink-0 self-start sm:self-center ${
                  gmailConnected
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{gmailConnected ? 'Gmail Alerts Connected' : 'Connect Gmail'}</span>
              </button>
            </div>

            {/* Add Admin Form */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setAdminFormError('');
                const formattedName = cleanString(newAdminName).replace(
                  /(^|\s)\S/g,
                  (ch) => ch.toUpperCase()
                );
                const gmailClean = cleanString(newAdminEmail).toLowerCase();

                if (!formattedName || formattedName.length < 2) {
                  setAdminFormError('Please enter a valid full name.');
                  return;
                }
                if (!/^[a-zA-Z0-9._%+-]+@gmail\.com$/.test(gmailClean)) {
                  setAdminFormError('Please enter a valid @gmail.com address.');
                  return;
                }
                if (!isCloudSuperAdmin) {
                  onToast(
                    `Sign in with Google as ${SUPER_ADMIN_EMAIL} to add admins`,
                    'warning'
                  );
                  return;
                }
                if (adminsList.some((a) => a.email === gmailClean)) {
                  setAdminFormError(`${gmailClean} is already an authorized admin.`);
                  return;
                }

                setIsSavingAdmin(true);
                try {
                  await onAddAdmin(gmailClean, formattedName);
                  setNewAdminName('');
                  setNewAdminEmail('');
                } finally {
                  setIsSavingAdmin(false);
                }
              }}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 text-xs"
            >
              <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <UserPlus className="w-3.5 h-3.5 text-navy-700" />
                <span>Add Admin</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                <div className="sm:col-span-4">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Name *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={newAdminName}
                    onChange={(e) => {
                      const capitalized = e.target.value.replace(
                        /(^|\s)\S/g,
                        (ch) => ch.toUpperCase()
                      );
                      setNewAdminName(capitalized);
                      if (adminFormError) setAdminFormError('');
                    }}
                    placeholder="e.g., Rajesh Kumar"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-navy-700"
                  />
                </div>
                <div className="sm:col-span-5">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Gmail *
                  </label>
                  <input
                    type="email"
                    required
                    pattern="^[a-zA-Z0-9._%+-]+@gmail\.com$"
                    title="Enter a valid Gmail address ending with @gmail.com"
                    value={newAdminEmail}
                    onChange={(e) => {
                      setNewAdminEmail(e.target.value.trim().toLowerCase());
                      if (adminFormError) setAdminFormError('');
                    }}
                    placeholder="officer@gmail.com"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-navy-700"
                  />
                </div>
                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    disabled={isSavingAdmin}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isSavingAdmin ? 'Adding...' : 'Add Admin'}</span>
                  </button>
                </div>
              </div>
              {adminFormError && (
                <p className="text-rose-600 text-xs font-medium">{adminFormError}</p>
              )}
            </form>

            {pendingAccessEmail && pendingAccessEmail.role === 'admin' && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <p className="font-bold text-slate-900">
                    {pendingAccessEmail.action === 'added'
                      ? `Welcome email with login details ready for ${pendingAccessEmail.to}`
                      : `Access removal email ready for ${pendingAccessEmail.to}`}
                  </p>
                  <p className="text-slate-600 truncate">
                    Subject: {pendingAccessEmail.subject}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <a
                    href={pendingAccessEmail.mailtoUrl}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-semibold transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open in Email App</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      const text = `To: ${pendingAccessEmail.to}\nSubject: ${pendingAccessEmail.subject}\n\n${pendingAccessEmail.plainBody}`;
                      void navigator.clipboard.writeText(text).then(() => {
                        onToast(`Copied email message for ${pendingAccessEmail.to}`);
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold transition cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Text</span>
                  </button>
                  <button
                    type="button"
                    onClick={onSendPendingEmailViaGmail}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold transition cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Send via Gmail</span>
                  </button>
                  <button
                    type="button"
                    onClick={onDismissPendingEmail}
                    aria-label="Dismiss email notice"
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-amber-100 transition cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Added Admins Table */}
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <h4 className="text-xs font-bold tracking-wide text-slate-700">
                  Added Admins
                </h4>
                <span className="text-xs font-mono font-semibold text-navy-900 tabular-nums">
                  ({adminsList.length})
                </span>
              </div>

              {isLoadingAdmins ? (
                <div className="py-10 px-4 text-center text-xs text-slate-500">
                  Loading added admins...
                </div>
              ) : adminsList.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-bold tracking-wide text-slate-600">
                        <th className="py-2.5 px-4">Name</th>
                        <th className="py-2.5 px-4">Gmail</th>
                        <th className="py-2.5 px-4 w-24">Role</th>
                        <th className="py-2.5 px-4 w-28">Added</th>
                        <th className="py-2.5 px-4 w-24 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {adminsList.map((admin) => (
                        <tr key={admin.id} className="hover:bg-slate-50 transition">
                          <td className="py-3 px-4 font-semibold text-slate-900">
                            {admin.name || '—'}
                          </td>
                          <td className="py-3 px-4 font-mono font-medium text-navy-900">
                            {admin.email}
                          </td>
                          <td className="py-3 px-4 font-medium text-emerald-700">
                            Admin
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-slate-500 tabular-nums">
                            {admin.createdAt || '—'}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => void onRemoveAdmin(admin.id, admin.email)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white hover:bg-rose-50 text-rose-600 border border-slate-300 hover:border-rose-300 text-[11px] font-medium transition cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Revoke</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-10 px-4 text-center text-xs text-slate-500">
                  {isCloudSuperAdmin
                    ? 'No admins added yet. Use the Add Admin form above to grant access.'
                    : `No admins loaded. Sign in with Google as ${SUPER_ADMIN_EMAIL} to add or view admins.`}
                </div>
              )}
            </div>
          </div>
        )}

        {/* PANE 5: MANAGE USERS (ADMIN ONLY) */}
        {adminTab === 'users' && !isSuperAdmin && (
          <div className="space-y-5">
            <div className="pb-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Manage Users</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Add and manage authorized Google user accounts. Automatic welcome and removal emails are sent via Gmail.
                </p>
              </div>
              <button
                type="button"
                onClick={onConnectGmail}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer shrink-0 self-start sm:self-center ${
                  gmailConnected
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{gmailConnected ? 'Gmail Alerts Connected' : 'Connect Gmail'}</span>
              </button>
            </div>

            {/* Add User Form */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setUserFormError('');
                const formattedName = cleanString(newUserName).replace(
                  /(^|\s)\S/g,
                  (ch) => ch.toUpperCase()
                );
                const gmailClean = cleanString(newUserEmail).toLowerCase();

                if (!formattedName || formattedName.length < 2) {
                  setUserFormError('Please enter a valid full name.');
                  return;
                }
                if (!/^[a-zA-Z0-9._%+-]+@gmail\.com$/.test(gmailClean)) {
                  setUserFormError('Please enter a valid @gmail.com address.');
                  return;
                }
                if (!isCloudAdmin) {
                  onToast(
                    'Sign in with Google as an authorized admin to add users',
                    'warning'
                  );
                  return;
                }
                if (usersList.some((u) => u.email === gmailClean)) {
                  setUserFormError(`${gmailClean} is already an added user.`);
                  return;
                }

                setIsSavingUser(true);
                try {
                  await onAddUser(gmailClean, formattedName);
                  setNewUserName('');
                  setNewUserEmail('');
                } finally {
                  setIsSavingUser(false);
                }
              }}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 text-xs"
            >
              <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <UserPlus className="w-3.5 h-3.5 text-navy-700" />
                <span>Add User</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                <div className="sm:col-span-4">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Name *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={newUserName}
                    onChange={(e) => {
                      const capitalized = e.target.value.replace(
                        /(^|\s)\S/g,
                        (ch) => ch.toUpperCase()
                      );
                      setNewUserName(capitalized);
                      if (userFormError) setUserFormError('');
                    }}
                    placeholder="e.g., Rajesh Kumar"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-navy-700"
                  />
                </div>
                <div className="sm:col-span-5">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Gmail *
                  </label>
                  <input
                    type="email"
                    required
                    pattern="^[a-zA-Z0-9._%+-]+@gmail\.com$"
                    title="Enter a valid Gmail address ending with @gmail.com"
                    value={newUserEmail}
                    onChange={(e) => {
                      setNewUserEmail(e.target.value.trim().toLowerCase());
                      if (userFormError) setUserFormError('');
                    }}
                    placeholder="user@gmail.com"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-navy-700"
                  />
                </div>
                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    disabled={isSavingUser}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isSavingUser ? 'Adding...' : 'Add User'}</span>
                  </button>
                </div>
              </div>
              {userFormError && (
                <p className="text-rose-600 text-xs font-medium">{userFormError}</p>
              )}
            </form>

            {pendingAccessEmail && pendingAccessEmail.role === 'user' && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <p className="font-bold text-slate-900">
                    {pendingAccessEmail.action === 'added'
                      ? `Welcome email with login details ready for ${pendingAccessEmail.to}`
                      : `Access removal email ready for ${pendingAccessEmail.to}`}
                  </p>
                  <p className="text-slate-600 truncate">
                    Subject: {pendingAccessEmail.subject}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <a
                    href={pendingAccessEmail.mailtoUrl}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-semibold transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open in Email App</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      const text = `To: ${pendingAccessEmail.to}\nSubject: ${pendingAccessEmail.subject}\n\n${pendingAccessEmail.plainBody}`;
                      void navigator.clipboard.writeText(text).then(() => {
                        onToast(`Copied email message for ${pendingAccessEmail.to}`);
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold transition cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Text</span>
                  </button>
                  <button
                    type="button"
                    onClick={onSendPendingEmailViaGmail}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold transition cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Send via Gmail</span>
                  </button>
                  <button
                    type="button"
                    onClick={onDismissPendingEmail}
                    aria-label="Dismiss email notice"
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-amber-100 transition cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Added Users Table */}
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <h4 className="text-xs font-bold tracking-wide text-slate-700">
                  Added Users
                </h4>
                <span className="text-xs font-mono font-semibold text-navy-900 tabular-nums">
                  ({usersList.length})
                </span>
              </div>

              {isLoadingUsers ? (
                <div className="py-10 px-4 text-center text-xs text-slate-500">
                  Loading added users...
                </div>
              ) : usersList.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-bold tracking-wide text-slate-600">
                        <th className="py-2.5 px-4">Name</th>
                        <th className="py-2.5 px-4">Gmail</th>
                        <th className="py-2.5 px-4 w-24">Role</th>
                        <th className="py-2.5 px-4 w-28">Added</th>
                        <th className="py-2.5 px-4 w-24 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {usersList.map((user) => (
                        <tr key={user.id} className="hover:bg-slate-50 transition">
                          <td className="py-3 px-4 font-semibold text-slate-900">
                            {user.name || '—'}
                          </td>
                          <td className="py-3 px-4 font-mono font-medium text-navy-900">
                            {user.email}
                          </td>
                          <td className="py-3 px-4 font-medium text-sky-700">
                            User
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-slate-500 tabular-nums">
                            {user.createdAt || '—'}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => void onRemoveUser(user.id, user.email)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white hover:bg-rose-50 text-rose-600 border border-slate-300 hover:border-rose-300 text-[11px] font-medium transition cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Revoke</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-10 px-4 text-center text-xs text-slate-500">
                  {isCloudAdmin
                    ? 'No users added yet. Use the Add User form above to grant access.'
                    : 'No users loaded. Sign in with Google as an authorized admin to add or view users.'}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
