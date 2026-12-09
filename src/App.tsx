import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import * as XLSX from 'xlsx';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { AdminView } from './components/AdminView';
import { DocumentDrawer } from './components/DocumentDrawer';
import { FloatingRoleSwitcher } from './components/FloatingRoleSwitcher';
import { Header } from './components/Header';
import { LoginView } from './components/LoginView';
import { RecordModal } from './components/RecordModal';
import { UserView } from './components/UserView';
import {
  DEFAULT_DRIVE_FOLDER_URL,
  INITIAL_MASTER_CATEGORIES,
  INITIAL_RECORDS,
  cleanString,
  getCategoryById,
} from './data/initialData';
import { auth, googleProvider, SUPER_ADMIN_EMAIL } from './firebase';
import {
  addAdminToCloud,
  addUserToCloud,
  checkUserRoleStatus,
  deleteArchiveRecordFromCloud,
  fetchAdminsList,
  fetchCloudArchiveState,
  fetchUsersList,
  removeAdminFromCloud,
  removeUserFromCloud,
  saveAppSettingsToCloud,
  saveArchiveRecordToCloud,
  syncBulkArchiveToCloud,
} from './services/archiveFirestore';
import type {
  AdminTab,
  AdminUserEntry,
  AppUserEntry,
  ArchiveRecord,
  MasterCategory,
  RoleMode,
  ToastItem,
} from './types/archive';

const STORAGE_KEYS = {
  RECORDS: 'spmniwas_archive_records_v1',
  CATEGORIES: 'spmniwas_master_categories_v1',
  DRIVE_URL: 'spmniwas_drive_folder_url_v1',
  BRAND_LOGO: 'spmniwas_brand_logo',
  BRAND_LOGO_NAME: 'spmniwas_brand_logo_name',
};

function readStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const isDesignView =
  import.meta.env.DEV &&
  (typeof window === 'undefined' || !window.location.hostname.startsWith('ais-pre-'));

function getUserEmail(user: User | null): string | null {
  if (!user) return null;
  return (
    user.email ||
    user.providerData?.find((p) => Boolean(p?.email))?.email ||
    null
  );
}

function formatGoogleSignInError(err: unknown): {
  message: string;
  severity: 'warning' | 'error';
} {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const rawMessage = err instanceof Error ? err.message : String(err || '');

  if (code === 'auth/popup-closed-by-user' || rawMessage.includes('popup-closed')) {
    return {
      message: 'Google sign-in popup was closed before completing sign-in.',
      severity: 'warning',
    };
  }
  if (code === 'auth/cancelled-popup-request') {
    return {
      message: 'Previous sign-in request was cancelled. Please try again.',
      severity: 'warning',
    };
  }
  if (code === 'auth/popup-blocked') {
    return {
      message:
        'Sign-in popup was blocked by your browser. Please allow popups for this site and try again.',
      severity: 'error',
    };
  }
  if (code === 'auth/unauthorized-domain') {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return {
      message: `Domain "${host}" is not authorized in Firebase Authentication. Add it in Firebase Console → Authentication → Settings → Authorized domains.`,
      severity: 'error',
    };
  }
  if (code === 'auth/operation-not-allowed') {
    return {
      message: 'Google Sign-In is not enabled in Firebase Authentication.',
      severity: 'error',
    };
  }
  if (code === 'auth/network-request-failed') {
    return {
      message: 'Network error while contacting Google Sign-In. Please check your connection.',
      severity: 'error',
    };
  }
  if (code === 'auth/user-disabled') {
    return {
      message: 'This Google account has been disabled.',
      severity: 'error',
    };
  }

  return {
    message: code
      ? `Google sign-in failed (${code}): ${rawMessage}`
      : rawMessage || 'Could not complete Google sign-in.',
    severity: 'error',
  };
}

