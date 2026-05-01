import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { db } from '../lib/supabase';
import { openTelegramLink, haptic, getTelegramId } from '../lib/telegram';
import type { Product } from '../types';
import { formatPrice, classNames } from '../utils/formatters';
import ProductGallery from '../components/products/ProductGallery';
import { ProductBadgeChip } from '../components/ui/Badge';
import { PageSkeleton } from '../components/ui/Skeleton';
import AppShell from '../components/app/AppShell';
import AppHeader from '../components/app/AppHeader';
import Page from '../components/app/Page';
import StickyCTA from '../components/ui/StickyCTA';

const SUPPORT_HANDLE = import.meta.env.VITE_SUPPORT_TELEGRAM_HANDLE || 'Nishishei1';

function batchStatusLabel(status: string | null | undefined): string {
  if (status === 'Ready to ship') return 'Dispatch line open';
  if (status === 'Batch available') return 'Batch active';
  if (status === 'Stock limited') return 'Limited capacity';
  if (status === 'Restock not guaranteed') return 'Batch active';
  return 'Batch active';
}

const TRUST_ITEMS = [
  { label: 'QC checked' },
  { label: 'Tracked shipping' },
  { label: 'Direct support' },
];

export default function ProductDetail() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const telegramId = getTelegramId();
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [openSection, setOpenSection] = useState<string | null>('overview');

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
      <AppShell>
        <AppHeader title="Product" showBack />
        <Page>
          <div className="flex-1 flex items-center justify-center py-20 text-center">
            <div>
              <p className="text-neutral-400 mb-4">Product not found.</p>
              <button onClick={() => navigate('/drops')} className="text-[#C5A059] font-semibold text-sm">
                Back to drops
              </button>
            </div>
          </div>
        </Page>
      </AppShell>
    );
  }

  const allOptionsSelected =
    product.options.length === 0 ||
    product.options.every((opt) => selectedOptions[opt.name]);

  const sections = [
    {
      key: 'overview',
      label: 'Overview',
      content: (
        <div className="space-y-3">
          {product.short_description && (
            <p className="text-[13.5px] text-neutral-300 leading-relaxed">{product.short_description}</p>
          )}
          {product.description && (
            <p className="text-[13.5px] text-neutral-400 leading-relaxed whitespace-pre-line">
              {product.description}
            </p>
          )}
        </div>
      ),
      hide: !product.short_description && !product.description,
    },
    {
      key: 'batch',
      label: 'Batch details',
      content: (
        <div className="space-y-3">
          {product.bullet_points?.length > 0 && (
            <ul className="space-y-1.5">
              {product.bullet_points.map((point, i) => (
                <li key={i} className="flex items-start gap-2 text-[13px] text-neutral-300">
                  <span className="text-[#C5A059] mt-1 shrink-0">·</span>
                  {point}
                </li>
              ))}
            </ul>
          )}
          {product.included_items?.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold text-neutral-600 uppercase tracking-wide mb-1.5">Included</p>
              <ul className="space-y-1.5">
                {product.included_items.map((item, i) => (
                  <li key={i} className="flex items-start gap-2 text-[13px] text-neutral-400">
                    <span className="text-neutral-600 mt-0.5 shrink-0">•</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ),
      hide: !product.bullet_points?.length && !product.included_items?.length,
    },
    {
      key: 'how',
      label: 'How it works',
      content: (
        <ol className="space-y-2">
          {[
            'Place your request or order.',
            'We confirm details on Telegram.',
            'QC photos may be shared before dispatch when available.',
            'Parcel ships with tracking after confirmation.',
          ].map((step, i) => (
            <li key={i} className="flex gap-3 text-[13px] text-neutral-400">
              <span className="text-[#C5A059] shrink-0 font-semibold tabular-nums w-4">{i + 1}</span>
              <span className="leading-relaxed">{step}</span>
            </li>
          ))}
        </ol>
      ),
    },
    {
      key: 'shipping',
      label: 'Shipping',
      content: (
        <div className="space-y-2 text-[13px] text-neutral-400">
          <p>{product.shipping_estimate || 'Tracked shipping. Lead time confirmed before dispatch.'}</p>
          <p className="text-[12px] text-neutral-600">Customs and duties may apply depending on destination.</p>
        </div>
      ),
    },
  ];

  return (
    <AppShell>
      <AppHeader showBack title={product.name} />
      <Page noPadding bottomGutter={170}>
        <ProductGallery
          images={product.image_urls}
          name={product.name}
          statusLabel={batchStatusLabel(product.status)}
        />

        <div className="px-4 pt-4 space-y-4">
          {/* Title + price */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              {product.badge && <ProductBadgeChip badge={product.badge} />}
            </div>
            <h1 className="text-[20px] font-extrabold text-[#F5F5F1] leading-tight">{product.name}</h1>
            <div className="flex items-baseline gap-2">
              <span className="text-[24px] font-extrabold text-[#F5F5F1] tabular-nums">
                {formatPrice(product.price, product.currency)}
              </span>
              {product.old_price && (
                <span className="text-[13px] text-neutral-600 line-through tabular-nums">
                  {formatPrice(product.old_price, product.currency)}
                </span>
              )}
            </div>
          </div>

          {/* Trust row */}
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 py-2 border-y border-[#1A1A1A]">
            {TRUST_ITEMS.map((t) => (
              <div key={t.label} className="flex items-center gap-1.5 text-[11px] text-neutral-400">
                <svg className="w-3.5 h-3.5 text-[#C5A059] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
                <span className="font-medium">{t.label}</span>
              </div>
            ))}
          </div>

          {/* Options */}
          {product.options.length > 0 && (
            <div className="space-y-3">
              {product.options.map((opt) => (
                <div key={opt.name}>
                  <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.18em] mb-2">{opt.name}</p>
                  <div className="flex gap-2 flex-wrap">
                    {opt.values.map((val) => {
                      const active = selectedOptions[opt.name] === val;
                      return (
                        <button
                          key={val}
                          onClick={() => {
                            haptic('selection');
                            setSelectedOptions((prev) => ({ ...prev, [opt.name]: val }));
                          }}
                          className={classNames(
                            'px-4 py-2 rounded-xl text-[13px] font-semibold border transition-all duration-150 active:scale-[0.97]',
                            active
                              ? 'bg-[#C5A059]/10 text-[#C5A059] border-[#C5A059]/50'
                              : 'bg-[#111111] text-neutral-300 border-[#1A1A1A] hover:border-neutral-700',
                          )}
                        >
                          {val}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Accordion sections */}
          <div className="border-t border-[#1A1A1A]">
            {sections.filter((s) => !s.hide).map((s) => {
              const open = openSection === s.key;
              return (
                <div key={s.key} className="border-b border-[#1A1A1A]">
                  <button
                    onClick={() => setOpenSection(open ? null : s.key)}
                    className="w-full flex items-center justify-between py-3.5 text-left"
                  >
                    <span className="text-[13px] font-semibold text-[#F5F5F1] tracking-wide">{s.label}</span>
                    <svg
                      className={classNames(
                        'w-4 h-4 text-neutral-500 transition-transform duration-200',
                        open ? 'rotate-180' : '',
                      )}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  <div
                    className={classNames(
                      'grid transition-[grid-template-rows] duration-300 ease-out',
                      open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
                    )}
                  >
                    <div className="overflow-hidden">
                      <div className="pb-4">{s.content}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Q&A */}
          {questions && questions.length > 0 && (
            <div className="pt-2">
              <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-[0.18em] mb-2.5">Common questions</p>
              <div className="space-y-2">
                {questions.map((q: { id: string; question: string; answer: string }) => (
                  <div key={q.id} className="bg-[#111111] border border-[#1A1A1A] rounded-2xl p-4">
                    <p className="text-[13px] font-semibold text-[#F5F5F1] mb-1">{q.question}</p>
                    <p className="text-[13px] text-neutral-400 leading-relaxed">{q.answer}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </Page>

      <StickyCTA
        caption="Limited batch · QC before dispatch"
        primary={{
          label: product.price === null ? 'Request quote' : 'Start Order',
          disabled: !allOptionsSelected,
          onClick: () => {
            haptic('medium');
            navigate(`/order-flow/${product.id}`, { state: { selectedOptions } });
          },
        }}
        secondary={{ label: 'Ask', onClick: handleAsk }}
        hint={!allOptionsSelected && product.options.length > 0 ? 'Select all options to continue' : undefined}
      />
    </AppShell>
  );
}
