import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { db } from '../lib/supabase';
import { openTelegramLink, haptic, getTelegramId } from '../lib/telegram';
import type { Product } from '../types';
import { formatPrice } from '../utils/formatters';
import ProductGallery from '../components/products/ProductGallery';
import { ProductBadgeChip, StatusText } from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { PageSkeleton } from '../components/ui/Skeleton';
import Header from '../components/layout/Header';
import PageContainer from '../components/layout/PageContainer';

const SUPPORT_HANDLE = import.meta.env.VITE_SUPPORT_TELEGRAM_HANDLE || 'Nishishei1';

const HOW_IT_WORKS = [
  'Place your request or order.',
  'We confirm availability and details on Telegram.',
  'QC photos are sent before dispatch when available.',
  'After confirmation, the parcel is shipped with tracking.',
];

const TRUST_STRIP = [
  { label: 'QC on request' },
  { label: 'Tracked shipping' },
  { label: 'Telegram support' },
  { label: 'Secure confirmation' },
];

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

  async function handleAskQuestion() {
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

  return (
    <div className="flex flex-col min-h-screen">
      <Header title={product.name} showBack />
      <PageContainer>
        {/* Gallery */}
        <ProductGallery images={product.image_urls} name={product.name} />

        <div className="px-4 pt-4 pb-6 space-y-5">
          {/* Header info */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              {product.badge && <ProductBadgeChip badge={product.badge} />}
              {product.status && <StatusText status={product.status} />}
            </div>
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
            <p className="text-xs text-neutral-600 leading-relaxed">
              QC available before dispatch on request. Final confirmation happens via Telegram.
            </p>
            {product.short_description && (
              <p className="text-sm text-neutral-400 leading-relaxed">{product.short_description}</p>
            )}
          </div>

          {/* Trust strip */}
          <div className="flex gap-2 flex-wrap">
            {TRUST_STRIP.map((t) => (
              <span
                key={t.label}
                className="text-xs bg-neutral-800 text-neutral-400 border border-neutral-700 px-2.5 py-1 rounded-full font-semibold"
              >
                {t.label}
              </span>
            ))}
            {product.qc_available && (
              <span className="text-xs bg-purple-400/10 text-purple-300 border border-purple-400/20 px-2.5 py-1 rounded-full font-semibold">
                QC Available
              </span>
            )}
            {product.shipping_estimate && (
              <span className="text-xs bg-neutral-800 text-neutral-300 border border-neutral-700 px-2.5 py-1 rounded-full font-semibold">
                Ships: {product.shipping_estimate}
              </span>
            )}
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

          {/* Description */}
          {product.description && (
            <div>
              <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide mb-2">Details</p>
              <p className="text-sm text-neutral-300 leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            </div>
          )}

          {/* Bullet points */}
          {product.bullet_points?.length > 0 && (
            <div>
              <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide mb-2">What you get</p>
              <ul className="space-y-1.5">
                {product.bullet_points.map((point, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-neutral-300">
                    <span className="text-emerald-400 mt-0.5 shrink-0">✓</span>
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Included items */}
          {product.included_items?.length > 0 && (
            <div>
              <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide mb-2">Included</p>
              <ul className="space-y-1.5">
                {product.included_items.map((item, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-neutral-300">
                    <span className="text-neutral-500 mt-0.5 shrink-0">•</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* How it works */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4">
            <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide mb-3">How it works</p>
            <div className="space-y-2">
              {HOW_IT_WORKS.map((step, i) => (
                <div key={i} className="flex gap-3 text-sm text-neutral-400">
                  <span className="text-neutral-600 shrink-0 font-semibold">{i + 1}.</span>
                  {step}
                </div>
              ))}
            </div>
          </div>

          {/* Shipping */}
          {product.shipping_estimate && (
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4">
              <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide mb-1">Shipping estimate</p>
              <p className="text-sm text-neutral-300">{product.shipping_estimate}</p>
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

          {/* Ask before ordering CTA */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 text-center">
            <p className="text-sm font-semibold text-white mb-1">Need help or want to confirm details first?</p>
            <p className="text-xs text-neutral-500 mb-3">Chat with us before placing your order.</p>
            <button
              onClick={() => openTelegramLink(SUPPORT_HANDLE)}
              className="w-full bg-neutral-800 border border-neutral-700 text-white text-sm font-semibold py-2.5 rounded-xl active:bg-neutral-700 transition-colors"
            >
              Open Telegram
            </button>
          </div>

          {/* Actions */}
          <div className="space-y-2 pt-2">
            <Button
              fullWidth
              size="lg"
              disabled={!allOptionsSelected}
              onClick={() => {
                haptic('medium');
                navigate(`/order-flow/${product.id}`, { state: { selectedOptions } });
              }}
            >
              {product.price === null ? 'Request quote' : 'Start Order'}
            </Button>
            {!allOptionsSelected && product.options.length > 0 && (
              <p className="text-xs text-center text-neutral-500">Select all options to continue</p>
            )}
            <Button
              fullWidth
              variant="secondary"
              onClick={handleAskQuestion}
            >
              Ask a Question
            </Button>
            {product.qc_available && (
              <Button
                fullWidth
                variant="ghost"
                onClick={() => openTelegramLink(SUPPORT_HANDLE)}
              >
                Request QC photos
              </Button>
            )}
          </div>
        </div>
      </PageContainer>
    </div>
  );
}
