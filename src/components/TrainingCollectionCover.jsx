import { useEffect, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { getTrainingFile } from '../utils/trainingFileStore';

export default function TrainingCollectionCover({ fileStorageId, title }) {
  const [imageUrl, setImageUrl] = useState('');
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (!fileStorageId) {
      setImageUrl('');
      setLoadError(false);
      return undefined;
    }

    let active = true;
    let objectUrl = '';
    getTrainingFile(fileStorageId)
      .then((record) => {
        if (!active) return;
        if (!record?.data) {
          setLoadError(true);
          return;
        }
        objectUrl = URL.createObjectURL(
          new Blob([record.data], { type: record.type || 'image/*' })
        );
        setImageUrl(objectUrl);
        setLoadError(false);
      })
      .catch((error) => {
        if (!active) return;
        console.error('Could not load e-learning card image:', error);
        setLoadError(true);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [fileStorageId]);

  return imageUrl && !loadError ? (
    <img src={imageUrl} alt={title} className="h-full w-full object-cover" />
  ) : (
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <ImageIcon className="h-10 w-10 text-blue-300" />
    </div>
  );
}
