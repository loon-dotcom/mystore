import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { db } from '../lib/supabase';
import { openTelegramLink } from '../lib/telegram';
import type { Product } from '../types';
import ProductCard from '../components/products/ProductCard';
import { ProductCardSkeleton } from '../components/ui/Skeleton';
import PageContainer from '../components/layout/PageContainer';

const SUPPORT_HANDLE = import.meta.env.VITE_SUPPORT_TELEGRAM_HANDLE || 'Nishishei1';

const TRUST_CARDS = [
  {
    title: 'QC before dispatch',
    text: 'Photos can be reviewed before shipping when available.',
  },
  {
    title: 'Tracked shipping',
    text: 'Tracking is added once the parcel is dispatched.',
  },
  {
    title: 'Direct support',
    text: 'Questions are handled through Telegram for faster replies.',
  },
  {
    title: 'Sourcing on request',
    text: 'Send a reference, photo, or budget and we check availability.',
  },
];

const ACTIVITY_ITEMS = [
  'QC uploaded for order AP-1042',
  'Order processed for London',
  'Tracking added for order AP-1038',
  'Sourcing request reviewed',
  'Batch updated today',
  'QC approved for order AP-1035',
];

const DISPATCH_ITEMS = [
  { id: 'AP-1038', status: 'Tracking added' },
  { id: 'AP-1036', status: 'Dispatch confirmed' },
  { id: 'AP-1035', status: 'QC approved' },
];

const DAILY_INTAKE = { filled: 14, total: 20 };

