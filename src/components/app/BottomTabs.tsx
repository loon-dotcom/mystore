import { NavLink, useLocation } from 'react-router-dom';
import { useAdmin } from '../../hooks/useAdmin';
import { classNames } from '../../utils/formatters';

const TABS = [
  {
    to: '/',
    label: 'Home',
    icon: (
      <svg className="w-[22px] h-[22px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l9-9 9 9M5 10v10a1 1 0 001 1h3v-6h6v6h3a1 1 0 001-1V10" />
      </svg>
    ),
  },
  {
    to: '/drops',
    label: 'Drops',
    icon: (
      <svg className="w-[22px] h-[22px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
      </svg>
    ),
  },
  {
    to: '/request',
    label: 'Request',
    icon: (
      <svg className="w-[22px] h-[22px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
    ),
  },
  {
    to: '/profile',
    label: 'Profile',
    icon: (
      <svg className="w-[22px] h-[22px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
      </svg>
    ),
  },
];

export default function BottomTabs() {
  const location = useLocation();
  const { isAdmin } = useAdmin();

  const hidden = ['/order-flow', '/admin'];
  if (hidden.some((r) => location.pathname.startsWith(r))) return null;

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 bg-vault-bg/95 backdrop-blur-md border-t border-[#1A1A1A]"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="flex items-center justify-around px-2 pt-1.5 pb-1.5">
        {TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.to === '/'}
            className={({ isActive }) =>
              classNames(
                'relative flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl transition-colors min-w-[56px]',
                isActive ? 'text-[#C5A059]' : 'text-neutral-600 hover:text-neutral-400',
              )
            }
          >
            {({ isActive }) => (
              <>
                <span className={classNames('transition-transform duration-200', isActive ? 'scale-110' : '')}>
                  {tab.icon}
                </span>
                <span className="text-[10px] font-medium tracking-wide">{tab.label}</span>
                {isActive && (
                  <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#C5A059]" />
                )}
              </>
            )}
          </NavLink>
        ))}
      </div>

      {isAdmin && (
        <div className="absolute -top-7 right-3">
          <NavLink
            to="/admin"
            className={({ isActive }) =>
              classNames(
                'flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold transition-colors opacity-50 hover:opacity-100',
                isActive
                  ? 'bg-[#C5A059]/15 text-[#C5A059] border border-[#C5A059]/30 opacity-100'
                  : 'bg-[#111111] text-neutral-500 border border-[#1A1A1A]',
              )
            }
          >
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317a1 1 0 011.35 0l.86.78a1 1 0 00.85.24l1.16-.18a1 1 0 011.13.83l.18 1.16a1 1 0 00.59.74l1.06.49a1 1 0 01.5 1.31l-.49 1.06a1 1 0 000 .85l.49 1.06a1 1 0 01-.5 1.31l-1.06.49a1 1 0 00-.59.74l-.18 1.16a1 1 0 01-1.13.83l-1.16-.18a1 1 0 00-.85.24l-.86.78a1 1 0 01-1.35 0l-.86-.78a1 1 0 00-.85-.24l-1.16.18a1 1 0 01-1.13-.83l-.18-1.16a1 1 0 00-.59-.74l-1.06-.49a1 1 0 01-.5-1.31l.49-1.06a1 1 0 000-.85l-.49-1.06a1 1 0 01.5-1.31l1.06-.49a1 1 0 00.59-.74l.18-1.16a1 1 0 011.13-.83l1.16.18a1 1 0 00.85-.24l.86-.78z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            Admin
          </NavLink>
        </div>
      )}
    </nav>
  );
}
