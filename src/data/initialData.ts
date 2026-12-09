import type { ArchiveRecord, MasterCategory } from '../types/archive';

export const DEFAULT_DRIVE_FOLDER_URL =
  'https://drive.google.com/drive/folders/1zkLVWF0_z1BsqtaJs-lL3T8QngmjtK4M';

export const INITIAL_MASTER_CATEGORIES: MasterCategory[] = [
  { id: 1, name: 'Extra Budgetary Resources (EBR) under SBM(G) from NABARD', code: 'EBR-NABARD', visibleToUsers: true },
  { id: 2, name: 'Files of Rashtriya Swachhta Kendra', code: 'RSK', visibleToUsers: true },
  { id: 3, name: 'Important Documents of SPM-NIWAS (erstwhile ICDWQ / NCDWSQ)', code: 'SPM-NIWAS Core', visibleToUsers: true },
  { id: 4, name: 'Document/Docs List No. 4', code: 'List 4', visibleToUsers: true },
  { id: 5, name: 'Pen Drives / Pics List No. 5', code: 'Media / List 5', visibleToUsers: true },
  { id: 6, name: 'Folders of Payments - Financial Year 2025-26', code: 'Payments 25-26', visibleToUsers: true },
  { id: 7, name: 'Files for Transfer: SPM-NIWAS Delhi to SPM-NIWAS Kolkata', code: 'Delhi → Kolkata', visibleToUsers: true },
];

