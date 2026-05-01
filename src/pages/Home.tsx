import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { db } from '../lib/supabase';
import { openTelegramLink } from '../lib/telegram';
import type { Product, ProductCategory } from '../types';
import AppShell from '../components/app/AppShell';
import AppHeader from '../components/app/AppHeader';
import Page from '../components/app/Page';
import ProductGrid from '../components/products/ProductGrid';
import CategoryRail, { CategoryItem } from '../components/ui/CategoryRail';

const SUPPORT_HANDLE = import.meta.env.VITE_SUPPORT_TELEGRAM_HANDLE || 'Nishishei1';

const CATEGORIES: { key: ProductCategory; label: string }[] = [
  { key: 'Bags', label: 'Bags' },
  { key: 'Accessories', label: 'Accessories' },
  { key: 'Leather Goods', label: 'Leather' },
  { key: 'Apparel', label: 'Apparel' },
  { key: 'Digital', label: 'Digital' },
  { key: 'Vintage', label: 'Vintage' },
];

export default function Home() {
  const navigate = useNavigate();
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const { data: products, isLoading } = useQuery({
    queryKey: ['products', 'home'],
    queryFn: async () => {
      const { data, error } = await db
        .products()
        .select('*')
        .eq('is_visible', true)
        .order('created_at', { ascending: false })
        .limit(12);
      if (error) throw error;
      return (data ?? []) as Product[];
    },
    staleTime: 60_000,
  });

  const filtered = useMemo(() => {
    if (!products) return [];
    if (!activeCategory) return products;
    return products.filter((p) => p.category === activeCategory);
  }, [products, activeCategory]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    products?.forEach((p) => {
      if (p.category) counts[p.category] = (counts[p.category] || 0) + 1;
    });
    return counts;
  }, [products]);

  const railItems: CategoryItem[] = CATEGORIES.map((c) => ({
    key: c.key,
    label: c.label,
    count: categoryCounts[c.key],
  }));

  const profileButton = (
    <button
      onClick={() => navigate('/profile')}
      className="w-9 h-9 flex items-center justify-center rounded-full bg-[#111111] border border-[#1A1A1A] text-neutral-400 hover:text-white active:scale-[0.94] transition-transform"
      aria-label="Profile"
    >
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
      </svg>
    </button>
  );

  return (
    <AppShell>
      <AppHeader right={profileButton} />
      <Page noPadding>
        {/* Hero card — compact, mobile commerce */}
        <section className="px-4 pt-3 pb-4">
          <div className="relative overflow-hidden rounded-2xl bg-[#111111] border border-[#1A1A1A] p-5">
            <div
              className="absolute inset-0 opacity-[0.06]"
              style={{
                background: 'radial-gradient(circle at 80% 20%, #C5A059 0%, transparent 50%)',
              }}
            />
            <div className="relative">
              <p className="text-[9px] font-bold text-[#C5A059] uppercase tracking-[0.22em] mb-2">
                Private Sourcing
              </p>
              <h1 className="text-[#F5F5F1] text-[22px] font-extrabold leading-[1.1] tracking-tight mb-2">
                Controlled batches.<br />
                QC before dispatch.
              </h1>
              <p className="text-neutral-500 text-[12px] leading-relaxed mb-4">
                Tracked shipping. Direct support on Telegram.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => navigate('/drops')}
                  className="flex-1 bg-[#F5F5F1] text-black text-[13px] font-bold py-3 rounded-xl active:scale-[0.97] transition-all duration-150 hover:shadow-[0_0_0_1px_rgba(197,160,89,0.5)]"
                >
                  View Drops
                </button>
                <button
                  onClick={() => navigate('/request')}
                  className="px-4 bg-[#161616] border border-[#1A1A1A] text-[#F5F5F1] text-[13px] font-semibold py-3 rounded-xl active:scale-[0.97] hover:border-[#C5A059]/40 transition-all duration-150"
                >
                  Request
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Category rail */}
        <section className="px-4 pb-3">
          <CategoryRail items={railItems} active={activeCategory} onSelect={setActiveCategory} />
        </section>

        {/* Product grid */}
        <section className="px-4 pb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[12px] font-semibold text-[#F5F5F1] tracking-wide uppercase">
              {activeCategory ?? 'Latest Drops'}
            </h2>
            <button
              onClick={() => navigate('/drops')}
              className="text-[11px] text-[#C5A059] font-semibold hover:text-[#D2AE6A] transition-colors"
            >
              See all →
            </button>
          </div>
          <ProductGrid
            products={filtered}
            loading={isLoading}
            skeletonCount={4}
            emptyState={
              <div className="bg-[#111111] border border-[#1A1A1A] rounded-2xl p-6 text-center">
                <p className="text-neutral-500 text-[12.5px]">
                  {activeCategory ? `No ${activeCategory.toLowerCase()} in current batch.` : 'New drops coming soon.'}
                </p>
                <button
                  onClick={() => openTelegramLink(SUPPORT_HANDLE)}
                  className="mt-2 text-[11px] text-[#C5A059] font-semibold hover:text-[#D2AE6A] transition-colors"
                >
                  Ask for availability →
                </button>
              </div>
            }
          />
        </section>

        {/* Sourcing footer */}
        <section className="px-4 pb-6">
          <div className="bg-[#111111] border border-[#1A1A1A] rounded-2xl p-5">
            <p className="text-[9px] font-bold text-[#C5A059] uppercase tracking-[0.22em] mb-1.5">Sourcing Request</p>
            <h3 className="text-[14px] font-semibold text-[#F5F5F1] mb-2 leading-snug">
              Looking for a specific piece?
            </h3>
            <p className="text-[12px] text-neutral-500 mb-4 leading-relaxed">
              Send a reference, photo, or budget. We check available batches.
            </p>
            <button
              onClick={() => navigate('/request')}
              className="w-full bg-[#161616] border border-[#1A1A1A] text-[#F5F5F1] text-[13px] font-semibold py-3 rounded-xl active:scale-[0.97] hover:border-[#C5A059]/40 transition-all duration-150"
            >
              Submit Request
            </button>
          </div>
        </section>
      </Page>
    </AppShell>
  );
}
