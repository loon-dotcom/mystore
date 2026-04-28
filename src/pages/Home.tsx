import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { db } from '../lib/supabase';
import { openTelegramLink } from '../lib/telegram';
import type { Product } from '../types';
import ProductCard from '../components/products/ProductCard';
import { ProductCardSkeleton } from '../components/ui/Skeleton';
import PageContainer from '../components/layout/PageContainer';

const TRUST_ITEMS = [
  { icon: '📸', text: 'QC photos before confirmation' },
  { icon: '📦', text: 'Tracked shipping' },
  { icon: '💬', text: 'Direct Telegram support' },
  { icon: '🔍', text: 'Sourcing on request' },
  { icon: '✓', text: 'Manual payment confirmation' },
  { icon: '🚫', text: 'No hidden fees after quote' },
];

export default function Home() {
  const navigate = useNavigate();
  const support = import.meta.env.VITE_SUPPORT_TELEGRAM_HANDLE;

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
        <p className="text-neutral-400 text-[15px] leading-relaxed">
          Curated drops, direct sourcing, tracked delivery, and Telegram support.
        </p>
      </section>

      {/* Trust block */}
      <section className="mx-4 mb-5 bg-neutral-900 border border-neutral-800 rounded-2xl p-4">
        <p className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-3">Why Private Vault</p>
        <div className="grid grid-cols-2 gap-y-2.5 gap-x-4">
          {TRUST_ITEMS.map((item) => (
            <div key={item.text} className="flex items-center gap-2">
              <span className="text-base shrink-0">{item.icon}</span>
              <span className="text-xs text-neutral-300 leading-tight">{item.text}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Featured products */}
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
              onClick={() => openTelegramLink(support)}
              className="mt-3 text-xs text-white font-semibold"
            >
              Contact support for availability
            </button>
          </div>
        )}
      </section>

      {/* Sourcing CTA */}
      <section className="mx-4 mb-6">
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5">
          <p className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-1">Request</p>
          <h3 className="text-base font-bold text-white mb-2">
            Looking for a specific item?
          </h3>
          <p className="text-sm text-neutral-400 mb-4 leading-relaxed">
            Send a reference, photo, or budget. We will source it and send you a quote on Telegram.
          </p>
          <button
            onClick={() => navigate('/request')}
            className="w-full bg-white text-black text-sm font-bold py-3 rounded-xl active:bg-neutral-200 transition-colors"
          >
            Request an item
          </button>
        </div>
      </section>
    </PageContainer>
  );
}
