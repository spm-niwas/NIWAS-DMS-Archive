import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { cleanString } from '../data/initialData';
import { extractDriveFileId } from './driveResolver';
import {
  OperationType,
  SUPER_ADMIN_EMAIL,
  db,
  emailToDocId,
  handleFirestoreError,
} from '../firebase';
import type {
  AdminUserEntry,
  AppUserEntry,
  ArchiveRecord,
  MasterCategory,
} from '../types/archive';

const RECORDS_COLLECTION = 'archive_records';
const CATEGORIES_COLLECTION = 'master_categories';
const SETTINGS_COLLECTION = 'app_settings';
const SETTINGS_DOC_ID = 'archive_config';
const ADMINS_COLLECTION = 'admins';
const USERS_COLLECTION = 'users';

function clampString(val: unknown, maxLen: number): string {
  return cleanString(val).slice(0, maxLen);
}

function sanitizeFormatType(val: unknown): 'HARD_COPY' | 'E_FILE' | 'DIGITAL' {
  const s = cleanString(val).toUpperCase();
  if (s === 'E_FILE' || s === 'DIGITAL') return s;
  return 'HARD_COPY';
}

function sanitizePdfName(val: unknown, fallbackId: number): string {
  const raw = clampString(val, 200).replace(/[^a-zA-Z0-9._-]/g, '_');
  if (/^[a-zA-Z0-9._-]+\.pdf$/.test(raw) && raw.length >= 5) {
    return raw;
  }
  return `record_${fallbackId}.pdf`;
}

function sanitizeDriveId(val: unknown): string {
  const extracted = extractDriveFileId(val) || cleanString(val);
  return extracted.slice(0, 128).replace(/[^a-zA-Z0-9_-]/g, '');
}

function sanitizeSubject(val: unknown, fallbackId: number): string {
  const s = clampString(val, 1000);
  return s.length >= 3 ? s : `Archive File #${fallbackId}`;
}

export async function checkUserRoleStatus(
  email: string | null,
  emailVerified: boolean
): Promise<{ isRegistered: boolean; isAdmin: boolean; isSuperAdmin: boolean }> {
  if (!email || !emailVerified) {
    return { isRegistered: false, isAdmin: false, isSuperAdmin: false };
  }
  const normalized = email.trim().toLowerCase();
  if (normalized === SUPER_ADMIN_EMAIL) {
    return { isRegistered: true, isAdmin: true, isSuperAdmin: true };
  }
  const docId = emailToDocId(normalized);
  const adminPath = `${ADMINS_COLLECTION}/${docId}`;
  try {
    const adminSnap = await getDoc(doc(db, ADMINS_COLLECTION, docId));
    const adminData = adminSnap.data();
    const isDesignatedAdmin =
      adminSnap.exists() &&
      adminData?.email === normalized &&
      adminData?.role === 'admin';
    if (isDesignatedAdmin) {
      return { isRegistered: true, isAdmin: true, isSuperAdmin: false };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, adminPath);
  }

  const userPath = `${USERS_COLLECTION}/${docId}`;
  try {
    const userSnap = await getDoc(doc(db, USERS_COLLECTION, docId));
    const userData = userSnap.data();
    const isDesignatedUser =
      userSnap.exists() &&
      userData?.email === normalized &&
      userData?.role === 'user';
    return { isRegistered: isDesignatedUser, isAdmin: false, isSuperAdmin: false };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }
}

export async function fetchAdminsList(): Promise<AdminUserEntry[]> {
  try {
    const q = query(collection(db, ADMINS_COLLECTION), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const ts = data.createdAt instanceof Timestamp
          ? data.createdAt.toDate().toISOString().slice(0, 10)
          : '';
        return {
          id: d.id,
          email: cleanString(data.email).toLowerCase(),
          name: cleanString(data.name),
          role: 'admin' as const,
          addedBy: cleanString(data.addedBy),
          createdAt: ts,
        };
      })
      .sort((a, b) => a.email.localeCompare(b.email));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ADMINS_COLLECTION);
  }
}

