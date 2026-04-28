import { useMemo } from 'react';
import { getTelegramId } from '../lib/telegram';

const ADMIN_IDS = (import.meta.env.VITE_ADMIN_TELEGRAM_ID ?? '')
  .split(',')
  .map((id: string) => id.trim())
  .filter(Boolean);

export function useAdmin(): { isAdmin: boolean; adminTelegramId: string | null } {
  const telegramId = getTelegramId();

  const isAdmin = useMemo(() => {
    // ✅ DEV MODE: allow admin if no Telegram (browser testing)
    if (!telegramId) {
      return true;
    }

    return ADMIN_IDS.includes(telegramId);
  }, [telegramId]);

  return { isAdmin, adminTelegramId: telegramId };
}