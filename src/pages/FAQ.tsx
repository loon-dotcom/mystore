import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { db } from '../lib/supabase';
import { openTelegramLink } from '../lib/telegram';
import type { FaqItem } from '../types';
import Header from '../components/layout/Header';
import PageContainer from '../components/layout/PageContainer';
import { Skeleton } from '../components/ui/Skeleton';
import { classNames } from '../utils/formatters';

const FALLBACK_FAQ: Omit<FaqItem, 'id' | 'created_at' | 'updated_at'>[] = [
  {
    category: 'Ordering',
    question: 'How does ordering work?',
    answer: 'Browse the catalog, select a product, and click Order. Fill in your details, choose a payment method, and confirm. You will receive an order ID and payment instructions directly in the app.',
    sort_order: 1,
    is_visible: true,
  },
  {
    category: 'Ordering',
    question: 'What payment methods are accepted?',
    answer: 'We accept USDT (TRC20 and ERC20), TON, Wise transfers, bank transfers, and Revolut where available. Payment is confirmed manually after you upload a screenshot.',
    sort_order: 2,
    is_visible: true,
  },
  {
    category: 'Quality',
    question: 'Can I see QC photos before paying?',
    answer: 'Yes. For in-stock items, QC photos are available on request before payment. For sourced items, we send photos once the item is sourced and inspected.',
    sort_order: 3,
    is_visible: true,
  },
  {
    category: 'Shipping',
    question: 'How long does delivery take?',
    answer: 'Delivery times vary by country. Estimated times are shown on each product page. Most orders ship within 5 to 10 business days after payment confirmation.',
    sort_order: 4,
    is_visible: true,
  },
  {
    category: 'Shipping',
    question: 'Do you provide tracking?',
    answer: 'Yes. All orders include a tracking number sent to you via Telegram once the item ships.',
    sort_order: 5,
    is_visible: true,
  },
  {
    category: 'Customs',
    question: 'Who is responsible for customs and import fees?',
    answer: 'The buyer is responsible for any customs duties, import taxes, or local fees at destination. We ship discreetly where possible, but we cannot guarantee customs clearance.',
    sort_order: 6,
    is_visible: true,
  },
  {
    category: 'Sourcing',
    question: 'Can you source a specific item I do not see listed?',
    answer: 'Yes. Use the Request tab to submit a sourcing request with a reference, photo, or budget. We will review and send a quote via Telegram within 24 to 48 hours.',
    sort_order: 7,
    is_visible: true,
  },
  {
    category: 'Issues',
    question: 'What if my order has an issue?',
    answer: 'Contact support directly on Telegram with your order number, photos, and a description of the issue. We handle each case individually.',
    sort_order: 8,
    is_visible: true,
  },
];

function groupByCategory(items: Omit<FaqItem, 'id' | 'created_at' | 'updated_at'>[]) {
  const groups: Record<string, typeof items> = {};
  for (const item of items) {
    if (!groups[item.category]) groups[item.category] = [];
    groups[item.category].push(item);
  }
  return groups;
}

function FaqAccordion({ item }: { item: { question: string; answer: string } }) {
  const [open, setOpen] = useState(false);
  return (
    <button
      onClick={() => setOpen(!open)}
      className="w-full text-left bg-neutral-900 border border-neutral-800 rounded-2xl p-4 transition-colors"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-semibold text-white">{item.question}</span>
        <svg
          className={classNames('w-4 h-4 text-neutral-500 shrink-0 transition-transform', open ? 'rotate-180' : '')}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>
      {open && (
        <p className="mt-3 text-sm text-neutral-400 leading-relaxed border-t border-neutral-800 pt-3">
          {item.answer}
        </p>
      )}
    </button>
  );
}

export default function FAQ() {
  const support = import.meta.env.VITE_SUPPORT_TELEGRAM_HANDLE;

  const { data: faqData, isLoading } = useQuery({
    queryKey: ['faq'],
    queryFn: async () => {
      const { data, error } = await db
        .faq()
        .select('*')
        .eq('is_visible', true)
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return (data ?? []) as FaqItem[];
    },
    staleTime: 300_000,
  });

  const items = faqData?.length ? faqData : FALLBACK_FAQ;
  const groups = groupByCategory(items);

  return (
    <div className="flex flex-col min-h-screen">
      <Header title="FAQ" />
      <PageContainer>
        <div className="px-4 py-4 space-y-6">
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : (
            Object.entries(groups).map(([category, groupItems]) => (
              <div key={category}>
                <p className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-2">
                  {category}
                </p>
                <div className="space-y-2">
                  {groupItems.map((item, i) => (
                    <FaqAccordion key={i} item={item} />
                  ))}
                </div>
              </div>
            ))
          )}

          {/* Support CTA */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 text-center">
            <p className="text-sm font-bold text-white mb-1">Still have a question?</p>
            <p className="text-xs text-neutral-500 mb-4">We reply on Telegram, usually within a few hours.</p>
            <button
              onClick={() => openTelegramLink(support)}
              className="bg-white text-black text-sm font-bold px-6 py-2.5 rounded-xl active:bg-neutral-200 transition-colors"
            >
              Contact support
            </button>
          </div>
        </div>
      </PageContainer>
    </div>
  );
}