export const INITIAL_RECORDS: ArchiveRecord[] = [
  {
    id: 1,
    list_id: 1,
    efile_no: 'S-11011/4/2018-SBM',
    comp_no: '(Comp 15127)',
    hard_file_no: 'F.No. 12-1/2018-EBR',
    subject: 'Sanction and Release of Extra Budgetary Resources (EBR) under Swachh Bharat Mission (Gramin) through NABARD - Policy Guidelines & Approvals',
    volume_label: 'Vol I',
    financial_year: '2018-19',
    created_date: '2024-01-10',
    date_opened: '2018-06-14',
    date_closed: '2020-03-31',
    department: 'SPM-NIWAS',
    format_type: 'HARD_COPY',
    pdf_stored_name: 'a4f82c10-91b4-4d2e-8a11-001e9b7c1101.pdf',
    drive_file_id: '',
  },
  {
    id: 2,
    list_id: 1,
    efile_no: 'S-11011/4/2018-SBM',
    comp_no: '(Comp 15127)',
    hard_file_no: 'F.No. 12-1/2018-EBR',
    subject: 'Sanction and Release of Extra Budgetary Resources (EBR) under Swachh Bharat Mission (Gramin) through NABARD - State-wise Utilization Certificates',
    volume_label: 'Vol 2',
    financial_year: '2019-20',
    created_date: '2024-01-10',
    date_opened: '2019-04-10',
    date_closed: '',
    department: 'SPM-NIWAS',
    format_type: 'HARD_COPY',
    pdf_stored_name: 'b7c93d21-82c5-4e3f-9b22-002e9b7c1102.pdf',
    drive_file_id: '',
  },
  {
    id: 3,
    list_id: 2,
    efile_no: 'W-11015/2/2019-RSK',
    comp_no: '(Comp 15600)',
    hard_file_no: 'RSK/Admin/01/2019',
    subject: 'Establishment and Inauguration of Rashtriya Swachhta Kendra (RSK) at Rajghat, New Delhi - Cabinet Note & Approvals',
    volume_label: 'Vol I',
    financial_year: '2019-20',
    created_date: '2024-01-12',
    date_opened: '2019-02-11',
    date_closed: '2020-09-15',
    department: 'SPM-NIWAS',
    format_type: 'E_FILE',
    pdf_stored_name: 'f4a37b65-46a9-4c7d-df66-006e9b7c1106.pdf',
    drive_file_id: '',
  },
  {
    id: 4,
    list_id: 2,
    efile_no: 'W-11015/8/2021-RSK',
    comp_no: '(Comp 16210)',
    hard_file_no: 'RSK/Ops/04/2021',
    subject: 'Standard Operating Procedures (SOP) for Guided School Tours & VIP Delegations at Rashtriya Swachhta Kendra',
    volume_label: '',
    financial_year: '2021-22',
    created_date: '2024-01-14',
    date_opened: '2021-04-05',
    date_closed: '',
    department: 'SPM-NIWAS',
    format_type: 'E_FILE',
    pdf_stored_name: '16c59d87-28cb-4e9f-f188-008e9b7c1108.pdf',
    drive_file_id: '',
  },
  {
    id: 5,
    list_id: 3,
    efile_no: 'G-20011/1/2017-ICDWQ',
    comp_no: '(Comp 14092)',
    hard_file_no: 'ICDWQ/Setup/01',
    subject: 'Cabinet Approval & Gazette Notification for Setting up International Centre for Drinking Water Quality (ICDWQ) at Joka, Kolkata',
    volume_label: 'Vol I',
    financial_year: '2017-18',
    created_date: '2024-01-15',
    date_opened: '2017-03-20',
    date_closed: '2019-11-30',
    department: 'Admin',
    format_type: 'HARD_COPY',
    pdf_stored_name: '27d6ae98-19dc-4f0a-0299-009e9b7c1109.pdf',
    drive_file_id: '',
  },
  {
    id: 6,
    list_id: 3,
    efile_no: 'G-20011/5/2020-NCDWSQ',
    comp_no: '(Comp 15844)',
    hard_file_no: 'NCDWSQ/Rename/02',
    subject: 'Renaming of NCDWSQ as Syama Prasad Mookerjee National Institute of Water and Sanitation (SPM-NIWAS) & Governing Council Constitution',
    volume_label: '',
    financial_year: '2020-21',
    created_date: '2024-01-16',
    date_opened: '2020-09-12',
    date_closed: '',
    department: 'Admin',
    format_type: 'E_FILE',
    pdf_stored_name: '38e7bf09-0aed-401b-13aa-010e9b7c1110.pdf',
    drive_file_id: '',
  },
  {
    id: 7,
    list_id: 4,
    efile_no: 'M-14012/7/2021-Tech',
    comp_no: '(Comp 16112)',
    hard_file_no: '',
    subject: 'Compendium of Water Quality Testing Protocols & NABL Accreditation Guidelines for State Laboratories',
    volume_label: '',
    financial_year: '2021-22',
    created_date: '2024-01-18',
    date_opened: '2021-09-14',
    date_closed: '',
    department: 'Technical',
    format_type: 'DIGITAL',
    pdf_stored_name: '61bae23c-dd10-434e-46dd-013e9b7c1113.pdf',
    drive_file_id: '',
  },
  {
    id: 8,
    list_id: 5,
    efile_no: '',
    comp_no: '',
    hard_file_no: 'MEDIA-PD/01/2022',
    subject: 'Digital Archive Inventory: Inauguration Photographs, Campus Drone Footage & Exhibition Panels (Pen Drive #01 Index)',
    volume_label: 'Part A',
    financial_year: '2022-23',
    created_date: '2024-01-20',
    date_opened: '2022-12-30',
    date_closed: '',
    department: 'SPM-NIWAS',
    format_type: 'DIGITAL',
    pdf_stored_name: '83dc045e-bf32-456a-68ff-015e9b7c1115.pdf',
    drive_file_id: '',
  },
  {
    id: 9,
    list_id: 6,
    efile_no: 'F-11018/1/2025-Fin',
    comp_no: '(Comp 17890)',
    hard_file_no: 'PAY/2025-26/001',
    subject: 'Grant-in-Aid Release & Quarterly Expenditure Sanction Orders - SPM-NIWAS Recurring & Capital Heads (FY 2025-26)',
    volume_label: 'Q1-Q2',
    financial_year: '2025-26',
    created_date: '2025-04-03',
    date_opened: '2025-04-03',
    date_closed: '',
    department: 'Finance',
    format_type: 'E_FILE',
    pdf_stored_name: 'a5fe2670-9154-478c-8a11-017e9b7c1117.pdf',
    drive_file_id: '',
  },
  {
    id: 10,
    list_id: 7,
    efile_no: 'A-42011/2/2023-Admin',
    comp_no: '(Comp 16950)',
    hard_file_no: 'TRF/DEL-KOL/01',
    subject: 'Master Handover-Takeover Register of Physical Files Transferred from DDWS New Delhi Office to SPM-NIWAS Kolkata Campus',
    volume_label: 'Vol I',
    financial_year: '2023-24',
    created_date: '2024-01-25',
    date_opened: '2023-08-14',
    date_closed: '',
    department: 'Admin',
    format_type: 'HARD_COPY',
    pdf_stored_name: 'd82159a3-6487-4abf-bd44-020e9b7c1120.pdf',
    drive_file_id: '',
  },
];

