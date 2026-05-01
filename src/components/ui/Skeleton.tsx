import { classNames } from '../../utils/formatters';
import logoSrc from '../../assets/logo.png';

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
    <div className="bg-[#111111] rounded-2xl overflow-hidden border border-[#1A1A1A]">
      <div className="w-full skeleton" style={{ aspectRatio: '4/5' }} />
      <div className="p-3 space-y-2">
        <Skeleton className="h-3.5 w-16" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-9 w-full mt-2" />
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
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
      <img
        src={logoSrc}
        alt="AP"
        width={88}
        height={88}
        className="animate-pulse rounded-xl opacity-60"
      />
    </div>
  );
}
