import { useState } from 'react';
import { classNames } from '../../utils/formatters';
import FullscreenGallery from './FullscreenGallery';

interface ProductGalleryProps {
  images: string[];
  name: string;
  statusLabel?: string;
}

export default function ProductGallery({ images, name, statusLabel }: ProductGalleryProps) {
  const [current, setCurrent] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  if (!images || images.length === 0) {
    return (
      <div
        className="w-full bg-[#111111] flex items-center justify-center text-neutral-700 border-y border-[#1A1A1A]"
        style={{ aspectRatio: '4/5', maxHeight: '65vh' }}
      >
        <svg className="w-16 h-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1}
            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
      </div>
    );
  }

  const prev = () => setCurrent((c) => (c === 0 ? images.length - 1 : c - 1));
  const next = () => setCurrent((c) => (c === images.length - 1 ? 0 : c + 1));

  let startX = 0;
  const handleTouchStart = (e: React.TouchEvent) => { startX = e.touches[0].clientX; };
  const handleTouchEnd = (e: React.TouchEvent) => {
    const diff = startX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) diff > 0 ? next() : prev();
  };

  return (
    <>
      <div
        className="relative w-full bg-[#111111] overflow-hidden cursor-zoom-in"
        style={{ aspectRatio: '4/5', maxHeight: '65vh' }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onClick={() => setLightboxOpen(true)}
      >
        <img
          src={images[current]}
          alt={`${name} ${current + 1}`}
          className="w-full h-full object-cover transition-opacity duration-300"
          loading="lazy"
        />

        {statusLabel && (
          <div className="absolute top-3 right-3 flex items-center gap-1.5 bg-black/65 backdrop-blur-sm border border-white/10 px-2.5 py-1 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <span className="text-[11px] font-semibold text-neutral-200 whitespace-nowrap">{statusLabel}</span>
          </div>
        )}

        {images.length > 1 && (
          <>
            <button
              onClick={(e) => { e.stopPropagation(); prev(); }}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm active:scale-[0.92]"
              aria-label="Previous image"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); next(); }}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm active:scale-[0.92]"
              aria-label="Next image"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </>
        )}

        <div className="absolute bottom-2 left-2 bg-black/55 backdrop-blur-sm px-2 py-0.5 rounded-full text-[11px] text-neutral-200 font-medium">
          {current + 1} / {images.length}
        </div>

        <div className="absolute bottom-2 right-2 bg-black/45 backdrop-blur-sm p-1.5 rounded-full">
          <svg className="w-3.5 h-3.5 text-neutral-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 3h6v6m0-6L14 10M9 21H3v-6m0 6l7-7" />
          </svg>
        </div>
      </div>

      {images.length > 1 && (
        <div className="flex gap-2 px-4 pt-2 overflow-x-auto pb-1 scrollbar-none">
          {images.map((img, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              className={classNames(
                'shrink-0 w-14 h-14 rounded-xl overflow-hidden border-2 transition-all duration-200',
                i === current
                  ? 'border-[#C5A059] opacity-100'
                  : 'border-transparent opacity-50 hover:opacity-80',
              )}
            >
              <img src={img} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {lightboxOpen && (
        <FullscreenGallery
          images={images}
          name={name}
          initialIndex={current}
          onClose={() => setLightboxOpen(false)}
          onIndexChange={setCurrent}
        />
      )}
    </>
  );
}
