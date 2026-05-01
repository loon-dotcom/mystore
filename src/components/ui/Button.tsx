import { type ButtonHTMLAttributes, type ReactNode } from 'react';
import { classNames } from '../../utils/formatters';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
}

const variantClasses: Record<Variant, string> = {
  primary:
    'bg-white text-black font-semibold hover:bg-neutral-200 active:bg-neutral-300 disabled:bg-neutral-600 disabled:text-neutral-400',
  secondary:
    'bg-neutral-900 text-white border border-neutral-800 hover:bg-neutral-800 active:bg-neutral-700',
  ghost:
    'bg-transparent text-neutral-300 hover:text-white hover:bg-neutral-800 active:bg-neutral-700',
  danger:
    'bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 active:bg-red-500/30',
};

const sizeClasses: Record<Size, string> = {
  sm: 'px-3 py-2 text-sm rounded-xl min-h-[36px]',
  md: 'px-4 py-3 text-[15px] rounded-2xl min-h-[46px]',
  lg: 'px-5 py-4 text-base rounded-2xl min-h-[52px]',
};

export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  disabled,
  children,
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={classNames(
        'flex items-center justify-center gap-2 transition-all duration-150 select-none',
        variantClasses[variant],
        sizeClasses[size],
        fullWidth ? 'w-full' : '',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        className,
      )}
      {...props}
    >
      {loading ? (
        <>
          <Spinner />
          <span>{typeof children === 'string' ? children : 'Loading...'}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}

function Spinner() {
  return (
    <svg
      className="animate-spin h-4 w-4"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  );
}