export function cleanString(val: unknown): string {
  if (val === null || val === undefined) return '';
  const str = String(val).trim();
  return str === 'NULL' || str === 'null' || str === 'undefined' ? '' : str;
}

export function getCategoryById(
  categories: MasterCategory[],
  listId: number
): MasterCategory {
  return (
    categories.find((c) => Number(c.id) === Number(listId)) || {
      id: listId,
      name: `Category #${listId}`,
      code: `List ${listId}`,
      visibleToUsers: true,
    }
  );
}

export function normalizeGroupKey(rec: ArchiveRecord): string {
  const comp = cleanString(rec.comp_no).replace(/[^0-9]/g, '');
  if (comp) return `COMP_${comp}`;
  const efile = cleanString(rec.efile_no).toUpperCase().replace(/\s+/g, '');
  if (efile) return `EFILE_${efile}`;
  return `SINGLE_${rec.id}`;
}

export function buildDummyPdfBlobUrl(
  rec: ArchiveRecord,
  categories: MasterCategory[]
): string {
  const cat = getCategoryById(categories, rec.list_id);
  const isClosed = cleanString(rec.date_closed) !== '';
  const escapePdfText = (str: unknown) =>
    cleanString(str)
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)')
      .replace(/[^\x20-\x7E]/g, '-');

  const wrapLines = (text: string, maxLen = 74) => {
    const words = escapePdfText(text).split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let line = '';
    words.forEach((w) => {
      if ((line + ' ' + w).trim().length > maxLen) {
        if (line) lines.push(line);
        line = w;
      } else {
        line = (line + ' ' + w).trim();
      }
    });
    if (line) lines.push(line);
    return lines.length ? lines : ['(No text recorded)'];
  };

  const subjectLines = wrapLines(rec.subject, 72).slice(0, 4);
  const dummyEntriesByList: Record<number, string[]> = {
    1: [
      '1. Sanction Order No. S-11011/4/2018-SBM issued for NABARD EBR tranche release.',
      '2. State-wise Utilization Certificate (UC) verification checklist attached (pp. 12-48).',
      '3. IFD Concurrence Diary No. 418/IFD/2018-19 recorded on Note Sheet page 06.',
    ],
    2: [
      '1. Rashtriya Swachhta Kendra (RSK) Rajghat curatorial & gallery handover minutes.',
      '2. Visitor footfall log, AV installation test report & security clearance memo.',
      '3. Approved SOP for official school delegations and dignitary visits (pp. 01-29).',
    ],
    3: [
      '1. Gazette Notification & Governing Council resolution for SPM-NIWAS Joka campus.',
      '2. Institutional transition docket from erstwhile ICDWQ / NCDWSQ to SPM-NIWAS.',
      '3. Authenticated copy placed in Central Digital Archive for permanent retention.',
    ],
    4: [
      '1. Technical standard operating guidelines & water quality testing protocol annexures.',
      '2. Laboratory accreditation compliance matrix and peer-review committee remarks.',
      '3. Circulated to State Water & Sanitation Missions for field implementation.',
    ],
    5: [
      '1. Digital Media & Archival Photography Inventory Index (High-Res RAW/JPG assets).',
      '2. Campus inauguration visual documentation & exhibition panel master layouts.',
      '3. Checksum verification completed prior to repository ingestion.',
    ],
    6: [
      '1. Grant-in-Aid disbursement voucher, PFMS sanction ID & bank scroll summary.',
      '2. Internal Audit & Pay & Accounts Office (PAO) reconciliation statement (FY 25-26).',
      '3. Supporting bills and utilization milestones verified by Finance Division.',
    ],
    7: [
      '1. Physical File Transfer Handover-Takeover Schedule (New Delhi to Kolkata Campus).',
      '2. Carton-wise barcode manifest and receiving officer acknowledgement receipt.',
      '3. Digitized PDF cross-referenced with Computer No. & Hard File Register.',
    ],
  };
  const dummyNotes = dummyEntriesByList[Number(rec.list_id)] || dummyEntriesByList[1];

  const contentCommands: string[] = [
    'BT',
    '/F2 11 Tf 50 755 Td (GOVERNMENT OF INDIA - MINISTRY OF JAL SHAKTI) Tj',
    '/F2 13 Tf 0 -18 Td (SPM-NIWAS DIGITAL ARCHIVE - SCANNED FILE DOSSIER) Tj',
    '/F1 9 Tf 0 -14 Td (Syama Prasad Mookerjee National Institute of Water and Sanitation, Kolkata) Tj',
    '0 -16 Td (------------------------------------------------------------------------------------) Tj',
    `/F2 10 Tf 0 -20 Td (ARCHIVE RECORD ID: #${rec.id}    |    STATUS: ${isClosed ? 'CLOSED' : 'OPEN (ACTIVE)'}    |    FY: ${escapePdfText(rec.financial_year || 'N/A')}) Tj`,
    `/F1 10 Tf 0 -16 Td (Computer No.: ${escapePdfText(rec.comp_no || 'N/A')}    |    E-File No.: ${escapePdfText(rec.efile_no || 'N/A')}) Tj`,
    `0 -15 Td (Hard File No.: ${escapePdfText(rec.hard_file_no || 'N/A')}    |    Volume: ${escapePdfText(rec.volume_label || 'Main')}    |    Dept: ${escapePdfText(rec.department || 'SPM-NIWAS')}) Tj`,
    `0 -15 Td (Category List: #${rec.list_id} - ${escapePdfText(cat.name).slice(0, 68)}) Tj`,
    `0 -15 Td (Date Opened: ${escapePdfText(rec.date_opened || 'N/A')}    |    Date Closed: ${escapePdfText(rec.date_closed || 'Active')}) Tj`,
    `0 -15 Td (Stored PDF Asset: ${escapePdfText(rec.pdf_stored_name)}) Tj`,
    '0 -16 Td (------------------------------------------------------------------------------------) Tj',
    '/F2 10 Tf 0 -20 Td (OFFICIAL FILE SUBJECT:) Tj',
    '/F1 10 Tf',
  ];

  subjectLines.forEach((line) => {
    contentCommands.push(`0 -15 Td (${line}) Tj`);
  });

  contentCommands.push('0 -22 Td /F2 10 Tf (DIGITIZED NOTE SHEET & ENCLOSURE SUMMARY (SAMPLE ARCHIVE ENTRY):) Tj');
  contentCommands.push('/F1 9.5 Tf');
  dummyNotes.forEach((note) => {
    contentCommands.push(`0 -16 Td (${escapePdfText(note)}) Tj`);
  });

  contentCommands.push('0 -28 Td /F2 9 Tf (PAGE 01 OF 01  -  DIGITALLY INDEXED & VERIFIED IN SPM-NIWAS DMS) Tj');
  contentCommands.push('ET');

  const streamBody = contentCommands.join('\n');
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${streamBody.length} >>\nstream\n${streamBody}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((obj) => {
    offsets.push(pdf.length);
    pdf += obj;
  });
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  const blob = new Blob([pdf], { type: 'application/pdf' });
  return URL.createObjectURL(blob);
}
