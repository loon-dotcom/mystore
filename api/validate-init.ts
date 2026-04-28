import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'crypto';

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;

function validateTelegramData(initData: string): boolean {
  if (!BOT_TOKEN) return false;
  try {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    if (!hash) return false;
    params.delete('hash');

    const dataCheckString = [...params.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join('\n');

    const secretKey = crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
    const computedHash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

    // Check hash matches and data is not older than 24 hours
    const authDate = parseInt(params.get('auth_date') ?? '0', 10);
    const isRecent = Date.now() / 1000 - authDate < 86400;

    return computedHash === hash && isRecent;
  } catch {
    return false;
  }
}

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { initData } = req.body as { initData?: string };
  if (!initData) return res.status(400).json({ error: 'Missing initData' });

  const valid = validateTelegramData(initData);
  if (valid) {
    return res.status(200).json({ ok: true });
  } else {
    return res.status(401).json({ error: 'Invalid initData' });
  }
}
