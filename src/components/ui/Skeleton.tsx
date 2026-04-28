import { classNames } from '../../utils/formatters';

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div className={classNames('skeleton rounded-xl', className)} />
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="bg-neutral-900 rounded-2xl overflow-hidden border border-neutral-800">
      <Skeleton className="w-full h-52" />
      <div className="p-3 space-y-2">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-11 w-full mt-2" />
      </div>
    </div>
  );
}

export function OrderCardSkeleton() {
  return (
    <div className="bg-neutral-900 rounded-2xl p-4 border border-neutral-800 space-y-3">
      <div className="flex justify-between">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-5 w-20" />
      </div>
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-4 w-1/3" />
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="p-4 space-y-4 animate-fade-in">
      <Skeleton className="h-6 w-48" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-3/4" />
      <div className="grid grid-cols-2 gap-3 mt-6">
        <ProductCardSkeleton />
        <ProductCardSkeleton />
      </div>
    </div>
  );
}
