import { useStore } from '../../store';
import { classNames } from '../../utils/formatters';

export function Toaster() {
  const toasts = useStore((s) => s.toasts);
  const removeToast = useStore((s) => s.removeToast);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 left-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          onClick={() => removeToast(toast.id)}
          className={classNames(
            'flex items-start gap-3 px-4 py-3 rounded-2xl border shadow-lg pointer-events-auto cursor-pointer animate-slide-up',
            toast.type === 'success' &&
              'bg-emerald-950/90 border-emerald-800/50 text-emerald-300',
            toast.type === 'error' &&
              'bg-red-950/90 border-red-800/50 text-red-300',
            toast.type === 'info' &&
              'bg-neutral-900/95 border-neutral-700/50 text-neutral-200',
          )}
        >
          <span className="text-lg leading-none mt-0.5">
            {toast.type === 'success' ? '✓' : toast.type === 'error' ? '!' : 'i'}
          </span>
          <p className="text-sm font-medium flex-1">{toast.message}</p>
        </div>
      ))}
    </div>
  );
}
