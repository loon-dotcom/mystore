import type { ProductBadge, ProductStatus } from '../../types';
import { classNames } from '../../utils/formatters';

const BADGE_STYLES: Record<ProductBadge, string> = {
  'New Drop': 'bg-white text-black',
  'Best Seller': 'bg-amber-400/15 text-amber-400 border border-amber-400/20',
  'Private Batch': 'bg-neutral-700/60 text-neutral-300 border border-neutral-600/30',
  'Ready to Ship': 'bg-emerald-400/15 text-emerald-400 border border-emerald-400/20',
  'Sourced on Request': 'bg-blue-400/15 text-blue-400 border border-blue-400/20',
  'QC Available': 'bg-purple-400/15 text-purple-400 border border-purple-400/20',
};

const STATUS_STYLES: Record<ProductStatus, string> = {
  'Stock limited': 'text-amber-400',
  'Batch available': 'text-emerald-400',
  'Restock not guaranteed': 'text-neutral-500',
  'Ready to ship': 'text-emerald-400',
  'Quote required': 'text-blue-400',
};

interface BadgeProps {
  badge: ProductBadge;
  className?: string;
}

export function ProductBadgeChip({ badge, className }: BadgeProps) {
  return (
    <span
      className={classNames(
        'inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase',
        BADGE_STYLES[badge],
        className,
      )}
    >
      {badge}
    </span>
  );
}

interface StatusProps {
  status: ProductStatus;
  className?: string;
}

export function StatusText({ status, className }: StatusProps) {
  return (
    <span className={classNames('text-xs font-semibold', STATUS_STYLES[status], className)}>
      {status}
    </span>
  );
}

interface OrderStatusBadgeProps {
  status: string;
  className?: string;
}

const ORDER_STATUS_STYLES: Record<string, string> = {
  'Pending Quote': 'bg-neutral-700/60 text-neutral-300',
  'Quote Sent': 'bg-blue-400/15 text-blue-400',
  'Pending Payment': 'bg-amber-400/15 text-amber-400',
  'Paid': 'bg-emerald-400/15 text-emerald-400',
  'QC Pending': 'bg-purple-400/15 text-purple-400',
  'QC Uploaded': 'bg-purple-400/20 text-purple-300',
  'QC Approved': 'bg-emerald-400/20 text-emerald-300',
  'Processing': 'bg-blue-400/20 text-blue-300',
  'Shipped': 'bg-sky-400/15 text-sky-400',
  'Delivered': 'bg-emerald-400/15 text-emerald-400',
  'Cancelled': 'bg-red-400/15 text-red-400',
  'Refunded': 'bg-orange-400/15 text-orange-400',
};

export function OrderStatusBadge({ status, className }: OrderStatusBadgeProps) {
  const style = ORDER_STATUS_STYLES[status] ?? 'bg-neutral-700/60 text-neutral-300';
  return (
    <span
      className={classNames(
        'inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold',
        style,
        className,
      )}
    >
      {status}
    </span>
  );
}

const SOURCING_STATUS_STYLES: Record<string, string> = {
  New: 'bg-blue-400/15 text-blue-400',
  Reviewing: 'bg-amber-400/15 text-amber-400',
  'Quote Sent': 'bg-purple-400/15 text-purple-400',
  Accepted: 'bg-emerald-400/15 text-emerald-400',
  Declined: 'bg-red-400/15 text-red-400',
  Unavailable: 'bg-neutral-700/60 text-neutral-400',
  'Converted to Order': 'bg-emerald-400/20 text-emerald-300',
};

export function SourcingStatusBadge({ status, className }: OrderStatusBadgeProps) {
  const style = SOURCING_STATUS_STYLES[status] ?? 'bg-neutral-700/60 text-neutral-300';
  return (
    <span
      className={classNames(
        'inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold',
        style,
        className,
      )}
    >
      {status}
    </span>
  );
}
