export async function compressPngLosslessly(file) {
  const targetBytes = 1024 * 1024;
  if (file.type !== 'image/png' || file.size <= targetBytes) return file;

  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not create an image compression context.');
    context.drawImage(bitmap, 0, 0);

    const compressedBlob = await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not encode the PNG image.'));
      }, 'image/png');
    });

    return compressedBlob.size < file.size
      ? new File([compressedBlob], file.name, { type: 'image/png', lastModified: file.lastModified })
      : file;
  } finally {
    bitmap.close();
  }
}