export default function Home() {
  const navigate = useNavigate();

  const { data: featured, isLoading } = useQuery({
    queryKey: ['products', 'featured'],
    queryFn: async () => {
      const { data, error } = await db
        .products()
        .select('*')
        .eq('is_visible', true)
        .eq('is_featured', true)
        .order('created_at', { ascending: false })
        .limit(6);
      if (error) throw error;
      return (data ?? []) as Product[];
    },
    staleTime: 60_000,
  });

  const { data: allProducts } = useQuery({
    queryKey: ['products', 'recent'],
    queryFn: async () => {
      const { data, error } = await db
        .products()
        .select('*')
        .eq('is_visible', true)
        .order('created_at', { ascending: false })
        .limit(4);
      if (error) throw error;
      return (data ?? []) as Product[];
    },
    enabled: !featured?.length,
    staleTime: 60_000,
  });

  const displayProducts = (featured?.length ? featured : allProducts) ?? [];
  const filledPct = Math.round((DAILY_INTAKE.filled / DAILY_INTAKE.total) * 100);

  return (
    <PageContainer>
      {/* Hero */}
      <section className="px-4 pt-6 pb-5">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-800/60 border border-neutral-700/40 mb-4">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs font-semibold text-neutral-300 tracking-wide uppercase">Private Sourcing</span>
        </div>
        <h1 className="text-3xl font-extrabold text-white leading-tight mb-3">
          Private<br />Sourcing Vault
        </h1>
        <p className="text-neutral-400 text-[15px] leading-relaxed mb-5">
          Curated drops, QC before dispatch, tracked shipping, and direct Telegram support.
        </p>
        <div className="flex flex-col gap-2.5">
          <button
            onClick={() => navigate('/drops')}
            className="w-full bg-white text-black text-sm font-bold py-3 rounded-xl active:bg-neutral-200 transition-colors"
          >
            View Drops
          </button>
          <div className="flex gap-2.5">
            <button
              onClick={() => navigate('/request')}
              className="flex-1 bg-neutral-800 border border-neutral-700 text-white text-sm font-semibold py-2.5 rounded-xl active:bg-neutral-700 transition-colors"
            >
              Request Sourcing
            </button>
            <button
              onClick={() => openTelegramLink(SUPPORT_HANDLE)}
              className="flex-1 bg-neutral-800 border border-neutral-700 text-white text-sm font-semibold py-2.5 rounded-xl active:bg-neutral-700 transition-colors"
            >
              Chat on Telegram
            </button>
          </div>
        </div>
      </section>

      {/* Trust cards */}
      <section className="px-4 mb-5">
        <p className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-3">Why Private Vault</p>
        <div className="grid grid-cols-2 gap-2.5">
          {TRUST_CARDS.map((card) => (
            <div key={card.title} className="bg-neutral-900 border border-neutral-800 rounded-2xl p-3.5">
              <p className="text-sm font-bold text-white mb-1">{card.title}</p>
              <p className="text-xs text-neutral-500 leading-relaxed">{card.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Activity Pulse */}
      <section className="mx-4 mb-5 bg-neutral-900 border border-neutral-800 rounded-2xl p-4">
        <div className="flex items-center gap-2 mb-3">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <p className="text-xs font-bold text-neutral-500 uppercase tracking-wider">Latest Activity</p>
        </div>
        <div className="space-y-2.5">
          {ACTIVITY_ITEMS.slice(0, 5).map((item, i) => (
            <div key={i} className="flex items-center gap-2.5 text-sm text-neutral-400">
              <span className="w-1 h-1 rounded-full bg-neutral-700 shrink-0" />
              {item}
            </div>
          ))}
        </div>
      </section>

      {/* Daily Intake */}
      <section className="mx-4 mb-5 bg-neutral-900 border border-neutral-800 rounded-2xl p-4">
        <p className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-2">Today's Intake</p>
        <div className="flex items-baseline gap-2 mb-2.5">
          <span className="text-2xl font-extrabold text-white">{DAILY_INTAKE.filled}</span>
          <span className="text-sm text-neutral-500">/ {DAILY_INTAKE.total} slots filled</span>
        </div>
        <div className="w-full bg-neutral-800 rounded-full h-1.5 mb-2">
          <div
            className="bg-amber-400 h-1.5 rounded-full transition-all"
            style={{ width: `${filledPct}%` }}
          />
        </div>
        <p className="text-xs text-neutral-600">
          Capacity may close early depending on QC and shipping workload.
        </p>
      </section>

      {/* Featured drops */}
      <section className="px-4 mb-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-white">Current Drops</h2>
          <button
            onClick={() => navigate('/drops')}
            className="text-xs text-neutral-400 font-semibold"
          >
            See all
          </button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 gap-3">
            <ProductCardSkeleton />
            <ProductCardSkeleton />
            <ProductCardSkeleton />
            <ProductCardSkeleton />
          </div>
        ) : displayProducts.length > 0 ? (
          <div className="grid grid-cols-2 gap-3">
            {displayProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-8 text-center">
            <p className="text-neutral-500 text-sm">New drops coming soon.</p>
            <button
              onClick={() => openTelegramLink(SUPPORT_HANDLE)}
              className="mt-3 text-xs text-white font-semibold"
            >
              Contact support for availability
            </button>
          </div>
        )}
      </section>

      {/* Recent Dispatches */}
      <section className="mx-4 mb-5 bg-neutral-900 border border-neutral-800 rounded-2xl p-4">
        <p className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-3">Recent Dispatches</p>
        <div className="space-y-2.5">
          {DISPATCH_ITEMS.map((d) => (
            <div key={d.id} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/60 shrink-0" />
                <span className="text-sm text-neutral-400">{d.status}</span>
              </div>
              <span className="text-xs font-mono text-neutral-600">{d.id}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Sourcing CTA */}
      <section className="mx-4 mb-6">
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
          <p className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-1">Request</p>
          <h3 className="text-base font-bold text-white mb-2">
            Looking for a specific piece?
          </h3>
          <p className="text-sm text-neutral-400 mb-4 leading-relaxed">
            Send a reference, photo, or target budget. We check available batches and reply on Telegram.
          </p>
          <button
            onClick={() => navigate('/request')}
            className="w-full bg-white text-black text-sm font-bold py-3 rounded-xl active:bg-neutral-200 transition-colors"
          >
            Submit Sourcing Request
          </button>
        </div>
      </section>
    </PageContainer>
  );
}
