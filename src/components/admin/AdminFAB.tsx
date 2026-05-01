import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAdmin } from '../../hooks/useAdmin';

const SHORTCUTS = [
  {
    label: 'Add product',
    to: '/admin/products/new',
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
      </svg>
    ),
  },
  {
    label: 'Orders',
    to: '/admin/orders',
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
      </svg>
    ),
  },
  {
    label: 'Sourcing',
    to: '/admin/sourcing',
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
    ),
  },
];

export default function AdminFAB() {
  const { isAdmin } = useAdmin();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  if (!isAdmin || location.pathname.startsWith('/admin') || location.pathname.startsWith('/order-flow')) return null;

  // On product detail page, push higher to clear sticky CTA
  const onProductPage = location.pathname.startsWith('/drops/');
  if (onProductPage) return null;

  return (
    <>
      {/* Backdrop */}
      {open && (
        <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
      )}

      <div
        className="fixed z-50 flex flex-col items-end gap-2"
        style={{ bottom: 'calc(env(safe-area-inset-bottom) + 80px)', right: '12px' }}
      >
        {/* Shortcut items */}
        {open && SHORTCUTS.map((s, i) => (
          <button
            key={s.to}
            onClick={() => { setOpen(false); navigate(s.to); }}
            className="flex items-center gap-2.5 bg-[#111111] border border-[#1A1A1A] text-[#F5F5F1] text-[12px] font-medium px-3.5 py-2 rounded-xl shadow-lg hover:border-neutral-600 transition-all duration-150 active:scale-[0.97]"
            style={{ animation: `fadeUp 0.2s ease-out ${i * 0.05}s both` }}
          >
            <span className="text-neutral-400">{s.icon}</span>
            {s.label}
          </button>
        ))}

        {/* FAB toggle */}
        <button
          onClick={() => setOpen((v) => !v)}
          className={[
            'w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200',
            'bg-[#111111] border border-[#1A1A1A] shadow-lg text-neutral-400',
            open ? 'rotate-45 border-neutral-600 text-[#F5F5F1]' : 'hover:border-neutral-600 hover:text-[#F5F5F1]',
          ].join(' ')}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 4a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
          </svg>
        </button>
      </div>
    </>
  );
}
