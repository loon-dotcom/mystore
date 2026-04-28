import { useNavigate } from 'react-router-dom';
import type { Product } from '../../types';
import { formatPrice } from '../../utils/formatters';
import { ProductBadgeChip, StatusText } from '../ui/Badge';
import { haptic } from '../../lib/telegram';

interface ProductCardProps {
  product: Product;
  onOrder?: (product: Product) => void;
}

function statusPillLabel(status: string | null | undefined): string | null {
  if (!status) return null;
  if (status === 'Ready to ship') return 'Available today';
  if (status === 'Batch available') return 'Batch available';
  if (status === 'Stock limited') return 'Limited intake';
  if (status === 'Quote required') return 'Quote required';
  return null;
}

export default function ProductCard({ product, onOrder }: ProductCardProps) {
  const navigate = useNavigate();

  const mainImage = product.image_urls?.[0];
  const pill = statusPillLabel(product.status);

  function handleOpen() {
    haptic('light');
    navigate(`/drops/${product.slug}`);
  }

  function handleOrder(e: React.MouseEvent) {
    e.stopPropagation();
    haptic('medium');
    if (onOrder) {
      onOrder(product);
    } else {
      navigate(`/order-flow/${product.id}`);
    }
  }

  return (
    <div
      onClick={handleOpen}
      className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden cursor-pointer active:scale-[0.98] transition-transform duration-100"
    >
      {/* Image */}
      <div className="relative w-full aspect-[4/3] bg-neutral-800 overflow-hidden">
        {mainImage ? (
          <img
            src={mainImage}
            alt={product.name}
            className="w-full h-full object-cover"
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

        {/* Status pill */}
        {pill && (
          <div className="absolute bottom-2 left-2 bg-black/70 backdrop-blur-sm px-2 py-0.5 rounded-full text-[10px] text-neutral-200 font-semibold border border-neutral-700/30">
            {pill}
          </div>
        )}

        {product.qc_available && (
          <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-sm px-2 py-0.5 rounded-full text-[10px] text-purple-300 font-semibold border border-purple-500/20">
            QC
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-3 space-y-1.5">
        {product.badge && <ProductBadgeChip badge={product.badge} />}

        <p className="text-[15px] font-bold text-white leading-snug line-clamp-2">
          {product.name}
        </p>

        <div className="flex items-baseline gap-2">
          <span className="text-base font-extrabold text-white">
            {formatPrice(product.price, product.currency)}
          </span>
          {product.old_price && (
            <span className="text-xs text-neutral-600 line-through">
              {formatPrice(product.old_price, product.currency)}
            </span>
          )}
        </div>

        {product.short_description && (
          <p className="text-xs text-neutral-500 line-clamp-2">{product.short_description}</p>
        )}

        {product.status && (
          <StatusText status={product.status} />
        )}

        {/* Trust chips */}
        <div className="flex flex-wrap gap-1 pt-0.5">
          {product.qc_available && (
            <span className="text-[10px] bg-purple-400/10 text-purple-400 border border-purple-400/20 px-1.5 py-0.5 rounded-full font-semibold">
              QC
            </span>
          )}
          <span className="text-[10px] bg-neutral-800 text-neutral-500 border border-neutral-700 px-1.5 py-0.5 rounded-full font-semibold">
            Tracked
          </span>
          <span className="text-[10px] bg-neutral-800 text-neutral-500 border border-neutral-700 px-1.5 py-0.5 rounded-full font-semibold">
            TG Support
          </span>
        </div>

        <div className="pt-1 flex gap-2">
          <button
            onClick={handleOrder}
            className="flex-1 bg-white text-black text-xs font-bold py-2.5 rounded-xl active:bg-neutral-200 transition-colors"
          >
            Order
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); handleOpen(); }}
            className="w-9 h-9 flex items-center justify-center rounded-xl bg-neutral-800 text-neutral-400 hover:text-white transition-colors border border-neutral-700"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
