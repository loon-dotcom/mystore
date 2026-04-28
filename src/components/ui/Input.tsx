import { type InputHTMLAttributes, type TextareaHTMLAttributes, forwardRef } from 'react';
import { classNames } from '../../utils/formatters';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, className, ...props }, ref) => (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label className="text-sm font-medium text-neutral-300">{label}</label>
      )}
      <input
        ref={ref}
        className={classNames(
          'w-full bg-neutral-900 border rounded-xl px-4 py-3 text-white placeholder-neutral-600',
          'transition-colors duration-150 focus:ring-1',
          error
            ? 'border-red-500/50 focus:border-red-400 focus:ring-red-400/20'
            : 'border-neutral-800 focus:border-neutral-600 focus:ring-neutral-600/20',
          className,
        )}
        {...props}
      />
      {error && <p className="text-xs text-red-400">{error}</p>}
      {hint && !error && <p className="text-xs text-neutral-500">{hint}</p>}
    </div>
  ),
);
Input.displayName = 'Input';

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, className, ...props }, ref) => (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label className="text-sm font-medium text-neutral-300">{label}</label>
      )}
      <textarea
        ref={ref}
        className={classNames(
          'w-full bg-neutral-900 border rounded-xl px-4 py-3 text-white placeholder-neutral-600 resize-none',
          'transition-colors duration-150 focus:ring-1',
          error
            ? 'border-red-500/50 focus:border-red-400 focus:ring-red-400/20'
            : 'border-neutral-800 focus:border-neutral-600 focus:ring-neutral-600/20',
          className,
        )}
        {...props}
      />
      {error && <p className="text-xs text-red-400">{error}</p>}
      {hint && !error && <p className="text-xs text-neutral-500">{hint}</p>}
    </div>
  ),
);
Textarea.displayName = 'Textarea';
