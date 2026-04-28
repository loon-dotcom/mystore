import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { db } from '../lib/supabase';
import type { Product, ProductBadge, ProductCategory } from '../types';
import ProductCard from '../components/products/ProductCard';
import { ProductCardSkeleton } from '../components/ui/Skeleton';
import Header from '../components/layout/Header';
import PageContainer from '../components/layout/PageContainer';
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
  const [activeCategory, setActiveCategory] = useState<ProductCategory | null>(null);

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

  return (
    <div className="flex flex-col min-h-screen">
      <Header title="Drops" />

      {/* Search */}
      <div className="px-4 py-3 bg-vault-bg sticky top-[52px] z-20 border-b border-neutral-800/40">
        <div className="relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search items..."
            className="w-full bg-neutral-900 border border-neutral-800 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-neutral-600 focus:outline-none focus:border-neutral-700"
          />
        </div>
      </div>

      {/* Badge filter */}
      <div className="px-4 pt-3 overflow-x-auto">
        <div className="flex gap-2 pb-1 w-max">
          {BADGES.map((badge) => (
            <button
              key={badge}
              onClick={() => setActiveBadge(activeBadge === badge ? null : badge)}
              className={classNames(
                'shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors',
                activeBadge === badge
                  ? 'bg-white text-black border-white'
                  : 'bg-transparent text-neutral-400 border-neutral-800 hover:border-neutral-600',
              )}
            >
              {badge}
            </button>
          ))}
        </div>
      </div>

      {/* Category filter */}
      <div className="px-4 pt-2 overflow-x-auto">
        <div className="flex gap-2 pb-1 w-max">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(activeCategory === cat ? null : cat)}
              className={classNames(
                'shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors',
                activeCategory === cat
                  ? 'bg-white text-black border-white'
                  : 'bg-transparent text-neutral-400 border-neutral-800',
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <PageContainer className="pt-3 px-4">
        {/* Results count + clear */}
        {!isLoading && (
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs text-neutral-500">
              {filtered.length} {filtered.length === 1 ? 'item' : 'items'}
            </p>
            {hasFilters && (
              <button onClick={clearFilters} className="text-xs text-white font-semibold">
                Clear filters
              </button>
            )}
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div className="grid grid-cols-2 gap-3">
            {filtered.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <p className="text-neutral-500 text-sm mb-2">No items match your filters.</p>
            {hasFilters && (
              <button onClick={clearFilters} className="text-xs text-white font-semibold">
                Clear filters
              </button>
            )}
          </div>
        )}
      </PageContainer>
    </div>
  );
}