export default function App() {
  const [records, setRecords] = useState<ArchiveRecord[]>(() =>
    readStoredJson<ArchiveRecord[]>(STORAGE_KEYS.RECORDS, INITIAL_RECORDS)
  );
  const [masterCategories, setMasterCategories] = useState<MasterCategory[]>(() =>
    readStoredJson<MasterCategory[]>(
      STORAGE_KEYS.CATEGORIES,
      INITIAL_MASTER_CATEGORIES
    )
  );
  const [repositoryDriveUrl, setRepositoryDriveUrl] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.DRIVE_URL) || DEFAULT_DRIVE_FOLDER_URL;
    } catch {
      return DEFAULT_DRIVE_FOLDER_URL;
    }
  });
  const [brandLogoDataUrl, setBrandLogoDataUrl] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.BRAND_LOGO) || '';
    } catch {
      return '';
    }
  });
  const [brandLogoFileName, setBrandLogoFileName] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.BRAND_LOGO_NAME) || '';
    } catch {
      return '';
    }
  });

  // Firebase Auth & Cloud Sync state
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isRegisteredUser, setIsRegisteredUser] = useState(false);
  const [isCloudAdmin, setIsCloudAdmin] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [adminsList, setAdminsList] = useState<AdminUserEntry[]>([]);
  const [isLoadingAdmins, setIsLoadingAdmins] = useState(false);
  const [usersList, setUsersList] = useState<AppUserEntry[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);
  const isSigningInFlowRef = useRef(false);

  const [role, setRole] = useState<RoleMode>('login');
  const [adminTab, setAdminTab] = useState<AdminTab>('addFile');
  const [datasetSourceLabel, setDatasetSourceLabel] = useState(
    'Sample Register Loaded'
  );
  const [isCustomDataset, setIsCustomDataset] = useState(false);

  // User View Search
  const [searchQuery, setSearchQuery] = useState('');

  // Drawer & Modal State
  const [activeDrawerRecordId, setActiveDrawerRecordId] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalRecordId, setModalRecordId] = useState<number | null>(null);
  const [externalAdminEditId, setExternalAdminEditId] = useState<number | null>(null);
  const [homeResetKey, setHomeResetKey] = useState(0);

  // Toast Notifications
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  if (fatalError) {
    throw fatalError;
  }

  const showToast = useCallback(
    (message: string, type: 'success' | 'warning' | 'error' = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (isSigningInFlowRef.current) {
        setAuthReady(true);
        return;
      }
      if (user) {
        try {
          const resolvedEmail = getUserEmail(user);
          const status = await checkUserRoleStatus(
            resolvedEmail,
            user.emailVerified
          );
          if (!status.isRegistered) {
            await signOut(auth);
            setFirebaseUser(null);
            setIsRegisteredUser(false);
            setIsCloudAdmin(false);
            setIsSuperAdmin(false);
            setAdminsList([]);
            setUsersList([]);
            setRole('login');
            setAuthReady(true);
            return;
          }
          const targetRole: RoleMode = status.isSuperAdmin
            ? 'superadmin'
            : status.isAdmin
              ? 'admin'
              : 'user';
          setAuthError(null);
          setFirebaseUser(user);
          setIsRegisteredUser(true);
          setIsCloudAdmin(status.isAdmin);
          setIsSuperAdmin(status.isSuperAdmin);
          setRole((prev) => {
            if (!isDesignView || prev === 'login') {
              return targetRole;
            }
            if (!status.isSuperAdmin && prev === 'superadmin') {
              return status.isAdmin ? 'admin' : 'user';
            }
            if (!status.isAdmin && prev === 'admin') {
              return 'user';
            }
            return prev;
          });
        } catch (err) {
          setFirebaseUser(null);
          setIsRegisteredUser(false);
          setIsCloudAdmin(false);
          setIsSuperAdmin(false);
          setRole('login');
          const msg = err instanceof Error ? err.message : 'Unable to verify account access.';
          setAuthError(msg);
        }
      } else {
        setFirebaseUser(null);
        setIsRegisteredUser(false);
        setIsCloudAdmin(false);
        setIsSuperAdmin(false);
        setAdminsList([]);
        setUsersList([]);
        setRole((prev) => (isDesignView && prev !== 'login' ? prev : 'login'));
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const signedInEmail = useMemo(
    () => (getUserEmail(firebaseUser) || '').trim().toLowerCase(),
    [firebaseUser]
  );
  const effectiveIsSuperAdmin =
    isSuperAdmin || (Boolean(firebaseUser?.emailVerified) && signedInEmail === SUPER_ADMIN_EMAIL);
  const effectiveIsCloudAdmin = isCloudAdmin || effectiveIsSuperAdmin;
  const effectiveIsRegisteredUser = isRegisteredUser || effectiveIsSuperAdmin;

  const effectiveRole: RoleMode = isDesignView
    ? role
    : authReady && Boolean(firebaseUser) && effectiveIsRegisteredUser
      ? effectiveIsSuperAdmin
        ? 'superadmin'
        : effectiveIsCloudAdmin
          ? 'admin'
          : 'user'
      : 'login';

  // Load authorized admins list when signed in as Super Admin
  useEffect(() => {
    if (!authReady || !firebaseUser || !effectiveIsSuperAdmin) {
      setAdminsList([]);
      return;
    }
    let cancelled = false;
    const loadAdmins = async () => {
      setIsLoadingAdmins(true);
      try {
        const list = await fetchAdminsList();
        if (!cancelled) setAdminsList(list);
      } catch (err) {
        if (!cancelled && err instanceof Error) setFatalError(err);
      } finally {
        if (!cancelled) setIsLoadingAdmins(false);
      }
    };
    void loadAdmins();
    return () => {
      cancelled = true;
    };
  }, [authReady, firebaseUser, effectiveIsSuperAdmin]);

  // Keep active adminTab valid for the current role
  useEffect(() => {
    if (
      effectiveRole === 'superadmin' &&
      adminTab !== 'repository' &&
      adminTab !== 'logo' &&
      adminTab !== 'admins'
    ) {
      setAdminTab('repository');
    }
    if (
      effectiveRole === 'admin' &&
      adminTab !== 'addFile' &&
      adminTab !== 'users'
    ) {
      setAdminTab('addFile');
    }
  }, [effectiveRole, adminTab]);

  // Load authorized users list when signed in as verified Admin
  useEffect(() => {
    if (!authReady || !firebaseUser || !effectiveIsCloudAdmin) {
      setUsersList([]);
      return;
    }
    let cancelled = false;
    const loadUsers = async () => {
      setIsLoadingUsers(true);
      try {
        const list = await fetchUsersList();
        if (!cancelled) setUsersList(list);
      } catch (err) {
        if (!cancelled && err instanceof Error) setFatalError(err);
      } finally {
        if (!cancelled) setIsLoadingUsers(false);
      }
    };
    void loadUsers();
    return () => {
      cancelled = true;
    };
  }, [authReady, firebaseUser, effectiveIsCloudAdmin]);

  // Load archive data from Firestore once auth is ready & user is registered
  useEffect(() => {
    if (!authReady || !firebaseUser || !effectiveIsRegisteredUser) return;
    let cancelled = false;

    const loadFromCloud = async () => {
      try {
        const cloud = await fetchCloudArchiveState(effectiveIsCloudAdmin);
        if (cancelled) return;
        if (cloud.categories.length > 0) {
          setMasterCategories(cloud.categories);
        }
        if (cloud.records.length > 0) {
          setRecords(cloud.records);
          setIsCustomDataset(true);
          setDatasetSourceLabel(
            `Cloud Firestore (${cloud.records.length} Synced Records)`
          );
        }
        if (cloud.settings) {
          if (cloud.settings.repositoryDriveUrl) {
            setRepositoryDriveUrl(cloud.settings.repositoryDriveUrl);
          }
          if (cloud.settings.brandLogoDataUrl) {
            setBrandLogoDataUrl(cloud.settings.brandLogoDataUrl);
            setBrandLogoFileName(cloud.settings.brandLogoFileName);
          }
        }
      } catch (err) {
        if (!cancelled && err instanceof Error) {
          setFatalError(err);
        }
      }
    };

    void loadFromCloud();
    return () => {
      cancelled = true;
    };
  }, [authReady, firebaseUser, effectiveIsRegisteredUser, effectiveIsCloudAdmin]);

  // Sync Favicon whenever custom brand logo changes
  useEffect(() => {
    let faviconEl = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
    if (brandLogoDataUrl) {
      if (!faviconEl) {
        faviconEl = document.createElement('link');
        faviconEl.rel = 'icon';
        document.head.appendChild(faviconEl);
      }
      faviconEl.href = brandLogoDataUrl;
    } else if (faviconEl) {
      faviconEl.remove();
    }
  }, [brandLogoDataUrl]);

  // Persist local cache
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(records));
    } catch {
      // Ignore storage quota errors
    }
  }, [records]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(masterCategories));
    } catch {
      // Ignore storage quota errors
    }
  }, [masterCategories]);

  const addedRecordIds = useMemo(() => records.map((r) => r.id), [records]);

  const activeDrawerRecord = useMemo(
    () =>
      activeDrawerRecordId !== null
        ? records.find((r) => Number(r.id) === Number(activeDrawerRecordId)) || null
        : null,
    [records, activeDrawerRecordId]
  );

  const modalRecord = useMemo(
    () =>
      modalRecordId !== null
        ? records.find((r) => Number(r.id) === Number(modalRecordId)) || null
        : null,
    [records, modalRecordId]
  );

  const nextId = useMemo(
    () => (records.length ? Math.max(...records.map((r) => Number(r.id))) + 1 : 1),
    [records]
  );

  const handleSignInGoogle = async () => {
    setIsSigningIn(true);
    setAuthError(null);
    isSigningInFlowRef.current = true;
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!cred.user.emailVerified) {
        await signOut(auth);
        setFirebaseUser(null);
        setIsRegisteredUser(false);
        setIsCloudAdmin(false);
        setIsSuperAdmin(false);
        setRole('login');
        const msg = 'Your Google account email is not verified.';
        setAuthError(msg);
        showToast(msg, 'error');
        return;
      }
      const resolvedEmail = getUserEmail(cred.user);
      const status = await checkUserRoleStatus(
        resolvedEmail,
        cred.user.emailVerified
      );
      if (!status.isRegistered) {
        await signOut(auth);
        setFirebaseUser(null);
        setIsRegisteredUser(false);
        setIsCloudAdmin(false);
        setIsSuperAdmin(false);
        setRole('login');
        const msg = `Access denied: ${resolvedEmail || 'this account'} is not registered. Ask an Admin or Super Admin to add your Gmail.`;
        setAuthError(msg);
        showToast(msg, 'error');
        return;
      }
      setAuthError(null);
      setFirebaseUser(cred.user);
      setIsRegisteredUser(true);
      setIsCloudAdmin(status.isAdmin);
      setIsSuperAdmin(status.isSuperAdmin);
      const targetRole: RoleMode = status.isSuperAdmin
        ? 'superadmin'
        : status.isAdmin
          ? 'admin'
          : 'user';
      setRole(targetRole);
      showToast(`Signed in as ${resolvedEmail || cred.user.displayName || 'User'}`);
    } catch (err) {
      console.error('Google Sign-In error:', err);
      const { message, severity } = formatGoogleSignInError(err);
      setAuthError(message);
      showToast(message, severity);
    } finally {
      isSigningInFlowRef.current = false;
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    if (firebaseUser) {
      try {
        await signOut(auth);
      } catch {
        // Ignore signOut error
      }
    }
    setAuthError(null);
    setFirebaseUser(null);
    setIsRegisteredUser(false);
    setIsCloudAdmin(false);
    setIsSuperAdmin(false);
    setRole('login');
    showToast('Signed out — returned to Login view');
  };

  const handleClearFilters = () => {
    setSearchQuery('');
  };

  const handleNavigateHome = () => {
    setActiveDrawerRecordId(null);
    setModalOpen(false);
    setModalRecordId(null);
    setExternalAdminEditId(null);
    setSearchQuery('');
    setHomeResetKey((k) => k + 1);
    if (effectiveRole === 'superadmin') {
      setAdminTab('repository');
    } else if (effectiveRole === 'admin') {
      setAdminTab('addFile');
    }
  };

  const handleSaveRecord = async (payload: ArchiveRecord, isEdit: boolean) => {
    if (isEdit) {
      setRecords((prev) =>
        prev.map((r) => (Number(r.id) === Number(payload.id) ? { ...r, ...payload } : r))
      );
      showToast(`Updated metadata for file #${payload.id}`);
    } else {
      setRecords((prev) => [payload, ...prev]);
      showToast(`Added file #${payload.id} to repository`);
    }

    if (firebaseUser && effectiveIsCloudAdmin) {
      try {
        await saveArchiveRecordToCloud(payload, firebaseUser.uid);
      } catch (err) {
        if (err instanceof Error) setFatalError(err);
      }
    }
  };

  const handleDeleteRecord = async (id: number) => {
    setRecords((prev) => prev.filter((r) => Number(r.id) !== Number(id)));
    showToast(`Removed record #${id} from repository`, 'warning');

    if (firebaseUser && effectiveIsCloudAdmin) {
      try {
        await deleteArchiveRecordFromCloud(id);
      } catch (err) {
        if (err instanceof Error) setFatalError(err);
      }
    }
  };

  const handleSaveDriveFileId = async (recordId: number, driveFileId: string) => {
    const existing = records.find((r) => Number(r.id) === Number(recordId));
    if (!existing) return;
    const updated = { ...existing, drive_file_id: driveFileId };
    setRecords((prev) =>
      prev.map((r) => (Number(r.id) === Number(recordId) ? updated : r))
    );
    showToast(
      driveFileId
        ? 'Linked Google Drive File ID for live preview'
        : 'Cleared Drive File ID'
    );

    if (firebaseUser && effectiveIsCloudAdmin) {
      try {
        await saveArchiveRecordToCloud(updated, firebaseUser.uid);
      } catch (err) {
        if (err instanceof Error) setFatalError(err);
      }
    }
  };

  const handleEditFromDrawer = (recordId: number) => {
    setActiveDrawerRecordId(null);
    if (effectiveRole === 'admin') {
      setExternalAdminEditId(recordId);
    } else {
      setModalRecordId(recordId);
      setModalOpen(true);
    }
  };

  const handleSaveDriveUrl = async (url: string) => {
    setRepositoryDriveUrl(url);
    try {
      localStorage.setItem(STORAGE_KEYS.DRIVE_URL, url);
    } catch {
      // Ignore storage error
    }
    showToast('Updated Google Drive repository URL for archive indexing & uploads');

    if (firebaseUser && effectiveIsCloudAdmin) {
      try {
        await saveAppSettingsToCloud(
          {
            repositoryDriveUrl: url,
            brandLogoDataUrl,
            brandLogoFileName,
          },
          firebaseUser.uid
        );
      } catch (err) {
        if (err instanceof Error) setFatalError(err);
      }
    }
  };

  const handleImportExcelDataset = async (
    nextRecords: ArchiveRecord[],
    nextCategories: MasterCategory[] | null,
    fileName: string
  ) => {
    const categoriesToUse =
      nextCategories && nextCategories.length > 0 ? nextCategories : masterCategories;
    if (nextCategories && nextCategories.length > 0) {
      setMasterCategories(nextCategories);
    }
    setRecords(nextRecords);
    setIsCustomDataset(true);
    setDatasetSourceLabel(
      `Loaded "${fileName}" (${nextRecords.length} Sanitized Records)`
    );
    showToast(
      `Successfully imported & sanitized ${nextRecords.length} records from ${fileName}`
    );

    if (firebaseUser && effectiveIsCloudAdmin) {
      setIsSyncingCloud(true);
      try {
        await syncBulkArchiveToCloud(
          nextRecords,
          categoriesToUse,
          {
            repositoryDriveUrl,
            brandLogoDataUrl,
            brandLogoFileName,
          },
          firebaseUser.uid
        );
        showToast(`Synced ${nextRecords.length} records to Firestore`);
      } catch (err) {
        if (err instanceof Error) setFatalError(err);
      } finally {
        setIsSyncingCloud(false);
      }
    }
  };

  const handleSyncToCloud = async () => {
    if (!firebaseUser || !effectiveIsCloudAdmin) {
      showToast('Sign in as director@spmniwas.in to sync to Firestore', 'warning');
      return;
    }
    setIsSyncingCloud(true);
    try {
      await syncBulkArchiveToCloud(
        records,
        masterCategories,
        {
          repositoryDriveUrl,
          brandLogoDataUrl,
          brandLogoFileName,
        },
        firebaseUser.uid
      );
      setIsCustomDataset(true);
      setDatasetSourceLabel(`Cloud Firestore (${records.length} Synced Records)`);
      showToast(`Synced ${records.length} records and categories to Firestore`);
    } catch (err) {
      if (err instanceof Error) setFatalError(err);
    } finally {
      setIsSyncingCloud(false);
    }
  };

  const handleExportExcel = (itemsToExport: ArchiveRecord[]) => {
    try {
      const dataToExport = itemsToExport.map((r) => ({
        id: r.id,
        list_id: r.list_id,
        category_name: getCategoryById(masterCategories, r.list_id).name,
        comp_no: cleanString(r.comp_no),
        efile_no: cleanString(r.efile_no),
        hard_file_no: cleanString(r.hard_file_no),
        subject: cleanString(r.subject),
        volume_label: cleanString(r.volume_label),
        financial_year: cleanString(r.financial_year),
        date_opened: cleanString(r.date_opened),
        date_closed: cleanString(r.date_closed),
        department: cleanString(r.department),
        pdf_stored_name: cleanString(r.pdf_stored_name),
        drive_file_id: cleanString(r.drive_file_id || ''),
      }));

      const ws = XLSX.utils.json_to_sheet(dataToExport);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Cleaned_DMS_Register');
      XLSX.writeFile(
        wb,
        `SPM-NIWAS_DMS_Register_${new Date().toISOString().slice(0, 10)}.xlsx`
      );
      showToast(`Exported ${dataToExport.length} cleaned records to Excel`);
    } catch {
      showToast('Could not generate Excel export.', 'error');
    }
  };

  const handleUploadLogo = async (dataUrl: string, fileName: string) => {
    setBrandLogoDataUrl(dataUrl);
    setBrandLogoFileName(fileName);
    try {
      localStorage.setItem(STORAGE_KEYS.BRAND_LOGO, dataUrl);
      localStorage.setItem(STORAGE_KEYS.BRAND_LOGO_NAME, fileName);
    } catch {
      // Ignore storage quota restrictions
    }
    showToast('Updated institutional logo across title bar, favicon, and cover sheets');

    if (firebaseUser && effectiveIsCloudAdmin) {
      try {
        await saveAppSettingsToCloud(
          {
            repositoryDriveUrl,
            brandLogoDataUrl: dataUrl,
            brandLogoFileName: fileName,
          },
          firebaseUser.uid
        );
      } catch (err) {
        if (err instanceof Error) setFatalError(err);
      }
    }
  };

  const handleResetLogo = async () => {
    setBrandLogoDataUrl('');
    setBrandLogoFileName('');
    try {
      localStorage.removeItem(STORAGE_KEYS.BRAND_LOGO);
      localStorage.removeItem(STORAGE_KEYS.BRAND_LOGO_NAME);
    } catch {
      // Ignore storage error
    }
    showToast('Restored default institutional emblem');

    if (firebaseUser && effectiveIsCloudAdmin) {
      try {
        await saveAppSettingsToCloud(
          {
            repositoryDriveUrl,
            brandLogoDataUrl: '',
            brandLogoFileName: '',
          },
          firebaseUser.uid
        );
      } catch (err) {
        if (err instanceof Error) setFatalError(err);
      }
    }
  };

  const handleAddAdmin = async (email: string, name: string) => {
    if (!firebaseUser || !effectiveIsSuperAdmin) return;
    try {
      const created = await addAdminToCloud(email, name, firebaseUser.uid);
      setAdminsList((prev) =>
        [...prev.filter((a) => a.id !== created.id), created].sort((a, b) =>
          a.email.localeCompare(b.email)
        )
      );
      showToast(`Granted Admin access to ${created.email}`);
    } catch (err) {
      if (err instanceof Error) setFatalError(err);
    }
  };

  const handleRemoveAdmin = async (adminDocId: string, email: string) => {
    if (!firebaseUser || !effectiveIsSuperAdmin) return;
    try {
      await removeAdminFromCloud(adminDocId);
      setAdminsList((prev) => prev.filter((a) => a.id !== adminDocId));
      showToast(`Revoked Admin access for ${email}`, 'warning');
    } catch (err) {
      if (err instanceof Error) setFatalError(err);
    }
  };

  const handleAddUser = async (email: string, name: string) => {
    if (!firebaseUser || !effectiveIsCloudAdmin) return;
    try {
      const created = await addUserToCloud(email, name, firebaseUser.uid);
      setUsersList((prev) =>
        [...prev.filter((u) => u.id !== created.id), created].sort((a, b) =>
          a.email.localeCompare(b.email)
        )
      );
      showToast(`Added user ${created.email}`);
    } catch (err) {
      if (err instanceof Error) setFatalError(err);
    }
  };

  const handleRemoveUser = async (userDocId: string, email: string) => {
    if (!firebaseUser || !effectiveIsCloudAdmin) return;
    try {
      await removeUserFromCloud(userDocId);
      setUsersList((prev) => prev.filter((u) => u.id !== userDocId));
      showToast(`Removed user ${email}`, 'warning');
    } catch (err) {
      if (err instanceof Error) setFatalError(err);
    }
  };

  const isAuthenticatedAppView =
    effectiveRole !== 'login' &&
    (isDesignView ||
      (authReady && Boolean(firebaseUser) && effectiveIsRegisteredUser));

  return (
    <div className="min-h-screen flex flex-col antialiased selection:bg-blue-100 selection:text-navy-900">
      {!isAuthenticatedAppView ? (
        <LoginView
          brandLogoDataUrl={brandLogoDataUrl}
          isSigningIn={!authReady || isSigningIn}
          errorMessage={authError}
          onSignInGoogle={() => void handleSignInGoogle()}
        />
      ) : (
        <>
          <Header
            role={effectiveRole}
            brandLogoDataUrl={brandLogoDataUrl}
            firebaseUser={firebaseUser}
            isCloudAdmin={effectiveIsCloudAdmin}
            isSuperAdmin={effectiveIsSuperAdmin}
            onNavigateHome={handleNavigateHome}
            onSignInGoogle={() => void handleSignInGoogle()}
            onSignOut={() => void handleSignOut()}
          />

          <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-20">
            {effectiveRole === 'user' || (!isDesignView && !effectiveIsCloudAdmin) ? (
              <UserView
                records={records}
                masterCategories={masterCategories}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onClearFilters={handleClearFilters}
                onOpenDrawer={(id) => setActiveDrawerRecordId(id)}
              />
            ) : (
              <AdminView
                records={records}
                masterCategories={masterCategories}
                addedRecordIds={addedRecordIds}
                adminTab={adminTab}
                repositoryDriveUrl={repositoryDriveUrl}
                brandLogoDataUrl={brandLogoDataUrl}
                brandLogoFileName={brandLogoFileName}
                datasetSourceLabel={datasetSourceLabel}
                isCustomDataset={isCustomDataset}
                isFirebaseSignedIn={Boolean(firebaseUser)}
                isCloudAdmin={effectiveIsCloudAdmin}
                isSuperAdmin={
                  effectiveRole === 'superadmin' && (isDesignView || effectiveIsSuperAdmin)
                }
                isCloudSuperAdmin={effectiveIsSuperAdmin}
                isSyncingCloud={isSyncingCloud}
                adminsList={adminsList}
                isLoadingAdmins={isLoadingAdmins}
                usersList={usersList}
                isLoadingUsers={isLoadingUsers}
                externalEditRecordId={externalAdminEditId}
                homeResetKey={homeResetKey}
                onClearExternalEdit={() => setExternalAdminEditId(null)}
                onAdminTabChange={setAdminTab}
                onSaveRecord={(payload, isEdit) => void handleSaveRecord(payload, isEdit)}
                onDeleteRecord={(id) => void handleDeleteRecord(id)}
                onSaveDriveUrl={(url) => void handleSaveDriveUrl(url)}
                onImportExcelDataset={(nextRecs, nextCats, fileName) =>
                  void handleImportExcelDataset(nextRecs, nextCats, fileName)
                }
                onSyncToCloud={() => void handleSyncToCloud()}
                onSignInGoogle={() => void handleSignInGoogle()}
                onAddAdmin={handleAddAdmin}
                onRemoveAdmin={handleRemoveAdmin}
                onAddUser={handleAddUser}
                onRemoveUser={handleRemoveUser}
                onUploadLogo={(dataUrl, name) => void handleUploadLogo(dataUrl, name)}
                onResetLogo={() => void handleResetLogo()}
                onToast={showToast}
              />
            )}
          </main>

          <DocumentDrawer
            record={activeDrawerRecord}
            masterCategories={masterCategories}
            repositoryDriveUrl={repositoryDriveUrl}
            brandLogoDataUrl={brandLogoDataUrl}
            onClose={() => setActiveDrawerRecordId(null)}
            onEditMetadata={handleEditFromDrawer}
            onSaveDriveFileId={(id, driveId) => void handleSaveDriveFileId(id, driveId)}
            onToast={showToast}
          />

          <RecordModal
            isOpen={modalOpen}
            record={modalRecord}
            nextId={nextId}
            masterCategories={masterCategories}
            onClose={() => {
              setModalOpen(false);
              setModalRecordId(null);
            }}
            onSave={(payload, isEdit) => {
              void handleSaveRecord(payload, isEdit);
              setModalOpen(false);
              setModalRecordId(null);
            }}
          />
        </>
      )}

      {isDesignView && (
        <FloatingRoleSwitcher role={role} onSwitchRole={setRole} />
      )}

      {/* Toast Notification Stack */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((toast) => {
          const colors =
            toast.type === 'error'
              ? 'bg-rose-900 text-white border-rose-700'
              : toast.type === 'warning'
                ? 'bg-amber-900 text-white border-amber-700'
                : 'bg-navy-900 text-white border-navy-700';

          return (
            <div
              key={toast.id}
              className={`pointer-events-auto px-4 py-2.5 rounded-xl border shadow-lg text-xs font-medium flex items-center gap-2 transition-all ${colors}`}
            >
              {toast.type === 'error' ? (
                <AlertCircle className="w-4 h-4 text-rose-300 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              )}
              <span>{toast.message}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
