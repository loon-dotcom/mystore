import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { db } from '../lib/supabase';
import { openTelegramLink, haptic, getTelegramId } from '../lib/telegram';
import type { Product } from '../types';
import { formatPrice } from '../utils/formatters';
import ProductGallery from '../components/products/ProductGallery';
import { ProductBadgeChip, StatusText } from '../components/ui/Badge';
import { PageSkeleton } from '../components/ui/Skeleton';
import Header from '../components/layout/Header';
import PageContainer from '../components/layout/PageContainer';

const SUPPORT_HANDLE = import.meta.env.VITE_SUPPORT_TELEGRAM_HANDLE || 'Nishishei1';

function batchStatusLabel(status: string | null | undefined): string {
  if (status === 'Ready to ship') return 'Dispatch line open';
  if (status === 'Batch available') return 'Batch status: Active';
  if (status === 'Stock limited') return 'Limited capacity';
  if (status === 'Restock not guaranteed') return 'Batch status: Active';
  return 'Batch status: Active';
}

export default function ProductDetail() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const telegramId = getTelegramId();
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});

  const { data: product, isLoading, error } = useQuery({
    queryKey: ['product', slug],
    queryFn: async () => {
      const { data, error } = await db
        .products()
        .select('*')
        .eq('slug', slug)
        .eq('is_visible', true)
        .single();
      if (error) throw error;
      return data as Product;
    },
    enabled: !!slug,
  });

  const { data: questions } = useQuery({
    queryKey: ['product-questions', product?.id],
    queryFn: async () => {
      const { data } = await db
        .productQuestions()
        .select('*')
        .eq('product_id', product!.id)
        .eq('is_visible', true)
        .order('created_at', { ascending: true });
      return data ?? [];
    },
    enabled: !!product?.id,
  });

  async function handleAsk() {
    haptic('medium');
    if (!telegramId) {
      openTelegramLink(SUPPORT_HANDLE);
      return;
    }
    await db.sourcing().insert({
      telegram_id: telegramId,
      product_reference: `Question about: ${product?.name}`,
      status: 'New',
      country: '',
      currency: 'USD',
    });
    openTelegramLink(SUPPORT_HANDLE);
  }

  if (isLoading) return <PageSkeleton />;
  if (error || !product) {
    return (
      <div className="flex flex-col min-h-screen">
        <Header title="Product" showBack />
        <div className="flex-1 flex items-center justify-center p-6 text-center">
          <div>
            <p className="text-neutral-400 mb-4">Product not found.</p>
            <button onClick={() => navigate('/drops')} className="text-white font-semibold text-sm">
              Back to drops
            </button>
          </div>
        </div>
      </div>
    );
  }

  const allOptionsSelected =
    product.options.length === 0 ||
    product.options.every((opt) => selectedOptions[opt.name]);

  const hasBatchNotes =
    (product.bullet_points?.length > 0) || (product.included_items?.length > 0);

  return (
    <div className="flex flex-col min-h-screen">
      <Header title={product.name} showBack />

      <PageContainer>
        {/* Gallery with live status overlay */}
        <ProductGallery
          images={product.image_urls}
          name={product.name}
          statusLabel={batchStatusLabel(product.status)}
        />

        {/* Main content — extra bottom padding clears the sticky CTA */}
        <div className="px-4 pt-4 pb-52 space-y-5">

          {/* Badge + status row */}
          <div className="flex items-center gap-2 flex-wrap">
            {product.badge && <ProductBadgeChip badge={product.badge} />}
            {product.status && <StatusText status={product.status} />}
          </div>

          {/* Title + price */}
          <div className="space-y-1.5">
            <h1 className="text-xl font-extrabold text-white leading-tight">{product.name}</h1>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-white">
                {formatPrice(product.price, product.currency)}
              </span>
              {product.old_price && (
                <span className="text-sm text-neutral-600 line-through">
                  {formatPrice(product.old_price, product.currency)}
                </span>
              )}
            </div>
            {/* QC mention #1 — one short line */}
            <p className="text-xs text-neutral-600 leading-relaxed">
              QC photos may be shared before dispatch when available.
            </p>
          </div>

          {/* Short description */}
          {product.short_description && (
            <p className="text-sm text-neutral-400 leading-relaxed">{product.short_description}</p>
          )}

          {/* Trust chips — exactly 3, no duplicates */}
          <div className="flex gap-2 flex-wrap">
            <span className="text-xs bg-violet-400/10 text-violet-300 border border-violet-400/20 px-2.5 py-1 rounded-full font-semibold">
              QC on request
            </span>
            <span className="text-xs bg-neutral-800 text-neutral-400 border border-neutral-700 px-2.5 py-1 rounded-full font-semibold">
              Tracked shipping
            </span>
            <span className="text-xs bg-neutral-800 text-neutral-400 border border-neutral-700 px-2.5 py-1 rounded-full font-semibold">
              Direct support
            </span>
          </div>

          {/* Product options */}
          {product.options.length > 0 && (
            <div className="space-y-3">
              {product.options.map((opt) => (
                <div key={opt.name}>
                  <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide mb-2">{opt.name}</p>
                  <div className="flex gap-2 flex-wrap">
                    {opt.values.map((val) => (
                      <button
                        key={val}
                        onClick={() => {
                          haptic('selection');
                          setSelectedOptions((prev) => ({ ...prev, [opt.name]: val }));
                        }}
                        className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                          selectedOptions[opt.name] === val
                            ? 'bg-white text-black border-white'
                            : 'bg-neutral-900 text-neutral-300 border-neutral-700'
                        }`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Batch Notes */}
          {hasBatchNotes && (
            <div>
              <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide mb-2.5">Batch Notes</p>
              <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 space-y-3">
                {product.bullet_points?.length > 0 && (
                  <ul className="space-y-1.5">
                    {product.bullet_points.map((point, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-neutral-300">
                        <span className="text-violet-400 mt-0.5 shrink-0">·</span>
                        {point}
                      </li>
                    ))}
                  </ul>
                )}
                {product.included_items?.length > 0 && (
                  <div>
                    {product.bullet_points?.length > 0 && (
                      <p className="text-xs font-semibold text-neutral-600 uppercase tracking-wide mb-1.5 pt-1">Included</p>
                    )}
                    <ul className="space-y-1.5">
                      {product.included_items.map((item, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-neutral-400">
                          <span className="text-neutral-600 mt-0.5 shrink-0">•</span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {product.image_urls?.length > 1 && (
                  <button
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    className="text-xs text-violet-400 font-semibold pt-1"
                  >
                    View reference QC images above
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Full description */}
          {product.description && (
            <div>
              <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide mb-2">Details</p>
              <p className="text-sm text-neutral-300 leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            </div>
          )}

          {/* How it works — compact, QC mention #2 */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4">
            <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide mb-2.5">How it works</p>
            <div className="space-y-1.5">
              {[
                'Place your request or order.',
                'We confirm details on Telegram.',
                'QC photos may be shared before dispatch when available.',
                'Parcel ships with tracking after confirmation.',
              ].map((step, i) => (
                <div key={i} className="flex gap-2.5 text-sm text-neutral-400">
                  <span className="text-neutral-600 shrink-0 font-semibold tabular-nums">{i + 1}.</span>
                  {step}
                </div>
              ))}
            </div>
          </div>

          {/* Shipping estimate */}
          {product.shipping_estimate && (
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-3.5 flex items-center gap-3">
              <span className="text-xs text-neutral-500 font-bold uppercase tracking-wide shrink-0">Ships</span>
              <span className="text-sm text-neutral-300">{product.shipping_estimate}</span>
            </div>
          )}

          {/* Q&A */}
          {questions && questions.length > 0 && (
            <div>
              <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide mb-2">Common questions</p>
              <div className="space-y-2">
                {questions.map((q: { id: string; question: string; answer: string }) => (
                  <div key={q.id} className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4">
                    <p className="text-sm font-semibold text-white mb-1">{q.question}</p>
                    <p className="text-sm text-neutral-400 leading-relaxed">{q.answer}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </PageContainer>

      {/* Sticky bottom CTA — sits above bottom nav */}
      <div
        className="fixed left-0 right-0 z-30 px-4 py-3 bg-neutral-950/95 border-t border-neutral-800/60 backdrop-blur-sm"
        style={{ bottom: 'calc(env(safe-area-inset-bottom) + 64px)' }}
      >
        <p className="text-[10px] font-semibold text-neutral-600 uppercase tracking-wider mb-2 text-center">
          Daily intake: limited capacity today
        </p>
        <div className="flex gap-2.5">
          <button
            disabled={!allOptionsSelected}
            onClick={() => {
              haptic('medium');
              navigate(`/order-flow/${product.id}`, { state: { selectedOptions } });
            }}
            className="flex-1 bg-white text-black text-sm font-bold py-3 rounded-xl active:bg-neutral-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {product.price === null ? 'Request quote' : 'Start Order'}
          </button>
          <button
            onClick={handleAsk}
            className="w-24 bg-neutral-800 border border-neutral-700 text-white text-sm font-semibold py-3 rounded-xl active:bg-neutral-700 transition-colors"
          >
            Ask
          </button>
        </div>
        {!allOptionsSelected && product.options.length > 0 && (
          <p className="text-[10px] text-center text-neutral-600 mt-1.5">Select all options to continue</p>
        )}
      </div>
    </div>
  );
}
