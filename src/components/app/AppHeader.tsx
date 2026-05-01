import { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { classNames } from '../../utils/formatters';
import logoSrc from '../../assets/logo.svg';

interface AppHeaderProps {
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
  right?: ReactNode;
  className?: string;
  transparent?: boolean;
  showLogo?: boolean;
  truncate?: boolean;
}

export default function AppHeader({
  title,
  showBack,
  onBack,
  right,
  className,
  transparent,
  showLogo = true,
  truncate = true,
}: AppHeaderProps) {
  const navigate = useNavigate();
  const handleBack = () => (onBack ? onBack() : navigate(-1));

  return (
    <header
      className={classNames(
        'sticky top-0 z-30 flex items-center gap-2 px-3 h-[52px] shrink-0',
        transparent ? 'bg-transparent' : 'bg-vault-bg/95 backdrop-blur-md border-b border-[#1A1A1A]',
        className,
      )}
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      {showBack ? (
        <button
          onClick={handleBack}
          className="w-9 h-9 flex items-center justify-center rounded-full bg-[#111111] border border-[#1A1A1A] text-neutral-300 hover:text-white active:scale-[0.94] transition-transform shrink-0"
          aria-label="Back"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      ) : null}

      {showLogo && (
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 shrink-0 active:scale-[0.96] transition-transform"
          aria-label="Atelier Paralel"
        >
          <img
            src={logoSrc}
            alt="AP"
            width={22}
            height={19}
            style={{ filter: 'brightness(0) invert(1)' }}
          />
          {!title && (
            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-[0.22em]">
              Atelier Paralel
            </span>
          )}
        </button>
      )}

      {title && (
        <h1
          className={classNames(
            'flex-1 text-[13px] font-semibold text-[#F5F5F1] tracking-wide text-center',
            truncate && 'truncate',
          )}
        >
          {title}
        </h1>
      )}
      {!title && <div className="flex-1" />}

      {right ? <div className="shrink-0 flex items-center gap-1">{right}</div> : <div className="w-9 shrink-0" />}
    </header>
  );
}
