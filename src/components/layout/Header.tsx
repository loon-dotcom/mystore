import { useNavigate } from 'react-router-dom';
import { classNames } from '../../utils/formatters';

interface HeaderProps {
  title: string;
  showBack?: boolean;
  onBack?: () => void;
  right?: React.ReactNode;
  className?: string;
  transparent?: boolean;
}

export default function Header({ title, showBack, onBack, right, className, transparent }: HeaderProps) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      navigate(-1);
    }
  };

  return (
    <header
      className={classNames(
        'sticky top-0 z-30 flex items-center gap-3 px-4 py-3 min-h-[52px]',
        transparent ? '' : 'bg-vault-bg/95 glass border-b border-neutral-800/60',
        className,
      )}
    >
      {showBack && (
        <button
          onClick={handleBack}
          className="w-8 h-8 flex items-center justify-center rounded-full bg-neutral-800/80 text-neutral-300 hover:text-white transition-colors shrink-0"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      )}
      <h1 className="flex-1 text-base font-bold text-white truncate">{title}</h1>
      {right && <div className="shrink-0">{right}</div>}
    </header>
  );
}
