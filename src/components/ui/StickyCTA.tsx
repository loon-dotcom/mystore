import { ReactNode } from 'react';
import { classNames } from '../../utils/formatters';

interface StickyCTAProps {
  caption?: string;
  primary: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
  };
  secondary?: {
    label: string;
    onClick: () => void;
  };
  hint?: string;
  liftedAboveTabs?: boolean; // true when bottom tabs are visible (default true)
  children?: ReactNode;
}

export default function StickyCTA({
  caption,
  primary,
  secondary,
  hint,
  liftedAboveTabs = true,
  children,
}: StickyCTAProps) {
  const bottom = liftedAboveTabs
    ? 'calc(env(safe-area-inset-bottom) + 64px)'
    : 'env(safe-area-inset-bottom)';

  return (
    <div
      className="fixed left-0 right-0 z-30 px-4 py-3 bg-vault-bg/95 border-t border-[#1A1A1A] backdrop-blur-md"
      style={{ bottom }}
    >
      {caption && (
        <p className="text-[10px] font-semibold text-neutral-500 uppercase tracking-[0.18em] mb-2 text-center">
          {caption}
        </p>
      )}
      <div className="flex gap-2.5">
        <button
          onClick={primary.onClick}
          disabled={primary.disabled}
          className={classNames(
            'flex-1 bg-[#F5F5F1] text-black text-sm font-bold py-3.5 rounded-xl',
            'transition-all duration-150 active:scale-[0.98] hover:bg-white',
            'hover:shadow-[0_0_0_1px_rgba(197,160,89,0.5)]',
            'disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:shadow-none',
          )}
        >
          {primary.label}
        </button>
        {secondary && (
          <button
            onClick={secondary.onClick}
            className="px-5 bg-[#111111] border border-[#1A1A1A] text-[#F5F5F1] text-sm font-semibold py-3.5 rounded-xl active:scale-[0.98] hover:border-[#C5A059]/40 transition-all duration-150"
          >
            {secondary.label}
          </button>
        )}
      </div>
      {hint && <p className="text-[10px] text-center text-neutral-600 mt-1.5">{hint}</p>}
      {children}
    </div>
  );
}
