import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { db } from '../lib/supabase';
import type { Product, ProductBadge, ProductCategory } from '../types';
import AppShell from '../components/app/AppShell';
import AppHeader from '../components/app/AppHeader';
import Page from '../components/app/Page';
import ProductGrid from '../components/products/ProductGrid';
import CategoryRail, { CategoryItem } from '../components/ui/CategoryRail';
import { classNames } from '../utils/formatters';

const BADGES: ProductBadge[] = [
  'New Drop',
  'Best Seller',
  'Private Batch',
  'Ready to Ship',
  'Sourced on Request',
  'QC Available',
];

const CATEGORIES: ProductCategory[] = [
  'Bags',
  'Accessories',
  'Leather Goods',
  'Digital',
  'Vintage',
  'Apparel',
  'Other',
];

export default function Drops() {
  const [search, setSearch] = useState('');
  const [activeBadge, setActiveBadge] = useState<ProductBadge | null>(null);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const { data: products, isLoading } = useQuery({
    queryKey: ['products', 'all'],
    queryFn: async () => {
      const { data, error } = await db
        .products()
        .select('*')
        .eq('is_visible', true)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as Product[];
    },
    staleTime: 60_000,
  });

  const filtered = useMemo(() => {
    if (!products) return [];
    return products.filter((p) => {
      const q = search.toLowerCase();
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.short_description?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q);
      const matchBadge = !activeBadge || p.badge === activeBadge;
      const matchCategory = !activeCategory || p.category === activeCategory;
      return matchSearch && matchBadge && matchCategory;
    });
  }, [products, search, activeBadge, activeCategory]);

  const hasFilters = !!activeBadge || !!activeCategory || !!search;

  function clearFilters() {
    setSearch('');
    setActiveBadge(null);
    setActiveCategory(null);
  }

  const categoryItems: CategoryItem[] = CATEGORIES.map((c) => ({ key: c, label: c }));

  return (
    <AppShell>
      <AppHeader title="Drops" />
      <Page noPadding>
        {/* Search */}
        <div className="px-4 pt-3 pb-2">
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search items..."
              className="w-full bg-[#111111] border border-[#1A1A1A] rounded-xl pl-9 pr-4 py-2.5 text-[13px] text-white placeholder-neutral-600 focus:outline-none focus:border-[#C5A059]/40 transition-colors"
            />
          </div>
        </div>

        {/* Categories */}
        <div className="px-4 pt-1 pb-2">
          <CategoryRail items={categoryItems} active={activeCategory} onSelect={setActiveCategory} />
        </div>

        {/* Badge filter — secondary */}
        <div className="px-4 pb-3 overflow-x-auto scrollbar-none">
          <div className="flex gap-1.5 w-max">
            {BADGES.map((badge) => (
              <button
                key={badge}
                onClick={() => setActiveBadge(activeBadge === badge ? null : badge)}
                className={classNames(
                  'shrink-0 px-3 h-7 rounded-full text-[10.5px] font-semibold border transition-all duration-150 active:scale-[0.97]',
                  activeBadge === badge
                    ? 'bg-[#C5A059]/12 text-[#C5A059] border-[#C5A059]/40'
                    : 'bg-transparent text-neutral-500 border-[#1A1A1A] hover:border-neutral-700 hover:text-neutral-300',
                )}
              >
                {badge}
              </button>
            ))}
          </div>
        </div>

        <div className="px-4">
          {!isLoading && (
            <div className="flex items-center justify-between mb-3">
              <p className="text-[11px] text-neutral-500">
                {filtered.length} {filtered.length === 1 ? 'item' : 'items'}
              </p>
              {hasFilters && (
                <button onClick={clearFilters} className="text-[11px] text-[#C5A059] font-semibold">
                  Clear filters
                </button>
              )}
            </div>
          )}

          <ProductGrid
            products={filtered}
            loading={isLoading}
            skeletonCount={8}
            emptyState={
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <p className="text-neutral-500 text-[13px] mb-2">No items match your filters.</p>
                {hasFilters && (
                  <button onClick={clearFilters} className="text-[11px] text-[#C5A059] font-semibold">
                    Clear filters
                  </button>
                )}
              </div>
            }
          />
        </div>
      </Page>
    </AppShell>
  );
}
