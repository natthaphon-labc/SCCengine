const DB_NAME = 'scc_training_files_db';
const DB_VERSION = 1;
const STORE_NAME = 'files';

function openFilesDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB.'));
  });
}

export async function saveTrainingFile(file) {
  const arrayBuffer = await file.arrayBuffer();
  const id = `file-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const record = {
    id,
    name: file.name,
    type: file.type || '',
    size: file.size || arrayBuffer.byteLength,
    data: arrayBuffer,
    savedAt: Date.now(),
  };

  const db = await openFilesDb();
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Failed to save file.'));
    });
  } finally {
    db.close();
  }

  return {
    id: record.id,
    name: record.name,
    type: record.type,
    size: record.size,
  };
}

export async function getTrainingFile(fileId) {
  if (!fileId) return null;
  const db = await openFilesDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(fileId);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error || new Error('Failed to read file.'));
    });
  } finally {
    db.close();
  }
}

export async function deleteTrainingFile(fileId) {
  if (!fileId) return;
  const db = await openFilesDb();
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(fileId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Failed to delete file.'));
    });
  } finally {
    db.close();
  }
}

export function formatFileSize(bytes) {
  if (!bytes || Number.isNaN(bytes)) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function normalizeChapterAttachments(chapter) {
  if (!chapter) return [];
  if (chapter.attachmentsVersion === 1 && Array.isArray(chapter.attachments) && chapter.attachments.length === 0) return [];
  if (Array.isArray(chapter.attachments) && chapter.attachments.length > 0) {
    return chapter.attachments
      .map((attachment, index) => ({
        ...attachment,
        id: attachment.id || `legacy-att-${index + 1}`,
        name: attachment.name || attachment.displayTitle || 'Document',
        displayTitle: attachment.displayTitle || attachment.name || 'Document',
        sortOrder: Number.isFinite(Number(attachment.sortOrder))
          ? Number(attachment.sortOrder)
          : index,
      }))
      .sort((first, second) => first.sortOrder - second.sortOrder);
  }
  if (chapter.fileStorageId || chapter.fileUrl || chapter.fileName) {
    return [
      {
        id: 'legacy-att-1',
        name: chapter.fileName || chapter.fileUrl || 'Document',
        displayTitle: chapter.displayTitle || chapter.fileName || chapter.fileUrl || 'Document',
        sortOrder: 0,
        url: chapter.fileUrl || '',
        fileStorageId: chapter.fileStorageId || '',
        mimeType: chapter.fileMimeType || '',
        size: chapter.fileSize || 0,
        sourceType: chapter.fileStorageId ? 'upload' : chapter.fileUrl ? 'link' : 'placeholder',
      },
    ];
  }
  return [];
}

export function parseTrainingExternalUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    return {
      isValid: false,
      isGoogle: false,
      kind: 'link',
      embedUrl: '',
      openUrl: '',
      defaultTitle: '',
    };
  }

  let normalized = trimmed;
  if (!/^https?:\/\//i.test(normalized) && !normalized.startsWith('blob:') && !normalized.startsWith('data:')) {
    normalized = `https://${normalized}`;
  }

  try {
    const url = new URL(normalized);
    const host = url.hostname.toLowerCase();
    const path = url.pathname;

    // Google Docs
    if (host.includes('docs.google.com') && path.includes('/document/')) {
      const pubMatch = path.match(/\/document\/d\/e\/([^/]+)/);
      if (pubMatch) {
        return {
          isValid: true,
          isGoogle: true,
          kind: 'google-doc',
          embedUrl: `https://docs.google.com/document/d/e/${pubMatch[1]}/pub?embedded=true`,
          openUrl: normalized,
          defaultTitle: 'Google Docs',
        };
      }
      const idMatch = path.match(/\/document\/d\/([^/]+)/);
      if (idMatch) {
        return {
          isValid: true,
          isGoogle: true,
          kind: 'google-doc',
          embedUrl: `https://docs.google.com/document/d/${idMatch[1]}/preview`,
          openUrl: normalized,
          defaultTitle: 'Google Docs',
        };
      }
    }

    // Google Sheets
    if (host.includes('docs.google.com') && path.includes('/spreadsheets/')) {
      const pubMatch = path.match(/\/spreadsheets\/d\/e\/([^/]+)/);
      if (pubMatch) {
        return {
          isValid: true,
          isGoogle: true,
          kind: 'google-sheet',
          embedUrl: `https://docs.google.com/spreadsheets/d/e/${pubMatch[1]}/pubhtml?widget=true&headers=false`,
          openUrl: normalized,
          defaultTitle: 'Google Sheets',
        };
      }
      const idMatch = path.match(/\/spreadsheets\/d\/([^/]+)/);
      if (idMatch) {
        return {
          isValid: true,
          isGoogle: true,
          kind: 'google-sheet',
          embedUrl: `https://docs.google.com/spreadsheets/d/${idMatch[1]}/preview`,
          openUrl: normalized,
          defaultTitle: 'Google Sheets',
        };
      }
    }

    // Google Slides
    if (host.includes('docs.google.com') && path.includes('/presentation/')) {
      const pubMatch = path.match(/\/presentation\/d\/e\/([^/]+)/);
      if (pubMatch) {
        return {
          isValid: true,
          isGoogle: true,
          kind: 'google-slide',
          embedUrl: `https://docs.google.com/presentation/d/e/${pubMatch[1]}/pubembed?start=false&loop=false&delayms=3000`,
          openUrl: normalized,
          defaultTitle: 'Google Slides',
        };
      }
      const idMatch = path.match(/\/presentation\/d\/([^/]+)/);
      if (idMatch) {
        return {
          isValid: true,
          isGoogle: true,
          kind: 'google-slide',
          embedUrl: `https://docs.google.com/presentation/d/${idMatch[1]}/embed?start=false&loop=false&delayms=3000`,
          openUrl: normalized,
          defaultTitle: 'Google Slides',
        };
      }
    }

    // Google Forms
    if (host.includes('docs.google.com') && path.includes('/forms/')) {
      const pubMatch = path.match(/\/forms\/d\/e\/([^/]+)/);
      if (pubMatch) {
        return {
          isValid: true,
          isGoogle: true,
          kind: 'google-form',
          embedUrl: `https://docs.google.com/forms/d/e/${pubMatch[1]}/viewform?embedded=true`,
          openUrl: normalized,
          defaultTitle: 'Google Forms',
        };
      }
      const idMatch = path.match(/\/forms\/d\/([^/]+)/);
      if (idMatch) {
        return {
          isValid: true,
          isGoogle: true,
          kind: 'google-form',
          embedUrl: `https://docs.google.com/forms/d/${idMatch[1]}/viewform?embedded=true`,
          openUrl: normalized,
          defaultTitle: 'Google Forms',
        };
      }
    }

    // Google Drive
    if (host.includes('drive.google.com')) {
      const fileMatch = path.match(/\/file\/d\/([^/]+)/);
      const queryId = url.searchParams.get('id');
      const fileId = fileMatch?.[1] || queryId;
      if (fileId) {
        return {
          isValid: true,
          isGoogle: true,
          kind: 'google-drive',
          embedUrl: `https://drive.google.com/file/d/${fileId}/preview`,
          openUrl: normalized,
          defaultTitle: 'Google Drive File',
        };
      }
    }

    // YouTube
    if (host.includes('youtube.com') || host === 'youtu.be') {
      const ytId =
        host === 'youtu.be'
          ? path.replace(/^\//, '').split('/')[0]
          : url.searchParams.get('v') || path.match(/\/embed\/([^/]+)/)?.[1];
      if (ytId) {
        return {
          isValid: true,
          isGoogle: false,
          kind: 'video',
          embedUrl: `https://www.youtube.com/embed/${ytId}`,
          openUrl: normalized,
          defaultTitle: 'YouTube Video',
        };
      }
    }

    const lowerPath = path.toLowerCase();
    if (lowerPath.endsWith('.pdf')) {
      return {
        isValid: true,
        isGoogle: false,
        kind: 'pdf',
        embedUrl: normalized,
        openUrl: normalized,
        defaultTitle: decodeURIComponent(path.split('/').pop() || 'Document.pdf'),
      };
    }
    if (/\.(png|jpe?g|gif|webp|svg)$/i.test(lowerPath)) {
      return {
        isValid: true,
        isGoogle: false,
        kind: 'image',
        embedUrl: normalized,
        openUrl: normalized,
        defaultTitle: decodeURIComponent(path.split('/').pop() || 'Image'),
      };
    }

    return {
      isValid: true,
      isGoogle: host.includes('google.com'),
      kind: 'link',
      embedUrl: normalized,
      openUrl: normalized,
      defaultTitle: url.hostname,
    };
  } catch {
    return {
      isValid: false,
      isGoogle: false,
      kind: 'link',
      embedUrl: trimmed,
      openUrl: trimmed,
      defaultTitle: trimmed,
    };
  }
}

