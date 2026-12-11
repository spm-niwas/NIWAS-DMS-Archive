import firebaseConfig from '../../firebase-applet-config.json';
import { cleanString } from '../data/initialData';

const folderFileIndexCache = new Map<string, Map<string, string>>();
const failedFolderLookups = new Set<string>();

export function clearDriveResolverCache(): void {
  folderFileIndexCache.clear();
  failedFolderLookups.clear();
}

export function extractDriveFileId(input: unknown): string {
  const raw = cleanString(input);
  if (!raw) return '';

  const filePathMatch = raw.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/);
  if (filePathMatch?.[1]) return filePathMatch[1];

  const docPathMatch = raw.match(/\/d\/([a-zA-Z0-9_-]{10,})/);
  if (docPathMatch?.[1]) return docPathMatch[1];

  try {
    if (raw.startsWith('http://') || raw.startsWith('https://')) {
      const url = new URL(raw);
      const idParam = url.searchParams.get('id');
      if (idParam && /^[a-zA-Z0-9_-]{10,}$/.test(idParam)) {
        return idParam;
      }
      return '';
    }
  } catch {
    // Fall through to raw ID check
  }

  return /^[a-zA-Z0-9_-]+$/.test(raw) ? raw : '';
}

export function extractDriveFolderId(folderUrl: unknown): string {
  const raw = cleanString(folderUrl);
  if (!raw) return '';

  const folderMatch = raw.match(/\/folders\/([a-zA-Z0-9_-]{10,})/);
  if (folderMatch?.[1]) return folderMatch[1];

  try {
    if (raw.startsWith('http://') || raw.startsWith('https://')) {
      const url = new URL(raw);
      const idParam = url.searchParams.get('id');
      if (idParam && /^[a-zA-Z0-9_-]{10,}$/.test(idParam)) {
        return idParam;
      }
      return '';
    }
  } catch {
    // Ignore invalid URL
  }

  return /^[a-zA-Z0-9_-]{10,}$/.test(raw) ? raw : '';
}

export function isDirectPdfUrl(input: unknown): boolean {
  const raw = cleanString(input);
  if (!raw) return false;
  return (
    raw.startsWith('https://') ||
    raw.startsWith('http://') ||
    raw.startsWith('blob:') ||
    raw.startsWith('data:application/pdf')
  );
}

interface DriveFileItem {
  id?: string;
  name?: string;
  mimeType?: string;
  parents?: string[];
}

async function queryDriveFiles(
  q: string,
  accessToken?: string | null,
  pageToken?: string,
  onUnauthorized?: () => void
): Promise<{ files: DriveFileItem[]; nextPageToken?: string } | null> {
  const params = new URLSearchParams({
    q,
    fields: 'nextPageToken,files(id,name,mimeType,parents)',
    pageSize: '1000',
    supportsAllDrives: 'true',
    includeItemsFromAllDrives: 'true',
  });
  if (pageToken) {
    params.set('pageToken', pageToken);
  }

  const headers: Record<string, string> = {};
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  } else {
    const apiKey = cleanString(firebaseConfig.apiKey);
    if (!apiKey) return null;
    params.set('key', apiKey);
  }

  try {
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
      { headers }
    );
    if (res.status === 401 && accessToken) {
      onUnauthorized?.();
      return null;
    }
    if (!res.ok) {
      return null;
    }
    const data = (await res.json()) as {
      files?: DriveFileItem[];
      nextPageToken?: string;
    };
    return {
      files: data.files || [],
      nextPageToken: data.nextPageToken,
    };
  } catch {
    return null;
  }
}

