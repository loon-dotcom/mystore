import { useEffect, useMemo } from 'react';
import { getTg, getTelegramUser, getTelegramId, initApp } from '../lib/telegram';
import type { TelegramUser, TelegramWebApp } from '../types';

export interface UseTelegramReturn {
  tg: TelegramWebApp | null;
  user: TelegramUser | null;
  telegramId: string | null;
  isReady: boolean;
}

export function useTelegram(): UseTelegramReturn {
  const tg = useMemo(() => getTg(), []);
  const user = useMemo(() => getTelegramUser(), []);
  const telegramId = useMemo(() => getTelegramId(), []);

  useEffect(() => {
    initApp();
  }, []);

  return {
    tg,
    user,
    telegramId,
    isReady: !!tg,
  };
}
