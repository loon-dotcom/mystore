import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Product } from '../../types';
import { formatPrice } from '../../utils/formatters';
import { ProductBadgeChip } from '../ui/Badge';
import { haptic } from '../../lib/telegram';
import { useAdmin } from '../../hooks/useAdmin';
import QuickEditModal from '../admin/QuickEditModal';

interface ProductCardProps {
  product: Product;
  onOrder?: (product: Product) => void;
}

function statusPillLabel(status: string | null | undefined): string | null {
  if (!status) return null;
  if (status === 'Ready to ship')  return 'Available today';
  if (status === 'Batch available') return 'Batch available';
  if (status === 'Stock limited')  return 'Limited intake';
  if (status === 'Quote required') return 'Quote required';
  return null;
}

export default function ProductCard({ product, onOrder }: ProductCardProps) {
  const navigate = useNavigate();
  const { isAdmin } = useAdmin();
  const [editOpen, setEditOpen] = useState(false);

  const mainImage = product.image_urls?.[0];
  const pill = statusPillLabel(product.status);

  function handleOpen() {
    haptic('light');
    navigate(`/drops/${product.slug}`);
  }

  function handleOrder(e: React.MouseEvent) {
    e.stopPropagation();
    haptic('medium');
    if (onOrder) onOrder(product);
    else navigate(`/order-flow/${product.id}`);
  }

  return (
    <>
      <div
        onClick={handleOpen}
        className="group relative bg-[#111111] border border-[#1A1A1A] rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_8px_32px_rgba(0,0,0,0.7)] hover:border-neutral-700 active:scale-[0.98]"
      >
        {/* Image — 4:5 aspect */}
        <div className="relative w-full overflow-hidden bg-neutral-800" style={{ aspectRatio: '4/5' }}>
          {mainImage ? (
            <img
              src={mainImage}
              alt={product.name}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-neutral-700">
              <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
          )}

          {pill && (
            <div className="absolute bottom-2 left-2 bg-black/70 backdrop-blur-sm px-2 py-0.5 rounded-full text-[10px] text-neutral-200 font-semibold border border-white/10">
              {pill}
            </div>
          )}

          {product.qc_available && (
            <div className="absolute top-2 right-2 bg-black/65 backdrop-blur-sm px-2 py-0.5 rounded-full text-[10px] text-purple-300/90 font-semibold border border-purple-500/15">
              QC
            </div>
          )}

          {/* Admin edit overlay */}
          {isAdmin && (
            <button
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); setEditOpen(true); }}
              className="absolute top-2 left-2 w-6 h-6 rounded-full bg-black/75 flex items-center justify-center text-neutral-300 opacity-0 group-hover:opacity-100 transition-opacity hover:text-white"
            >
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
            </button>
          )}
        </div>

        {/* Content */}
        <div className="p-3 space-y-1.5">
          {product.badge && <ProductBadgeChip badge={product.badge} />}

          <p className="text-[13.5px] font-semibold text-[#F5F5F1] leading-snug line-clamp-2">
            {product.name}
          </p>

          <div className="flex items-baseline gap-2">
            <span className="text-[14px] font-bold text-[#F5F5F1]">
              {formatPrice(product.price, product.currency)}
            </span>
            {product.old_price && (
              <span className="text-[11px] text-neutral-600 line-through">
                {formatPrice(product.old_price, product.currency)}
              </span>
            )}
          </div>

          {/* Minimal trust row */}
          <div className="flex gap-1 pt-0.5 flex-wrap">
            {product.qc_available && (
              <span className="text-[9.5px] bg-purple-400/8 text-purple-400/70 border border-purple-400/15 px-1.5 py-0.5 rounded-full font-semibold">QC</span>
            )}
            <span className="text-[9.5px] bg-neutral-800 text-neutral-600 border border-[#1A1A1A] px-1.5 py-0.5 rounded-full font-semibold">Tracked</span>
            <span className="text-[9.5px] bg-neutral-800 text-neutral-600 border border-[#1A1A1A] px-1.5 py-0.5 rounded-full font-semibold">Support</span>
          </div>

          {/* CTA */}
          <div className="pt-1.5 flex gap-2">
            <button
              onClick={handleOrder}
              className="flex-1 bg-[#F5F5F1] text-black text-[12px] font-semibold py-2.5 rounded-xl transition-all duration-150 hover:brightness-105 active:scale-[0.96]"
            >
              Order
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); handleOpen(); }}
              className="w-9 h-9 flex items-center justify-center rounded-xl bg-neutral-800 text-neutral-500 hover:text-[#F5F5F1] hover:bg-neutral-700 transition-all duration-150 border border-[#1A1A1A]"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {editOpen && (
        <QuickEditModal product={product} onClose={() => setEditOpen(false)} />
      )}
    </>
  );
}