export async function indexDriveFolderTree(
  folderUrl: string,
  accessToken?: string | null,
  forceRefresh = false,
  onUnauthorized?: () => void
): Promise<Map<string, string> | null> {
  const rootFolderId = extractDriveFolderId(folderUrl);
  if (!rootFolderId) return null;

  const cacheKey = `${rootFolderId}:${accessToken ? 'oauth' : 'key'}`;
  if (!forceRefresh) {
    const cached = folderFileIndexCache.get(cacheKey);
    if (cached) return cached;
    if (failedFolderLookups.has(cacheKey)) return null;
  } else {
    folderFileIndexCache.delete(cacheKey);
    failedFolderLookups.delete(cacheKey);
  }

  const fileMap = new Map<string, string>();
  const visitedFolders = new Set<string>();
  const folderQueue: string[] = [rootFolderId];
  const MAX_FOLDERS = 60;
  let hadAnySuccess = false;

  while (folderQueue.length > 0 && visitedFolders.size < MAX_FOLDERS) {
    const currentFolderId = folderQueue.shift()!;
    if (visitedFolders.has(currentFolderId)) continue;
    visitedFolders.add(currentFolderId);

    let pageToken: string | undefined;
    do {
      const result = await queryDriveFiles(
        `'${currentFolderId}' in parents and trashed = false`,
        accessToken,
        pageToken,
        onUnauthorized
      );
      if (!result) {
        pageToken = undefined;
        break;
      }
      hadAnySuccess = true;
      for (const item of result.files) {
        const id = cleanString(item.id);
        const name = cleanString(item.name);
        if (!id || !name) continue;
        if (item.mimeType === 'application/vnd.google-apps.folder') {
          if (!visitedFolders.has(id) && folderQueue.length + visitedFolders.size < MAX_FOLDERS) {
            folderQueue.push(id);
          }
          continue;
        }
        const lower = name.toLowerCase();
        if (!fileMap.has(lower)) {
          fileMap.set(lower, id);
        }
        const stem = lower.replace(/\.pdf$/i, '');
        if (stem && !fileMap.has(stem)) {
          fileMap.set(stem, id);
        }
      }
      pageToken = result.nextPageToken;
    } while (pageToken);
  }

  if (!hadAnySuccess) {
    failedFolderLookups.add(cacheKey);
    return null;
  }

  folderFileIndexCache.set(cacheKey, fileMap);
  return fileMap;
}

export async function resolveDriveFileIdByName(
  folderUrl: string,
  fileName: string,
  accessToken?: string | null,
  onUnauthorized?: () => void
): Promise<string> {
  const rawName = cleanString(fileName);
  const targetLower = rawName.toLowerCase();
  if (!rawName || isDirectPdfUrl(rawName)) return '';

  const folderId = extractDriveFolderId(folderUrl);
  const cacheKey = folderId ? `${folderId}:${accessToken ? 'oauth' : 'key'}` : '';

  if (cacheKey) {
    const cachedMap = folderFileIndexCache.get(cacheKey);
    if (cachedMap) {
      const exact = cachedMap.get(targetLower);
      if (exact) return exact;
      const stemHit = cachedMap.get(targetLower.replace(/\.pdf$/i, ''));
      if (stemHit) return stemHit;
    }
  }

  // Fast direct filename query across accessible Drive (works even in deep subfolders)
  if (accessToken) {
    const escaped = rawName.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    const directRes = await queryDriveFiles(
      `name = '${escaped}' and trashed = false and mimeType != 'application/vnd.google-apps.folder'`,
      accessToken,
      undefined,
      onUnauthorized
    );
    if (directRes && directRes.files.length > 0) {
      const inFolder = folderId
        ? directRes.files.find((f) => f.parents?.includes(folderId))
        : undefined;
      const pickedId = cleanString((inFolder || directRes.files[0]).id);
      if (pickedId) {
        if (cacheKey) {
          const map = folderFileIndexCache.get(cacheKey) || new Map<string, string>();
          map.set(targetLower, pickedId);
          map.set(targetLower.replace(/\.pdf$/i, ''), pickedId);
          folderFileIndexCache.set(cacheKey, map);
        }
        return pickedId;
      }
    }
  }

  if (!folderId) return '';

  // Fall back to indexing the folder tree (supports case-insensitive & stem matching)
  const indexedMap = await indexDriveFolderTree(
    folderUrl,
    accessToken,
    false,
    onUnauthorized
  );
  if (!indexedMap) return '';

  const exact = indexedMap.get(targetLower);
  if (exact) return exact;
  return indexedMap.get(targetLower.replace(/\.pdf$/i, '')) || '';
}

export async function fetchDrivePdfBlobUrl(
  fileId: string,
  accessToken: string,
  onUnauthorized?: () => void
): Promise<string | null> {
  if (!fileId || !accessToken) return null;
  try {
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );
    if (res.status === 401) {
      onUnauthorized?.();
      return null;
    }
    if (!res.ok) {
      return null;
    }
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (contentType && !contentType.includes('pdf') && !contentType.includes('octet-stream')) {
      return null;
    }
    const buffer = await res.arrayBuffer();
    const pdfBlob = new Blob([buffer], { type: 'application/pdf' });
    return URL.createObjectURL(pdfBlob);
  } catch {
    return null;
  }
}
