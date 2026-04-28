import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { db } from '../../lib/supabase';
import type { Order, OrderStatus } from '../../types';
import { formatPrice, formatDate } from '../../utils/formatters';
import { OrderStatusBadge } from '../../components/ui/Badge';
import Header from '../../components/layout/Header';
import PageContainer from '../../components/layout/PageContainer';
import { OrderCardSkeleton } from '../../components/ui/Skeleton';
import { classNames } from '../../utils/formatters';

const STATUS_FILTERS: (OrderStatus | 'All')[] = [
  'All', 'Pending Payment', 'Paid', 'QC Pending', 'QC Uploaded', 'Shipped', 'Delivered',
];

function exportCSV(orders: Order[]) {
  const headers = ['Order #', 'Status', 'Payment', 'Price', 'Product', 'Name', 'Country', 'Telegram', 'Date'];
  const rows = orders.map((o) => [
    o.order_number,
    o.order_status,
    o.payment_status,
    `${o.price} ${o.currency}`,
    o.product_snapshot?.name ?? '',
    o.customer_name,
    o.country,
    o.telegram_username,
    formatDate(o.created_at),
  ]);
  const csv = [headers, ...rows].map((r) => r.map((v) => `"${v}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `orders-${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminOrders() {
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'All'>('All');

  const { data: orders, isLoading } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: async () => {
      const { data, error } = await db
        .orders()
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as Order[];
    },
    refetchInterval: 30_000,
  });

  const filtered = (orders ?? []).filter(
    (o) => statusFilter === 'All' || o.order_status === statusFilter,
  );

  return (
    <div className="flex flex-col min-h-screen">
      <Header
        title={`Orders (${filtered.length})`}
        showBack
        right={
          orders?.length ? (
            <button onClick={() => exportCSV(orders)} className="text-xs text-neutral-400 font-semibold">
              CSV
            </button>
          ) : null
        }
      />

      {/* Status filter */}
      <div className="px-4 pt-3 overflow-x-auto border-b border-neutral-800/40 pb-3">
        <div className="flex gap-2 w-max">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={classNames(
                'shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors',
                statusFilter === s
                  ? 'bg-white text-black border-white'
                  : 'bg-transparent text-neutral-400 border-neutral-800',
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <PageContainer>
        <div className="p-4 space-y-3">
          {isLoading ? (
            <>
              <OrderCardSkeleton />
              <OrderCardSkeleton />
              <OrderCardSkeleton />
            </>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-neutral-500 text-sm">No orders{statusFilter !== 'All' ? ` with status "${statusFilter}"` : ''}.</p>
            </div>
          ) : (
            filtered.map((order) => (
              <button
                key={order.id}
                onClick={() => navigate(`/admin/orders/${order.id}`)}
                className="w-full text-left bg-neutral-900 border border-neutral-800 rounded-2xl p-4 space-y-2 active:bg-neutral-800 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-neutral-400">{order.order_number}</span>
                  <OrderStatusBadge status={order.order_status} />
                </div>
                <p className="text-sm font-bold text-white line-clamp-1">
                  {order.product_snapshot?.name ?? 'Order'}
                </p>
                <div className="flex items-center justify-between text-xs text-neutral-500">
                  <span>{order.customer_name} &bull; {order.country}</span>
                  <span className="font-bold text-white">{formatPrice(order.price, order.currency)}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-neutral-600">
                  <span>@{order.telegram_username || order.telegram_id}</span>
                  <span>{formatDate(order.created_at)}</span>
                </div>
              </button>
            ))
          )}
        </div>
      </PageContainer>
    </div>
  );
}
