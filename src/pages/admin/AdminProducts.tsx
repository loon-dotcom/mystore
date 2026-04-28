import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { db } from '../../lib/supabase';
import { useToast } from '../../hooks/useToast';
import type { Product } from '../../types';
import { formatPrice } from '../../utils/formatters';
import { ProductBadgeChip } from '../../components/ui/Badge';
import Header from '../../components/layout/Header';
import PageContainer from '../../components/layout/PageContainer';
import Button from '../../components/ui/Button';
import { classNames } from '../../utils/formatters';

export default function AdminProducts() {
  const navigate = useNavigate();
  const toast = useToast();
  const qc = useQueryClient();
  const [filter, setFilter] = useState<'all' | 'visible' | 'hidden'>('all');

  const { data: products, isLoading } = useQuery({
    queryKey: ['admin-products'],
    queryFn: async () => {
      const { data, error } = await db.products().select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as Product[];
    },
  });

  async function toggleVisibility(product: Product) {
    const { error } = await db.products().update({ is_visible: !product.is_visible }).eq('id', product.id);
    if (error) { toast.error('Update failed'); return; }
    qc.invalidateQueries({ queryKey: ['admin-products'] });
    toast.success(product.is_visible ? 'Product hidden' : 'Product visible');
  }

  async function deleteProduct(product: Product) {
    if (!confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    const { error } = await db.products().delete().eq('id', product.id);
    if (error) { toast.error('Delete failed'); return; }
    qc.invalidateQueries({ queryKey: ['admin-products'] });
    toast.success('Product deleted');
  }

  const filtered = (products ?? []).filter((p) => {
    if (filter === 'visible') return p.is_visible;
    if (filter === 'hidden') return !p.is_visible;
    return true;
  });

  return (
    <div className="flex flex-col min-h-screen">
      <Header
        title="Products"
        showBack
        right={
          <Button size="sm" onClick={() => navigate('/admin/products/new')}>
            + Add
          </Button>
        }
      />

      {/* Filter tabs */}
      <div className="flex gap-2 px-4 py-3 border-b border-neutral-800/40">
        {(['all', 'visible', 'hidden'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={classNames(
              'px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors capitalize',
              filter === f
                ? 'bg-white text-black border-white'
                : 'bg-transparent text-neutral-400 border-neutral-800',
            )}
          >
            {f}
          </button>
        ))}
      </div>

      <PageContainer>
        {isLoading ? (
          <div className="p-4 text-center text-neutral-500 text-sm">Loading...</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-neutral-500 text-sm mb-4">No products.</p>
            <Button onClick={() => navigate('/admin/products/new')}>Add first product</Button>
          </div>
        ) : (
          <div className="p-4 space-y-3">
            {filtered.map((product) => (
              <div
                key={product.id}
                className={classNames(
                  'bg-neutral-900 border rounded-2xl overflow-hidden',
                  product.is_visible ? 'border-neutral-800' : 'border-neutral-800/40 opacity-60',
                )}
              >
                <div className="flex gap-3 p-3">
                  {product.image_urls?.[0] ? (
                    <img
                      src={product.image_urls[0]}
                      alt=""
                      className="w-14 h-14 rounded-xl object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-neutral-800 shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-2">
                      <p className="text-sm font-bold text-white flex-1 line-clamp-1">{product.name}</p>
                      {!product.is_visible && (
                        <span className="text-[10px] text-neutral-600 font-bold shrink-0">HIDDEN</span>
                      )}
                    </div>
                    {product.badge && <ProductBadgeChip badge={product.badge} className="mt-0.5" />}
                    <p className="text-sm font-bold text-white mt-1">
                      {formatPrice(product.price, product.currency)}
                    </p>
                    <p className="text-xs text-neutral-600 mt-0.5">{product.category}</p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex border-t border-neutral-800 divide-x divide-neutral-800">
                  <button
                    onClick={() => navigate(`/admin/products/${product.id}/edit`)}
                    className="flex-1 py-2.5 text-xs font-semibold text-neutral-300 hover:text-white hover:bg-neutral-800 transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => toggleVisibility(product)}
                    className="flex-1 py-2.5 text-xs font-semibold text-neutral-300 hover:text-white hover:bg-neutral-800 transition-colors"
                  >
                    {product.is_visible ? 'Hide' : 'Show'}
                  </button>
                  <button
                    onClick={() => navigate(`/drops/${product.slug}`)}
                    className="flex-1 py-2.5 text-xs font-semibold text-neutral-300 hover:text-white hover:bg-neutral-800 transition-colors"
                  >
                    Preview
                  </button>
                  <button
                    onClick={() => deleteProduct(product)}
                    className="flex-1 py-2.5 text-xs font-semibold text-red-500 hover:bg-neutral-800 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </PageContainer>
    </div>
  );
}
