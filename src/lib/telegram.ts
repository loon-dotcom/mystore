import type { TelegramWebApp, TelegramUser } from '../types';

export function getTg(): TelegramWebApp | null {
  return window?.Telegram?.WebApp ?? null;
}

export function getTelegramUser(): TelegramUser | null {
  return getTg()?.initDataUnsafe?.user ?? null;
}

export function getTelegramId(): string | null {
  const user = getTelegramUser();
  return user ? String(user.id) : null;
}

export function getStartParam(): string | null {
  return getTg()?.initDataUnsafe?.start_param ?? null;
}

export function initApp(): void {
  const tg = getTg();
  if (!tg) return;
  tg.ready();
  tg.expand();
}

export function haptic(type: 'light' | 'medium' | 'heavy' | 'success' | 'error' | 'warning' | 'selection' = 'light'): void {
  const tg = getTg();
  if (!tg) return;
  if (type === 'selection') {
    tg.HapticFeedback.selectionChanged();
  } else if (type === 'success' || type === 'error' || type === 'warning') {
    tg.HapticFeedback.notificationOccurred(type);
  } else {
    tg.HapticFeedback.impactOccurred(type);
  }
}

export function openTelegramLink(handle: string): void {
  const tg = getTg();
  if (tg) {
    tg.openLink(`https://t.me/${handle}`);
  } else {
    window.open(`https://t.me/${handle}`, '_blank');
  }
}

export function getDisplayName(user: TelegramUser): string {
  const parts = [user.first_name, user.last_name].filter(Boolean);
  return parts.join(' ') || user.username || `User ${user.id}`;
}

// Validate initData server-side by sending to our API
export async function validateInitData(): Promise<boolean> {
  const tg = getTg();
  if (!tg?.initData) return false;
  try {
    const res = await fetch('/api/validate-init', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initData: tg.initData }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
