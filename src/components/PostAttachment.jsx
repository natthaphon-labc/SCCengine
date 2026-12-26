import { useEffect, useState } from 'react';
import { Paperclip } from 'lucide-react';
import { formatFileSize, getTrainingFile } from '../utils/trainingFileStore';

export default function PostAttachment({ attachment }) {
  const [fileUrl, setFileUrl] = useState('');
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    let objectUrl = '';

    getTrainingFile(attachment.fileStorageId)
      .then((record) => {
        if (!active) return;
        if (!record?.data) {
          setLoadError('Attachment file is unavailable in this browser.');
          return;
        }
        objectUrl = URL.createObjectURL(
          new Blob([record.data], { type: attachment.mimeType || record.type || 'application/octet-stream' })
        );
        setFileUrl(objectUrl);
      })
      .catch((error) => {
        if (active) setLoadError(error.message || 'Failed to load attachment.');
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [attachment.fileStorageId, attachment.mimeType]);

  if (loadError) {
    return <p className="text-xs text-rose-600">{loadError}</p>;
  }
  if (!fileUrl) return <p className="text-xs text-gray-400">Loading attachment...</p>;

  if (attachment.mimeType?.startsWith('image/')) {
    return (
      <a href={fileUrl} target="_blank" rel="noreferrer" className="block">
        <img
          src={fileUrl}
          alt={attachment.name}
          className="max-h-96 max-w-full rounded-lg border border-gray-200 object-contain"
        />
      </a>
    );
  }

  return (
    <a
      href={fileUrl}
      download={attachment.name}
      className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-[#1D63ED] hover:bg-blue-50"
    >
      <Paperclip className="h-4 w-4 shrink-0" />
      <span className="break-all">{attachment.name}</span>
      <span className="shrink-0 text-gray-500">{formatFileSize(attachment.size)}</span>
    </a>
  );
}
