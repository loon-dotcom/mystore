import { type SelectHTMLAttributes, forwardRef } from 'react';
import { classNames } from '../../utils/formatters';
import type { SelectOption } from '../../types';

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: SelectOption[];
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, options, placeholder, className, ...props }, ref) => (
    <div className="flex flex-col gap-1.5">
      {label && <label className="text-sm font-medium text-neutral-300">{label}</label>}
      <div className="relative">
        <select
          ref={ref}
          className={classNames(
            'w-full bg-neutral-900 border rounded-xl px-4 py-3 text-white appearance-none',
            'transition-colors duration-150 focus:ring-1',
            error
              ? 'border-red-500/50 focus:border-red-400 focus:ring-red-400/20'
              : 'border-neutral-800 focus:border-neutral-600 focus:ring-neutral-600/20',
            className,
          )}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  ),
);
Select.displayName = 'Select';
