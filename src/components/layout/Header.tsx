import { useNavigate } from 'react-router-dom';
import { classNames } from '../../utils/formatters';
import logoSrc from '../../assets/logo.svg';

interface HeaderProps {
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
  right?: React.ReactNode;
  className?: string;
  transparent?: boolean;
  showLogo?: boolean;
}

export default function Header({
  title,
  showBack,
  onBack,
  right,
  className,
  transparent,
  showLogo = true,
}: HeaderProps) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (onBack) onBack();
    else navigate(-1);
  };

  return (
    <header
      className={classNames(
        'sticky top-0 z-30 flex items-center gap-3 px-4 py-3 min-h-[52px]',
        transparent ? '' : 'bg-vault-bg/95 glass border-b border-neutral-800/60',
        className,
      )}
    >
      {showBack ? (
        <button
          onClick={handleBack}
          className="w-8 h-8 flex items-center justify-center rounded-full bg-neutral-900 text-neutral-300 hover:text-white transition-colors shrink-0 border border-[#1A1A1A] active:scale-[0.94]"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      ) : showLogo ? (
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 shrink-0 active:scale-[0.96] transition-transform"
        >
          <img
            src={logoSrc}
            alt="AP"
            width={22}
            height={19}
            style={{ filter: 'brightness(0) invert(1)' }}
          />
          <span className="text-[9px] font-bold text-neutral-500 uppercase tracking-[0.22em] hidden sm:inline">
            Atelier Paralel
          </span>
        </button>
      ) : null}

      {title ? (
        <h1 className="flex-1 text-[13px] font-semibold text-[#F5F5F1] truncate tracking-wide text-center">
          {title}
        </h1>
      ) : (
        <div className="flex-1" />
      )}

      {right ? <div className="shrink-0">{right}</div> : <div className="w-8 shrink-0" />}
    </header>
  );
}
