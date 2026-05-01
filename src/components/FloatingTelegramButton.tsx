import { openTelegramLink } from '../lib/telegram';

const SUPPORT_HANDLE = import.meta.env.VITE_SUPPORT_TELEGRAM_HANDLE || 'Nishishei1';

export default function FloatingTelegramButton() {
  if (window.Telegram?.WebApp) return null;

  return (
    <button
      onClick={() => openTelegramLink(SUPPORT_HANDLE)}
      className="fixed right-4 z-50 w-13 h-13 flex items-center justify-center rounded-full transition-transform active:scale-95"
      style={{
        bottom: 'calc(env(safe-area-inset-bottom) + 80px)',
        width: 52,
        height: 52,
        background: '#111111',
        border: '1px solid rgba(255,255,255,0.1)',
        boxShadow: '0 4px 24px rgba(0,0,0,0.4)',
      }}
      aria-label="Contact on Telegram"
    >
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path
          d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8l-1.7 8.02c-.12.56-.46.7-.94.43l-2.6-1.92-1.26 1.21c-.14.14-.26.26-.53.26l.19-2.67 4.9-4.43c.21-.19-.05-.29-.33-.1l-6.06 3.82-2.6-.81c-.57-.18-.58-.57.12-.84l10.14-3.91c.47-.17.88.11.72.84z"
          fill="#d4d4c8"
        />
      </svg>
    </button>
  );
}