export async function addAdminToCloud(
  email: string,
  name: string,
  addedByUid: string
): Promise<AdminUserEntry> {
  const normalized = email.trim().toLowerCase();
  const docId = emailToDocId(normalized);
  const path = `${ADMINS_COLLECTION}/${docId}`;
  const clampedName = clampString(name, 120);

  try {
    await setDoc(doc(db, ADMINS_COLLECTION, docId), {
      email: normalized.slice(0, 180),
      name: clampedName,
      role: 'admin',
      addedBy: addedByUid,
      createdAt: serverTimestamp(),
    });
    return {
      id: docId,
      email: normalized,
      name: clampedName,
      role: 'admin',
      addedBy: addedByUid,
      createdAt: new Date().toISOString().slice(0, 10),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminFromCloud(adminDocId: string): Promise<void> {
  const path = `${ADMINS_COLLECTION}/${adminDocId}`;
  try {
    await deleteDoc(doc(db, ADMINS_COLLECTION, adminDocId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUsersList(): Promise<AppUserEntry[]> {
  try {
    const q = query(collection(db, USERS_COLLECTION), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const ts = data.createdAt instanceof Timestamp
          ? data.createdAt.toDate().toISOString().slice(0, 10)
          : '';
        return {
          id: d.id,
          email: cleanString(data.email).toLowerCase(),
          name: cleanString(data.name),
          role: 'user' as const,
          addedBy: cleanString(data.addedBy),
          createdAt: ts,
        };
      })
      .sort((a, b) => a.email.localeCompare(b.email));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, USERS_COLLECTION);
  }
}

export async function addUserToCloud(
  email: string,
  name: string,
  addedByUid: string
): Promise<AppUserEntry> {
  const normalized = email.trim().toLowerCase();
  const docId = emailToDocId(normalized);
  const path = `${USERS_COLLECTION}/${docId}`;
  const clampedName = clampString(name, 120);

  try {
    await setDoc(doc(db, USERS_COLLECTION, docId), {
      email: normalized.slice(0, 180),
      name: clampedName,
      role: 'user',
      addedBy: addedByUid,
      createdAt: serverTimestamp(),
    });
    return {
      id: docId,
      email: normalized,
      name: clampedName,
      role: 'user',
      addedBy: addedByUid,
      createdAt: new Date().toISOString().slice(0, 10),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeUserFromCloud(userDocId: string): Promise<void> {
  const path = `${USERS_COLLECTION}/${userDocId}`;
  try {
    await deleteDoc(doc(db, USERS_COLLECTION, userDocId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchCloudArchiveState(isAdminUser: boolean): Promise<{
  records: ArchiveRecord[];
  categories: MasterCategory[];
  settings: {
    repositoryDriveUrl: string;
    brandLogoDataUrl: string;
    brandLogoFileName: string;
  } | null;
}> {
  let records: ArchiveRecord[] = [];
  let categories: MasterCategory[] = [];
  let settings: {
    repositoryDriveUrl: string;
    brandLogoDataUrl: string;
    brandLogoFileName: string;
  } | null = null;

  try {
    const recQuery = isAdminUser
      ? query(collection(db, RECORDS_COLLECTION), limit(500))
      : query(
          collection(db, RECORDS_COLLECTION),
          where('visibility', '==', 'public'),
          limit(500)
        );
    const recSnap = await getDocs(recQuery);
    records = recSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: Number(data.id),
          list_id: Number(data.list_id || 1),
          efile_no: cleanString(data.efile_no),
          comp_no: cleanString(data.comp_no),
          hard_file_no: cleanString(data.hard_file_no),
          subject: cleanString(data.subject),
          volume_label: cleanString(data.volume_label),
          financial_year: cleanString(data.financial_year),
          created_date: cleanString(data.created_date),
          date_opened: cleanString(data.date_opened),
          date_closed: cleanString(data.date_closed),
          department: cleanString(data.department),
          format_type: cleanString(data.format_type || 'HARD_COPY'),
          pdf_stored_name: cleanString(data.pdf_stored_name),
          drive_file_id: cleanString(data.drive_file_id),
        };
      })
      .sort((a, b) => a.id - b.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, RECORDS_COLLECTION);
  }

  try {
    const catQuery = isAdminUser
      ? query(collection(db, CATEGORIES_COLLECTION), limit(100))
      : query(
          collection(db, CATEGORIES_COLLECTION),
          where('visibleToUsers', '==', true),
          limit(100)
        );
    const catSnap = await getDocs(catQuery);
    categories = catSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: Number(data.id),
          name: cleanString(data.name),
          code: cleanString(data.code),
          visibleToUsers: Boolean(data.visibleToUsers),
        };
      })
      .sort((a, b) => a.id - b.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, CATEGORIES_COLLECTION);
  }

  const settingsPath = `${SETTINGS_COLLECTION}/${SETTINGS_DOC_ID}`;
  try {
    const settingsQuery = isAdminUser
      ? query(collection(db, SETTINGS_COLLECTION), limit(10))
      : query(
          collection(db, SETTINGS_COLLECTION),
          where('isPublicConfig', '==', true),
          limit(10)
        );
    const settingsSnap = await getDocs(settingsQuery);
    const configDoc = settingsSnap.docs.find((d) => d.id === SETTINGS_DOC_ID);
    if (configDoc) {
      const data = configDoc.data();
      settings = {
        repositoryDriveUrl: cleanString(data.repositoryDriveUrl),
        brandLogoDataUrl: cleanString(data.brandLogoDataUrl),
        brandLogoFileName: cleanString(data.brandLogoFileName),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, settingsPath);
  }

  return { records, categories, settings };
}

export async function saveArchiveRecordToCloud(
  record: ArchiveRecord,
  uid: string
): Promise<void> {
  const docId = String(record.id);
  const path = `${RECORDS_COLLECTION}/${docId}`;
  const ref = doc(db, RECORDS_COLLECTION, docId);

  const sanitizedFields = {
    list_id: Math.max(1, Number(record.list_id) || 1),
    efile_no: clampString(record.efile_no, 120),
    comp_no: clampString(record.comp_no, 80),
    hard_file_no: clampString(record.hard_file_no, 120),
    subject: sanitizeSubject(record.subject, record.id),
    volume_label: clampString(record.volume_label, 60),
    financial_year: clampString(record.financial_year, 30),
    created_date: clampString(record.created_date, 30),
    date_opened: clampString(record.date_opened, 30),
    date_closed: clampString(record.date_closed, 30),
    department: clampString(record.department || 'SPM-NIWAS', 80),
    format_type: sanitizeFormatType(record.format_type),
    pdf_stored_name: sanitizePdfName(record.pdf_stored_name, record.id),
    drive_file_id: sanitizeDriveId(record.drive_file_id),
    visibility: 'public' as const,
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, sanitizedFields);
    } else {
      await setDoc(ref, {
        id: Math.max(1, Number(record.id)),
        ...sanitizedFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteArchiveRecordFromCloud(recordId: number): Promise<void> {
  const docId = String(recordId);
  const path = `${RECORDS_COLLECTION}/${docId}`;
  try {
    await deleteDoc(doc(db, RECORDS_COLLECTION, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveAppSettingsToCloud(
  settings: {
    repositoryDriveUrl: string;
    brandLogoDataUrl: string;
    brandLogoFileName: string;
  },
  uid: string
): Promise<void> {
  const path = `${SETTINGS_COLLECTION}/${SETTINGS_DOC_ID}`;
  const ref = doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID);
  const safeLogoUrl =
    settings.brandLogoDataUrl.length <= 290000
      ? settings.brandLogoDataUrl
      : '';

  const payload = {
    repositoryDriveUrl: clampString(settings.repositoryDriveUrl, 500),
    brandLogoDataUrl: safeLogoUrl,
    brandLogoFileName: clampString(settings.brandLogoFileName, 160),
    isPublicConfig: true,
    updatedBy: uid,
    updatedAt: serverTimestamp(),
  };

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncBulkArchiveToCloud(
  records: ArchiveRecord[],
  categories: MasterCategory[],
  settings: {
    repositoryDriveUrl: string;
    brandLogoDataUrl: string;
    brandLogoFileName: string;
  },
  uid: string
): Promise<void> {
  const CHUNK_SIZE = 400;

  try {
    const metaBatch = writeBatch(db);
    for (const cat of categories) {
      const catRef = doc(db, CATEGORIES_COLLECTION, String(cat.id));
      const snap = await getDoc(catRef);
      const catFields = {
        name: clampString(cat.name, 240) || `Category #${cat.id}`,
        code: clampString(cat.code, 60) || `List ${cat.id}`,
        visibleToUsers: Boolean(cat.visibleToUsers),
        updatedAt: serverTimestamp(),
      };
      if (snap.exists()) {
        metaBatch.update(catRef, catFields);
      } else {
        metaBatch.set(catRef, {
          id: Math.max(1, Number(cat.id)),
          ...catFields,
          createdAt: serverTimestamp(),
        });
      }
    }

    const settingsRef = doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID);
    const settingsSnap = await getDoc(settingsRef);
    const safeLogoUrl =
      settings.brandLogoDataUrl.length <= 290000
        ? settings.brandLogoDataUrl
        : '';
    const settingsPayload = {
      repositoryDriveUrl: clampString(settings.repositoryDriveUrl, 500),
      brandLogoDataUrl: safeLogoUrl,
      brandLogoFileName: clampString(settings.brandLogoFileName, 160),
      isPublicConfig: true,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    };
    if (settingsSnap.exists()) {
      metaBatch.update(settingsRef, settingsPayload);
    } else {
      metaBatch.set(settingsRef, {
        ...settingsPayload,
        createdAt: serverTimestamp(),
      });
    }
    await metaBatch.commit();

    for (let i = 0; i < records.length; i += CHUNK_SIZE) {
      const slice = records.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const rec of slice) {
        const recRef = doc(db, RECORDS_COLLECTION, String(rec.id));
        const recSnap = await getDoc(recRef);
        const recFields = {
          list_id: Math.max(1, Number(rec.list_id) || 1),
          efile_no: clampString(rec.efile_no, 120),
          comp_no: clampString(rec.comp_no, 80),
          hard_file_no: clampString(rec.hard_file_no, 120),
          subject: sanitizeSubject(rec.subject, rec.id),
          volume_label: clampString(rec.volume_label, 60),
          financial_year: clampString(rec.financial_year, 30),
          created_date: clampString(rec.created_date, 30),
          date_opened: clampString(rec.date_opened, 30),
          date_closed: clampString(rec.date_closed, 30),
          department: clampString(rec.department || 'SPM-NIWAS', 80),
          format_type: sanitizeFormatType(rec.format_type),
          pdf_stored_name: sanitizePdfName(rec.pdf_stored_name, rec.id),
          drive_file_id: sanitizeDriveId(rec.drive_file_id),
          visibility: 'public' as const,
          updatedBy: uid,
          updatedAt: serverTimestamp(),
        };
        if (recSnap.exists()) {
          batch.update(recRef, recFields);
        } else {
          batch.set(recRef, {
            id: Math.max(1, Number(rec.id)),
            ...recFields,
            createdAt: serverTimestamp(),
          });
        }
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, RECORDS_COLLECTION);
  }
}

export async function syncRecordsBatchToCloud(
  recordsToSync: ArchiveRecord[],
  uid: string
): Promise<void> {
  if (recordsToSync.length === 0) return;
  const CHUNK_SIZE = 400;

  try {
    for (let i = 0; i < recordsToSync.length; i += CHUNK_SIZE) {
      const slice = recordsToSync.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);
      for (const rec of slice) {
        const recRef = doc(db, RECORDS_COLLECTION, String(rec.id));
        const recSnap = await getDoc(recRef);
        const recFields = {
          list_id: Math.max(1, Number(rec.list_id) || 1),
          efile_no: clampString(rec.efile_no, 120),
          comp_no: clampString(rec.comp_no, 80),
          hard_file_no: clampString(rec.hard_file_no, 120),
          subject: sanitizeSubject(rec.subject, rec.id),
          volume_label: clampString(rec.volume_label, 60),
          financial_year: clampString(rec.financial_year, 30),
          created_date: clampString(rec.created_date, 30),
          date_opened: clampString(rec.date_opened, 30),
          date_closed: clampString(rec.date_closed, 30),
          department: clampString(rec.department || 'SPM-NIWAS', 80),
          format_type: sanitizeFormatType(rec.format_type),
          pdf_stored_name: sanitizePdfName(rec.pdf_stored_name, rec.id),
          drive_file_id: sanitizeDriveId(rec.drive_file_id),
          visibility: 'public' as const,
          updatedBy: uid,
          updatedAt: serverTimestamp(),
        };
        if (recSnap.exists()) {
          batch.update(recRef, recFields);
        } else {
          batch.set(recRef, {
            id: Math.max(1, Number(rec.id)),
            ...recFields,
            createdAt: serverTimestamp(),
          });
        }
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, RECORDS_COLLECTION);
  }
}
