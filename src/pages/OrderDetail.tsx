import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { db } from '../lib/supabase';
import { getTelegramId, openTelegramLink } from '../lib/telegram';
import type { Order, QcImage } from '../types';
import { formatPrice, formatDateTime } from '../utils/formatters';
import { OrderStatusBadge } from '../components/ui/Badge';
import { PageSkeleton } from '../components/ui/Skeleton';
import Header from '../components/layout/Header';
import PageContainer from '../components/layout/PageContainer';

const STATUS_MESSAGES: Record<string, string> = {
  'Pending Quote': 'We are reviewing your request and will send a quote on Telegram.',
  'Quote Sent': 'A quote has been sent to you on Telegram. Reply to confirm.',
  'Pending Payment': 'Please send payment using the instructions provided.',
  'Paid': 'Payment received. Your order is being prepared.',
  'QC Pending': 'Your item is being prepared for QC inspection.',
  'QC Uploaded': 'QC photos have been uploaded. Please review them in this order.',
  'QC Approved': 'QC approved. Your order is being processed.',
  'Processing': 'Your order is being processed and packed.',
  'Shipped': 'Your order has shipped. Track it with the number below.',
  'Delivered': 'Your order has been delivered.',
  'Cancelled': 'This order has been cancelled.',
  'Refunded': 'A refund has been processed for this order.',
};

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const telegramId = getTelegramId();
  const support = import.meta.env.VITE_SUPPORT_TELEGRAM_HANDLE || 'Nishishei1';

  const { data: order, isLoading, error } = useQuery({
    queryKey: ['order', id],
    queryFn: async () => {
      const { data, error } = await db.orders().select('*').eq('id', id).single();
      if (error) throw error;
      return data as Order;
    },
    enabled: !!id,
    refetchInterval: 30_000,
  });

  const { data: qcImages } = useQuery({
    queryKey: ['qc-images', id],
    queryFn: async () => {
      const { data } = await db.orderQcImages().select('*').eq('order_id', id).order('created_at', { ascending: false });
      return (data ?? []) as QcImage[];
    },
    enabled: !!id,
  });

  if (isLoading) return <PageSkeleton />;

  if (error || !order) {
    return (
      <div className="flex flex-col min-h-screen">
        <Header title="Order" showBack />
        <div className="flex-1 flex items-center justify-center p-6 text-center">
          <div>
            <p className="text-neutral-400 text-sm mb-4">Order not found.</p>
            <button onClick={() => navigate('/profile')} className="text-white font-semibold text-sm">Back to profile</button>
          </div>
        </div>
      </div>
    );
  }

  const isOwnOrder = !telegramId || order.telegram_id === telegramId;
  if (!isOwnOrder) {
    return (
      <div className="flex flex-col min-h-screen">
        <Header title="Order" showBack />
        <div className="flex-1 flex items-center justify-center p-6">
          <p className="text-neutral-400 text-sm">Access denied.</p>
        </div>
      </div>
    );
  }

  const statusMessage = STATUS_MESSAGES[order.order_status];

  return (
    <div className="flex flex-col min-h-screen">
      <Header title={order.order_number} showBack />
      <PageContainer>
        <div className="px-4 py-4 space-y-4">
          {/* Status */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide">Status</p>
              <OrderStatusBadge status={order.order_status} />
            </div>
            {statusMessage && (
              <p className="text-sm text-neutral-400 leading-relaxed">{statusMessage}</p>
            )}
          </div>

          {/* QC Images */}
          {qcImages && qcImages.length > 0 && (
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4">
              <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide mb-3">QC photos</p>
              <div className="grid grid-cols-3 gap-2">
                {qcImages.map((img) => (
                  <a
                    key={img.id}
                    href={img.image_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="aspect-square rounded-xl overflow-hidden bg-neutral-800"
                  >
                    <img src={img.image_url} alt={img.caption ?? ''} className="w-full h-full object-cover" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Product */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4">
            <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide mb-3">Product</p>
            <div className="flex gap-3">
              {order.product_snapshot?.image_urls?.[0] && (
                <img
                  src={order.product_snapshot.image_urls[0]}
                  alt=""
                  className="w-14 h-14 rounded-xl object-cover shrink-0"
                />
              )}
              <div>
                <p className="text-sm font-bold text-white">{order.product_snapshot?.name}</p>
                <p className="text-base font-extrabold text-white">{formatPrice(order.price, order.currency)}</p>
                {order.selected_options && Object.entries(order.selected_options).map(([k, v]) => (
                  <p key={k} className="text-xs text-neutral-500">{k}: {v}</p>
                ))}
              </div>
            </div>
          </div>

          {/* Tracking */}
          {order.tracking_number && (
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4">
              <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide mb-2">Tracking</p>
              <p className="text-sm font-mono text-white">{order.tracking_number}</p>
            </div>
          )}

          {/* Payment info */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl divide-y divide-neutral-800">
            {[
              { label: 'Payment method', value: order.payment_method ?? 'TBD' },
              { label: 'Payment status', value: order.payment_status },
              { label: 'Ordered', value: formatDateTime(order.created_at) },
            ].map((row) => (
              <div key={row.label} className="flex justify-between px-4 py-3">
                <span className="text-sm text-neutral-500">{row.label}</span>
                <span className="text-sm font-semibold text-white">{row.value}</span>
              </div>
            ))}
          </div>

          {/* Support */}
          <button
            onClick={() => openTelegramLink(support)}
            className="w-full flex items-center justify-center gap-2 bg-neutral-900 border border-neutral-800 rounded-2xl py-3 text-sm font-semibold text-white"
          >
            <svg className="w-4 h-4 text-blue-400" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8l-1.7 8.02c-.12.56-.46.7-.94.43l-2.6-1.92-1.26 1.21c-.14.14-.26.26-.53.26l.19-2.67 4.9-4.43c.21-.19-.05-.29-.33-.1l-6.06 3.82-2.6-.81c-.57-.18-.58-.57.12-.84l10.14-3.91c.47-.17.88.11.72.84z"/>
            </svg>
            Need help with this order?
          </button>
        </div>
      </PageContainer>
    </div>
  );
}
