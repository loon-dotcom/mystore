import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { db } from '../lib/supabase';
import { getTelegramUser, getTelegramId, openTelegramLink } from '../lib/telegram';
import { useAdmin } from '../hooks/useAdmin';
import type { Order } from '../types';
import { formatPrice, formatDate } from '../utils/formatters';
import { OrderStatusBadge } from '../components/ui/Badge';
import { OrderCardSkeleton } from '../components/ui/Skeleton';
import Header from '../components/layout/Header';
import PageContainer from '../components/layout/PageContainer';
import logoSrc from '../assets/logo.png';

export default function Profile() {
  const navigate = useNavigate();
  const user = getTelegramUser();
  const telegramId = getTelegramId();
  const { isAdmin } = useAdmin();
  const support = import.meta.env.VITE_SUPPORT_TELEGRAM_HANDLE || 'Nishishei1';

  const { data: orders, isLoading } = useQuery({
    queryKey: ['orders', telegramId],
    queryFn: async () => {
      if (!telegramId) return [];
      const { data, error } = await db
        .orders()
        .select('*')
        .eq('telegram_id', telegramId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as Order[];
    },
    enabled: !!telegramId,
    staleTime: 30_000,
  });

  const displayName = user
    ? [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username || 'User'
    : 'Guest';

  return (
    <div className="flex flex-col min-h-screen">
      <Header title="Profile" />
      <PageContainer>
        {/* User card */}
        <div className="mx-4 mt-4 mb-4 bg-neutral-900 border border-neutral-800 rounded-2xl p-4 flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-neutral-900 border border-neutral-800 flex items-center justify-center shrink-0">
            {user ? (
              <span className="text-base font-semibold text-[#F5F5F1]">{displayName.charAt(0).toUpperCase()}</span>
            ) : (
              <img src={logoSrc} alt="AP" className="w-full h-full object-cover rounded-full" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-white truncate">{displayName}</p>
            {user?.username && (
              <p className="text-sm text-neutral-500">@{user.username}</p>
            )}
          </div>
          {isAdmin && (
            <span className="text-xs font-semibold text-neutral-400 bg-neutral-800 border border-neutral-700 px-2 py-1 rounded-full">
              Admin
            </span>
          )}
        </div>

        {/* Admin shortcut */}
        {isAdmin && (
          <div className="mx-4 mb-4">
            <button
              onClick={() => navigate('/admin')}
              className="w-full flex items-center justify-between bg-neutral-900 border border-neutral-800 rounded-2xl px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <span className="text-neutral-400">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 4a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                  </svg>
                </span>
                <span className="text-sm font-semibold text-white">Admin Dashboard</span>
              </div>
              <svg className="w-4 h-4 text-neutral-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        )}

        {/* Orders */}
        <div className="px-4">
          <p className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-3">My orders</p>

          {!telegramId ? (
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 text-center">
              <p className="text-sm text-neutral-500">Open via Telegram to sync your orders.</p>
            </div>
          ) : isLoading ? (
            <div className="space-y-3">
              <OrderCardSkeleton />
              <OrderCardSkeleton />
            </div>
          ) : orders && orders.length > 0 ? (
            <div className="space-y-3">
              {orders.map((order) => (
                <button
                  key={order.id}
                  onClick={() => navigate(`/orders/${order.id}`)}
                  className="w-full text-left bg-neutral-900 border border-neutral-800 rounded-2xl p-4 space-y-2 active:bg-neutral-800 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono text-neutral-500">{order.order_number}</span>
                    <OrderStatusBadge status={order.order_status} />
                  </div>
                  <p className="text-sm font-semibold text-white line-clamp-1">
                    {order.product_snapshot?.name ?? 'Order'}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-neutral-400">
                      {formatPrice(order.price, order.currency)}
                    </span>
                    <span className="text-xs text-neutral-600">{formatDate(order.created_at)}</span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8 text-center">
              <p className="text-sm text-neutral-500 mb-4">No orders yet.</p>
              <button
                onClick={() => navigate('/drops')}
                className="text-sm font-semibold text-white"
              >
                Browse drops
              </button>
            </div>
          )}
        </div>

        {/* Support */}
        <div className="mx-4 mt-6 mb-2">
          <button
            onClick={() => openTelegramLink(support)}
            className="w-full flex items-center gap-3 bg-neutral-900 border border-neutral-800 rounded-2xl px-4 py-3"
          >
            <svg className="w-5 h-5 text-neutral-400" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8l-1.7 8.02c-.12.56-.46.7-.94.43l-2.6-1.92-1.26 1.21c-.14.14-.26.26-.53.26l.19-2.67 4.9-4.43c.21-.19-.05-.29-.33-.1l-6.06 3.82-2.6-.81c-.57-.18-.58-.57.12-.84l10.14-3.91c.47-.17.88.11.72.84z"/>
            </svg>
            <span className="text-sm font-semibold text-white">Contact support on Telegram</span>
          </button>
        </div>
      </PageContainer>
    </div>
  );
}
