export interface MasterCategory {
  id: number;
  name: string;
  code: string;
  visibleToUsers: boolean;
}

export interface ArchiveRecord {
  id: number;
  list_id: number;
  efile_no: string;
  comp_no: string;
  hard_file_no: string;
  subject: string;
  volume_label: string;
  financial_year: string;
  created_date: string;
  date_opened: string;
  date_closed: string;
  department: string;
  format_type: string;
  pdf_stored_name: string;
  drive_file_id: string;
}

export type RoleMode = 'login' | 'user' | 'admin' | 'superadmin';
export type AdminTab = 'addFile' | 'repository' | 'logo' | 'users' | 'admins';
export type DisplayMode = 'flat' | 'grouped';
export type StatusFilter = 'ALL' | 'OPEN' | 'CLOSED';
export type SortColumn = 'subject' | 'comp_no' | 'list_id' | 'financial_year' | 'created_date';
export type SortDirection = 'asc' | 'desc';

export interface AdminUserEntry {
  id: string;
  email: string;
  name: string;
  role: 'admin';
  addedBy: string;
  createdAt?: string;
}

export interface AppUserEntry {
  id: string;
  email: string;
  name: string;
  role: 'user';
  addedBy: string;
  createdAt?: string;
}

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'warning' | 'error';
}
