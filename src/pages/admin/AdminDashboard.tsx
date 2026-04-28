import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { db } from '../../lib/supabase';
import { formatDate } from '../../utils/formatters';
import { OrderStatusBadge } from '../../components/ui/Badge';
import Header from '../../components/layout/Header';
import PageContainer from '../../components/layout/PageContainer';

interface StatCard {
  label: string;
  value: number | string;
  sub?: string;
  color?: string;
}

function Stat({ label, value, sub, color }: StatCard) {
  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4">
      <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide mb-1">{label}</p>
      <p className={`text-2xl font-extrabold ${color ?? 'text-white'}`}>{value}</p>
      {sub && <p className="text-xs text-neutral-600 mt-0.5">{sub}</p>}
    </div>
  );
}

export default function AdminDashboard() {
  const navigate = useNavigate();

  const { data: stats } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const [ordersRes, sourcingRes, productsRes] = await Promise.all([
        db.orders().select('id, order_status, payment_status, price, created_at').order('created_at', { ascending: false }),
        db.sourcing().select('id, status').eq('status', 'New'),
        db.products().select('id, is_visible'),
      ]);

      const orders = ordersRes.data ?? [];
      const sourcing = sourcingRes.data ?? [];
      const products = productsRes.data ?? [];

      const pending = orders.filter((o: { order_status: string }) =>
        ['Pending Payment', 'Pending Quote', 'QC Pending', 'QC Uploaded', 'Processing'].includes(o.order_status),
      ).length;

      const revenue = orders
        .filter((o: { payment_status: string }) => o.payment_status === 'Paid')
        .reduce((sum: number, o: { price: number }) => sum + (o.price ?? 0), 0);

      return {
        totalOrders: orders.length,
        pendingOrders: pending,
        revenue,
        newSourcing: sourcing.length,
        totalProducts: products.length,
        visibleProducts: products.filter((p: { is_visible: boolean }) => p.is_visible).length,
        recentOrders: orders.slice(0, 5),
      };
    },
    staleTime: 30_000,
  });

  const QUICK_ACTIONS = [
    { label: 'Add product', icon: '＋', to: '/admin/products/new' },
    { label: 'All orders', icon: '📋', to: '/admin/orders' },
    { label: 'Sourcing requests', icon: '🔍', to: '/admin/sourcing' },
    { label: 'Manage FAQ', icon: '?', to: '/admin/faq' },
    { label: 'All products', icon: '📦', to: '/admin/products' },
    { label: 'Admin logs', icon: '📝', to: '/admin/logs' },
  ];

  return (
    <div className="flex flex-col min-h-screen">
      <Header
        title="Admin"
        showBack
        right={
          <button onClick={() => navigate('/')} className="text-xs text-neutral-500 font-semibold">
            Exit
          </button>
        }
      />
      <PageContainer>
        <div className="px-4 py-4 space-y-5">
          {/* Stats */}
          <div className="grid grid-cols-2 gap-3">
            <Stat
              label="Total orders"
              value={stats?.totalOrders ?? '-'}
              sub={`${stats?.pendingOrders ?? 0} pending`}
            />
            <Stat
              label="New sourcing"
              value={stats?.newSourcing ?? '-'}
              sub="requests"
              color="text-blue-400"
            />
            <Stat
              label="Revenue (paid)"
              value={stats ? `$${stats.revenue.toFixed(0)}` : '-'}
              color="text-emerald-400"
            />
            <Stat
              label="Products"
              value={stats?.visibleProducts ?? '-'}
              sub={`${stats?.totalProducts ?? 0} total`}
            />
          </div>

          {/* Quick actions */}
          <div>
            <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide mb-3">Quick actions</p>
            <div className="grid grid-cols-3 gap-2">
              {QUICK_ACTIONS.map((action) => (
                <button
                  key={action.to}
                  onClick={() => navigate(action.to)}
                  className="flex flex-col items-center gap-1.5 bg-neutral-900 border border-neutral-800 rounded-2xl p-3 active:bg-neutral-800 transition-colors"
                >
                  <span className="text-xl">{action.icon}</span>
                  <span className="text-xs font-semibold text-neutral-300 text-center leading-tight">
                    {action.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Recent orders */}
          {stats?.recentOrders && stats.recentOrders.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide">Recent orders</p>
                <button onClick={() => navigate('/admin/orders')} className="text-xs text-white font-semibold">
                  See all
                </button>
              </div>
              <div className="space-y-2">
                {stats.recentOrders.map((order: { id: string; order_number?: string; order_status: string; price: number; created_at: string }) => (
                  <button
                    key={order.id}
                    onClick={() => navigate(`/admin/orders/${order.id}`)}
                    className="w-full text-left bg-neutral-900 border border-neutral-800 rounded-2xl px-4 py-3 flex items-center justify-between gap-2 active:bg-neutral-800 transition-colors"
                  >
                    <div>
                      <p className="text-xs font-mono text-neutral-400">{(order as { order_number?: string }).order_number}</p>
                      <p className="text-xs text-neutral-600">{formatDate(order.created_at)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white">${order.price}</span>
                      <OrderStatusBadge status={order.order_status} />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </PageContainer>
    </div>
  );
}
