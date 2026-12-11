import firebaseConfig from '../../firebase-applet-config.json';
import { cleanString } from '../data/initialData';

const folderFileIndexCache = new Map<string, Map<string, string>>();
const failedFolderLookups = new Set<string>();

export function extractDriveFileId(input: unknown): string {
  const raw = cleanString(input);
  if (!raw) return '';

  // Handle full Google Drive / Docs URLs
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

export async function resolveDriveFileIdByName(
  folderUrl: string,
  fileName: string
): Promise<string> {
  const folderId = extractDriveFolderId(folderUrl);
  const targetName = cleanString(fileName).toLowerCase();
  if (!folderId || !targetName || isDirectPdfUrl(targetName)) return '';

  const cachedMap = folderFileIndexCache.get(folderId);
  if (cachedMap) {
    const exact = cachedMap.get(targetName);
    if (exact) return exact;
    const withoutExt = targetName.replace(/\.pdf$/i, '');
    return cachedMap.get(withoutExt) || '';
  }

  if (failedFolderLookups.has(folderId)) {
    return '';
  }

  const apiKey = cleanString(firebaseConfig.apiKey);
  if (!apiKey) return '';

  try {
    const q = `'${folderId}' in parents and trashed = false`;
    const endpoint =
      `https://www.googleapis.com/drive/v3/files` +
      `?q=${encodeURIComponent(q)}` +
      `&fields=files(id,name,mimeType)` +
      `&pageSize=1000` +
      `&supportsAllDrives=true` +
      `&includeItemsFromAllDrives=true` +
      `&key=${encodeURIComponent(apiKey)}`;

    const res = await fetch(endpoint);
    if (!res.ok) {
      failedFolderLookups.add(folderId);
      return '';
    }

    const data = (await res.json()) as {
      files?: Array<{ id?: string; name?: string; mimeType?: string }>;
    };
    const fileMap = new Map<string, string>();
    for (const file of data.files || []) {
      const id = cleanString(file.id);
      const name = cleanString(file.name).toLowerCase();
      if (!id || !name) continue;
      fileMap.set(name, id);
      const stem = name.replace(/\.pdf$/i, '');
      if (stem && !fileMap.has(stem)) {
        fileMap.set(stem, id);
      }
    }
    folderFileIndexCache.set(folderId, fileMap);

    const exact = fileMap.get(targetName);
    if (exact) return exact;
    return fileMap.get(targetName.replace(/\.pdf$/i, '')) || '';
  } catch {
    failedFolderLookups.add(folderId);
    return '';
  }
}
