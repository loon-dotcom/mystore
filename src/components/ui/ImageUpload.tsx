import { useRef, useState } from 'react';
import { supabase, STORAGE_BUCKETS } from '../../lib/supabase';
import { compressImage, validateImageFile, generateStoragePath } from '../../utils/imageUtils';
import { classNames } from '../../utils/formatters';

interface ImageUploadProps {
  bucket?: string;
  onUpload: (url: string) => void;
  onError?: (msg: string) => void;
  label?: string;
  hint?: string;
  className?: string;
  accept?: string;
}

export default function ImageUpload({
  bucket = STORAGE_BUCKETS.products,
  onUpload,
  onError,
  label = 'Upload image',
  hint = 'JPEG, PNG, WebP up to 10 MB',
  className,
}: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  async function handleFile(file: File) {
    const validationError = validateImageFile(file);
    if (validationError) {
      onError?.(validationError);
      return;
    }

    setUploading(true);
    setProgress(10);

    try {
      let blob: Blob = file;
      if (file.size > 500 * 1024) {
        blob = await compressImage(file);
      }
      setProgress(40);

      const path = generateStoragePath(bucket, file.name);
      const { error } = await supabase.storage.from(bucket).upload(path, blob, {
        contentType: 'image/jpeg',
        upsert: true,
      });

      if (error) throw error;
      setProgress(90);

      const { data } = supabase.storage.from(bucket).getPublicUrl(path);
      setProgress(100);
      onUpload(data.publicUrl);
    } catch (err) {
      onError?.((err as Error).message || 'Upload failed');
    } finally {
      setTimeout(() => {
        setUploading(false);
        setProgress(0);
      }, 600);
    }
  }

  return (
    <div className={classNames('space-y-1', className)}>
      {label && <p className="text-sm font-medium text-neutral-300">{label}</p>}
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className={classNames(
          'w-full border-2 border-dashed rounded-2xl p-6 flex flex-col items-center gap-2 transition-colors',
          uploading
            ? 'border-neutral-700 opacity-60'
            : 'border-neutral-700 hover:border-neutral-500 active:border-neutral-400',
        )}
      >
        {uploading ? (
          <>
            <div className="w-full max-w-[160px] h-1.5 bg-neutral-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-white rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs text-neutral-500">Uploading...</p>
          </>
        ) : (
          <>
            <svg className="w-6 h-6 text-neutral-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            <p className="text-sm text-neutral-400">{label}</p>
            {hint && <p className="text-xs text-neutral-600">{hint}</p>}
          </>
        )}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = '';
        }}
      />
    </div>
  );
}
