import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { cleanString } from '../data/initialData';
import type { ArchiveRecord, MasterCategory } from '../types/archive';

interface RecordModalProps {
  isOpen: boolean;
  record: ArchiveRecord | null;
  nextId: number;
  masterCategories: MasterCategory[];
  onClose: () => void;
  onSave: (payload: ArchiveRecord, isEdit: boolean) => void;
}

export const RecordModal: React.FC<RecordModalProps> = ({
  isOpen,
  record,
  nextId,
  masterCategories,
  onClose,
  onSave,
}) => {
  const today = new Date().toISOString().slice(0, 10);

  const [compNo, setCompNo] = useState('');
  const [efileNo, setEfileNo] = useState('');
  const [hardFileNo, setHardFileNo] = useState('');
  const [department, setDepartment] = useState('Admin');
  const [formatType, setFormatType] = useState('HARD_COPY');
  const [subject, setSubject] = useState('');
  const [listId, setListId] = useState<number>(1);
  const [volumeLabel, setVolumeLabel] = useState('');
  const [financialYear, setFinancialYear] = useState('2025-26');
  const [createdDate, setCreatedDate] = useState(today);
  const [dateOpened, setDateOpened] = useState(today);
  const [dateClosed, setDateClosed] = useState('');
  const [pdfStoredName, setPdfStoredName] = useState('');
  const [driveFileId, setDriveFileId] = useState('');
  const [dateError, setDateError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setDateError('');
    if (record) {
      setCompNo(cleanString(record.comp_no));
      setEfileNo(cleanString(record.efile_no));
      setHardFileNo(cleanString(record.hard_file_no));
      setDepartment(cleanString(record.department || 'Admin'));
      setFormatType(cleanString(record.format_type || 'HARD_COPY'));
      setSubject(cleanString(record.subject));
      setListId(Number(record.list_id || 1));
      setVolumeLabel(cleanString(record.volume_label));
      setFinancialYear(cleanString(record.financial_year));
      setCreatedDate(cleanString(record.created_date || today));
      setDateOpened(cleanString(record.date_opened));
      setDateClosed(cleanString(record.date_closed));
      setPdfStoredName(cleanString(record.pdf_stored_name));
      setDriveFileId(cleanString(record.drive_file_id));
    } else {
      setCompNo('');
      setEfileNo('');
      setHardFileNo('');
      setDepartment('Admin');
      setFormatType('HARD_COPY');
      setSubject('');
      setListId(Number(masterCategories[0]?.id || 1));
      setVolumeLabel('');
      setFinancialYear('2025-26');
      setCreatedDate(today);
      setDateOpened(today);
      setDateClosed('');
      setPdfStoredName(
        `${typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Date.now()}.pdf`
      );
      setDriveFileId('');
    }
  }, [isOpen, record, masterCategories, today]);

  if (!isOpen) return null;

  const isEdit = record !== null;
  const recordId = isEdit ? record.id : nextId;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (dateOpened && dateClosed && dateClosed < dateOpened) {
      setDateError('Date Closed cannot be earlier than Date Opened.');
      return;
    }
    setDateError('');
    onSave(
      {
        id: recordId,
        list_id: Number(listId),
        comp_no: cleanString(compNo),
        efile_no: cleanString(efileNo),
        hard_file_no: cleanString(hardFileNo),
        department: cleanString(department) || 'Admin',
        format_type: cleanString(formatType) || 'HARD_COPY',
        subject: cleanString(subject),
        volume_label: cleanString(volumeLabel),
        financial_year: cleanString(financialYear),
        created_date: cleanString(createdDate) || today,
        date_opened: cleanString(dateOpened),
        date_closed: cleanString(dateClosed),
        pdf_stored_name: cleanString(pdfStoredName),
        drive_file_id: cleanString(driveFileId),
      },
      isEdit
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
      />
      <div className="relative bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden z-10">
        <div className="px-6 py-4 bg-navy-900 text-white flex items-center justify-between">
          <h3 className="text-sm font-bold">
            {isEdit ? `Edit Archive Record #${recordId}` : 'Add New File Record'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-6 space-y-4 text-xs max-h-[80vh] overflow-y-auto"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">ID</label>
              <input
                type="number"
                value={recordId}
                readOnly
                className="w-full border border-slate-200 bg-slate-50 text-slate-500 rounded-lg px-3 py-2 font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Computer No.
              </label>
              <input
                type="text"
                value={compNo}
                onChange={(e) => setCompNo(e.target.value)}
                onBlur={() => {
                  const v = cleanString(compNo);
                  if (/^\d+$/.test(v)) setCompNo(`(Comp ${v})`);
                }}
                placeholder="e.g., (Comp 15127)"
                className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                E-File No.
              </label>
              <input
                type="text"
                value={efileNo}
                onChange={(e) => setEfileNo(e.target.value)}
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
                value={hardFileNo}
                onChange={(e) => setHardFileNo(e.target.value)}
                placeholder="e.g., F.No. 12-1/2018-EBR"
                className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Department
              </label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g., Admin"
                className="w-full border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Format Type
              </label>
              <select
                value={formatType}
                onChange={(e) => setFormatType(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
              >
                <option value="HARD_COPY">HARD_COPY</option>
                <option value="E_FILE">E_FILE</option>
                <option value="DIGITAL">DIGITAL</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Subject *
            </label>
            <textarea
              rows={3}
              required
              minLength={5}
              value={subject}
              onChange={(e) => {
                const v = e.target.value;
                setSubject(v ? v.charAt(0).toUpperCase() + v.slice(1) : v);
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
                value={listId}
                onChange={(e) => setListId(Number(e.target.value))}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
              >
                {masterCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    #{c.id} - {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Volume Label
              </label>
              <input
                type="text"
                value={volumeLabel}
                onChange={(e) => setVolumeLabel(e.target.value)}
                placeholder="e.g., Vol I, Vol 2"
                className="w-full border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Financial Year
              </label>
              <input
                type="text"
                value={financialYear}
                onChange={(e) => setFinancialYear(e.target.value)}
                placeholder="e.g., 2018-19"
                className="w-full border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Created Date
              </label>
              <input
                type="date"
                value={createdDate}
                onChange={(e) => setCreatedDate(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Date Opened
              </label>
              <input
                type="date"
                value={dateOpened}
                onChange={(e) => {
                  setDateOpened(e.target.value);
                  setDateError('');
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
                value={dateClosed}
                onChange={(e) => {
                  setDateClosed(e.target.value);
                  setDateError('');
                }}
                className="w-full border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>
          </div>

          {dateError && (
            <p className="text-rose-600 text-xs font-medium">{dateError}</p>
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
                value={pdfStoredName}
                onChange={(e) => setPdfStoredName(e.target.value)}
                placeholder="uuid.pdf"
                className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Drive File ID (Optional)
              </label>
              <input
                type="text"
                pattern="^[a-zA-Z0-9_-]*$"
                value={driveFileId}
                onChange={(e) => setDriveFileId(e.target.value)}
                placeholder="Google Drive File ID"
                className="w-full border border-slate-300 rounded-lg px-3 py-2 font-mono"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-medium hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-navy-900 text-white font-semibold hover:bg-navy-800 cursor-pointer"
            >
              Save File
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
