const MAX_WIDTH = 1200;
const MAX_HEIGHT = 1200;
const QUALITY = 0.82;
const MAX_SIZE_BYTES = 900 * 1024; // 900 KB

export async function compressImage(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      let { width, height } = img;

      if (width > MAX_WIDTH || height > MAX_HEIGHT) {
        const ratio = Math.min(MAX_WIDTH / width, MAX_HEIGHT / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas not supported'));
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Compression failed'));
            return;
          }
          resolve(blob);
        },
        'image/jpeg',
        QUALITY,
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Image load failed'));
    };

    img.src = objectUrl;
  });
}

export function validateImageFile(file: File): string | null {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowed.includes(file.type)) {
    return 'Only JPEG, PNG, WebP, or GIF images are allowed.';
  }
  if (file.size > 10 * 1024 * 1024) {
    return 'File too large. Maximum size is 10 MB.';
  }
  return null;
}

export function isFileTooLarge(file: File): boolean {
  return file.size > MAX_SIZE_BYTES;
}

export function generateStoragePath(bucket: string, filename: string): string {
  const ext = filename.split('.').pop() ?? 'jpg';
  const random = Math.random().toString(36).slice(2, 10);
  const ts = Date.now();
  return `${bucket}/${ts}-${random}.${ext}`;
}
