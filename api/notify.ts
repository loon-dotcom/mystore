import type { VercelRequest, VercelResponse } from '@vercel/node';

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const ADMIN_ID = process.env.ADMIN_TELEGRAM_ID;

async function sendMessage(chatId: string, text: string): Promise<void> {
  if (!BOT_TOKEN) return;
  await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML' }),
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const body = req.body as Record<string, string>;
  const { type } = body;

  try {
    if (type === 'new_order') {
      const adminMsg = `<b>New Order</b>\n\n#${body.orderNumber}\nProduct: ${body.product}\nPrice: ${body.price}\nPayment: ${body.paymentMethod}\nCountry: ${body.country}\nTelegram: @${body.username || body.telegramId}`;
      if (ADMIN_ID) await sendMessage(ADMIN_ID, adminMsg);

      const userMsg = `<b>Order placed</b>\n\nOrder: <code>${body.orderNumber}</code>\nProduct: ${body.product}\nPrice: ${body.price}\n\nPayment instructions will follow shortly. Upload your payment screenshot in the app once sent.`;
      if (body.telegramId) await sendMessage(body.telegramId, userMsg);
    }

    if (type === 'order_status_update') {
      let userMsg = `<b>Order Update</b>\n\nOrder: <code>${body.orderNumber}</code>\nNew status: <b>${body.newStatus}</b>`;
      if (body.trackingNumber) userMsg += `\nTracking: <code>${body.trackingNumber}</code>`;
      if (body.chatId) await sendMessage(body.chatId, userMsg);
    }

    if (type === 'payment_screenshot') {
      const adminMsg = `<b>Payment Screenshot Uploaded</b>\n\nOrder: #${body.orderNumber}\nBy: @${body.telegramId}\n\nPlease verify in the admin panel.`;
      if (ADMIN_ID) await sendMessage(ADMIN_ID, adminMsg);
    }

    if (type === 'new_sourcing_request') {
      const adminMsg = `<b>New Sourcing Request</b>\n\nFrom: @${body.username || body.telegramId}\nItem: ${body.reference}\nBudget: ${body.budget}\nCountry: ${body.country}\n\nReview in the admin panel.`;
      if (ADMIN_ID) await sendMessage(ADMIN_ID, adminMsg);
    }

    if (type === 'quote_sent') {
      const userMsg = `<b>Quote ready</b>\n\nYour sourcing request for: ${body.reference}\n\nQuoted price: <b>${body.quotedPrice}</b>\n\nReply here or open the app to accept.`;
      if (body.chatId) await sendMessage(body.chatId, userMsg);
    }

    if (type === 'qc_uploaded') {
      const userMsg = `<b>QC photos uploaded</b>\n\nOrder: <code>${body.orderNumber}</code>\n\nOpen the app to review your QC photos. Reply here with any questions.`;
      if (body.chatId) await sendMessage(body.chatId, userMsg);
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Notify error:', err);
    return res.status(500).json({ error: 'Failed to send notification' });
  }
}