export function detectDocumentKind({ fileName = '', mimeType = '', url = '' }) {
  const name = String(fileName || '').toLowerCase();
  const mime = String(mimeType || '').toLowerCase();

  if (url) {
    const parsed = parseTrainingExternalUrl(url);
    if (parsed.isGoogle || parsed.kind === 'video') {
      return parsed.kind;
    }
    if (/\.(mp4|m4v|mov|webm|ogv|ogg)(?:$|[?#])/i.test(url)) {
      return 'video';
    }
  }

  if (mime.startsWith('video/') || /\.(mp4|m4v|mov|webm|ogv|ogg)$/i.test(name)) {
    return 'video';
  }
  if (mime.includes('pdf') || name.endsWith('.pdf')) return 'pdf';
  if (
    mime.includes('wordprocessingml') ||
    name.endsWith('.docx')
  ) {
    return 'word';
  }
  if (mime === 'application/msword' || name.endsWith('.doc')) {
    return 'word-legacy';
  }
  if (
    mime.includes('spreadsheetml') ||
    mime.includes('ms-excel') ||
    name.endsWith('.xlsx') ||
    name.endsWith('.xls') ||
    name.endsWith('.csv')
  ) {
    return 'excel';
  }
  if (
    mime.includes('presentationml') ||
    name.endsWith('.pptx')
  ) {
    return 'powerpoint';
  }
  if (mime === 'application/vnd.ms-powerpoint' || name.endsWith('.ppt')) {
    return 'powerpoint-legacy';
  }
  if (
    mime.startsWith('image/') ||
    /\.(png|jpe?g|gif|webp|svg|bmp)$/i.test(name)
  ) {
    return 'image';
  }
  if (
    mime.startsWith('text/') ||
    /\.(txt|md|json|log)$/i.test(name)
  ) {
    return 'text';
  }
  if (url) return 'link';
  return 'unknown';
}
