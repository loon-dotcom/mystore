import type { Product } from '../../types';
import ProductCard from './ProductCard';
import { ProductCardSkeleton } from '../ui/Skeleton';
import { classNames } from '../../utils/formatters';

interface ProductGridProps {
  products: Product[];
  loading?: boolean;
  skeletonCount?: number;
  className?: string;
  emptyState?: React.ReactNode;
}

export default function ProductGrid({
  products,
  loading,
  skeletonCount = 6,
  className,
  emptyState,
}: ProductGridProps) {
  if (loading) {
    return (
      <div className={classNames('grid grid-cols-2 lg:grid-cols-4 gap-3', className)}>
        {Array.from({ length: skeletonCount }).map((_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <>
        {emptyState ?? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-neutral-500 text-sm">No items available.</p>
          </div>
        )}
      </>
    );
  }

  return (
    <div className={classNames('grid grid-cols-2 lg:grid-cols-4 gap-3', className)}>
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  );
}
