import { useState, useEffect, useRef } from 'react';
import { classNames } from '../../utils/formatters';

interface FullscreenGalleryProps {
  images: string[];
  name: string;
  initialIndex: number;
  onClose: () => void;
  onIndexChange?: (i: number) => void;
}

export default function FullscreenGallery({
  images,
  name,
  initialIndex,
  onClose,
  onIndexChange,
}: FullscreenGalleryProps) {
  const [idx, setIdx] = useState(initialIndex);
  const [dragX, setDragX] = useState(0);
  const startXRef = useRef(0);
  const draggingRef = useRef(false);

  const goPrev = () => setIdx((i) => (i === 0 ? images.length - 1 : i - 1));
  const goNext = () => setIdx((i) => (i === images.length - 1 ? 0 : i + 1));

  useEffect(() => {
    onIndexChange?.(idx);
  }, [idx, onIndexChange]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, []);

  useEffect(() => {
    [idx - 1, idx + 1].forEach((i) => {
      const wrapped = (i + images.length) % images.length;
      const img = new Image();
      img.src = images[wrapped];
    });
  }, [idx, images]);

  const onTouchStart = (e: React.TouchEvent) => {
    startXRef.current = e.touches[0].clientX;
    draggingRef.current = true;
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (!draggingRef.current) return;
    setDragX(e.touches[0].clientX - startXRef.current);
  };
  const onTouchEnd = () => {
    draggingRef.current = false;
    const threshold = 60;
    if (dragX > threshold) goPrev();
    else if (dragX < -threshold) goNext();
    setDragX(0);
  };

  return (
    <div
      className="fixed inset-0 z-[60] bg-black flex items-center justify-center select-none"
      style={{ animation: 'fadeIn 0.2s ease-out' }}
      onClick={onClose}
    >
      <button
        onClick={(e) => { e.stopPropagation(); onClose(); }}
        className="absolute top-4 right-4 w-10 h-10 flex items-center justify-center rounded-full bg-white/10 backdrop-blur-md text-white z-10 active:scale-[0.92] transition-transform"
        style={{ top: 'calc(env(safe-area-inset-top) + 16px)' }}
        aria-label="Close"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      <div
        className="absolute top-4 left-4 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md text-white text-[12px] font-semibold z-10"
        style={{ top: 'calc(env(safe-area-inset-top) + 16px)' }}
      >
        {idx + 1} / {images.length}
      </div>

      {images.length > 1 && (
        <>
          <button
            onClick={(e) => { e.stopPropagation(); goPrev(); }}
            className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 items-center justify-center rounded-full bg-white/10 backdrop-blur-md text-white z-10 active:scale-[0.92]"
            aria-label="Previous"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); goNext(); }}
            className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 items-center justify-center rounded-full bg-white/10 backdrop-blur-md text-white z-10 active:scale-[0.92]"
            aria-label="Next"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </>
      )}

      <div
        className="w-full h-full flex items-center justify-center"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onClick={(e) => e.stopPropagation()}
        style={{
          transform: `translateX(${dragX}px)`,
          transition: draggingRef.current ? 'none' : 'transform 0.3s cubic-bezier(0.25, 1, 0.5, 1)',
        }}
      >
        <img
          src={images[idx]}
          alt={`${name} ${idx + 1}`}
          className="max-w-full max-h-full object-contain pointer-events-none"
          draggable={false}
        />
      </div>

      {images.length > 1 && (
        <div
          className="absolute left-0 right-0 flex justify-center gap-1.5 z-10"
          style={{ bottom: 'calc(env(safe-area-inset-bottom) + 24px)' }}
        >
          {images.map((_, i) => (
            <button
              key={i}
              onClick={(e) => { e.stopPropagation(); setIdx(i); }}
              className={classNames(
                'h-1.5 rounded-full transition-all duration-300',
                i === idx ? 'w-6 bg-[#C5A059]' : 'w-1.5 bg-white/40',
              )}
              aria-label={`Image ${i + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
