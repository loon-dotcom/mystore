# Private Vault — Setup Guide

## What was built

A full-stack Telegram Mini App storefront with:

- **Customer storefront**: Home, Drops (catalog), Product Detail, Sourcing Request, FAQ, Profile, Order Flow, Order Detail
- **Admin dashboard**: Product management (CRUD + image upload), Order management (status + QC photos + tracking), Sourcing requests, FAQ manager, Admin logs
- **Backend**: Vercel serverless API routes for Telegram notifications and initData validation
- **Database**: Supabase (PostgreSQL) with Row Level Security
- **Storage**: Supabase Storage for product images, QC photos, payment screenshots

---

## 1. Supabase setup

### Create project
1. Go to https://app.supabase.com and create a new project
2. Save your Project URL and anon key (Settings > API)

### Run migrations
In Supabase SQL Editor, run these files in order:
1. `supabase/schema.sql` — creates all tables + seeds default data
2. `supabase/rls.sql` — enables Row Level Security + storage policies

### Create Storage buckets
Go to Storage > New Bucket and create these buckets:

| Bucket name           | Public |
|-----------------------|--------|
| products              | Yes    |
| qc-images             | Yes    |
| payment-screenshots   | Yes    |
| sourcing              | Yes    |

### Update payment method wallet addresses
After running the schema, go to the `payment_methods` table and update the `wallet_address` fields with your actual crypto addresses.

---

## 2. Environment variables

### Create `.env` file (for local dev)
```bash
cp .env.example .env
```

Fill in your values:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key

VITE_TELEGRAM_BOT_USERNAME=YourBotUsername
VITE_ADMIN_TELEGRAM_ID=123456789
VITE_SUPPORT_TELEGRAM_HANDLE=yoursupporthandle
VITE_DEFAULT_CURRENCY=USD
```

`VITE_ADMIN_TELEGRAM_ID` is your personal Telegram user ID (not the bot ID).
To find it: message @userinfobot on Telegram.

### Server-side env vars (Vercel/Netlify — NOT prefixed with VITE_)
```env
TELEGRAM_BOT_TOKEN=your-bot-token-from-botfather
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
ADMIN_TELEGRAM_ID=123456789
```

---

## 3. Install and run locally

```bash
cd ~/Desktop/mystore
npm install
npm run dev
```

The app runs at http://localhost:3000

> **Note**: Telegram WebApp features (user identity, haptics) require running inside Telegram.
> For local testing, you can use ngrok to expose your local server.

---

## 4. Deploy to Vercel (recommended)

```bash
npm install -g vercel
vercel login
vercel
```

Or connect your GitHub repo at https://vercel.com/new

Set all environment variables in: Vercel Dashboard > Project > Settings > Environment Variables

After deploying, your app URL will look like `https://your-app.vercel.app`

---

## 5. Deploy to Netlify (alternative)

```bash
npm install -g netlify-cli
netlify login
netlify deploy --build
netlify deploy --build --prod
```

Or connect your GitHub repo at https://app.netlify.com

---

## 6. Connect to Telegram Bot

### Create a bot (if you haven't)
1. Message @BotFather on Telegram
2. Send `/newbot` and follow prompts
3. Save the bot token

### Set up the Mini App
1. Message @BotFather
2. `/mybots` > select your bot
3. `Bot Settings` > `Menu Button` > `Configure Menu Button`
4. Button text: `Open Store`
5. URL: your deployed app URL

### Set up Deep Linking (optional)
Your app supports these start parameters:
- `product_[slug]` — opens a specific product
- `request` — opens sourcing request form
- `order_[orderId]` — opens a specific order

Example deep link:
```
https://t.me/YourBotUsername/app?startapp=product_leather-shoulder-bag
```

---

## 7. First admin setup

After deploying:
1. Open your Mini App in Telegram
2. Your Telegram ID (set in `VITE_ADMIN_TELEGRAM_ID`) gives you admin access
3. You will see an "Admin" button in the bottom nav above the Profile tab
4. Go to Admin > Products > Add your first product

### Adding more admins
Insert rows into the `admin_users` table in Supabase, OR add comma-separated IDs to `VITE_ADMIN_TELEGRAM_ID`:
```env
VITE_ADMIN_TELEGRAM_ID=123456789,987654321
```

---

## 8. Test checklist

### Customer flow
- [ ] Open Mini App in Telegram
- [ ] Home page loads with trust block
- [ ] Drops page shows product grid
- [ ] Search and filter work
- [ ] Open product detail page
- [ ] Select product options
- [ ] Click Order — enters order flow
- [ ] Fill in customer details
- [ ] Select payment method
- [ ] Confirm order — order is created
- [ ] Upload payment screenshot
- [ ] View order in Profile > Orders
- [ ] Submit sourcing request
- [ ] FAQ page loads with accordion
- [ ] Support button opens Telegram

### Admin flow
- [ ] Admin button visible in bottom nav
- [ ] Admin Dashboard shows stats
- [ ] Add new product with images
- [ ] Edit product — changes save
- [ ] Hide/show product
- [ ] Delete product
- [ ] View all orders
- [ ] Open order detail
- [ ] Update order status
- [ ] Upload QC photos to order
- [ ] Add tracking number
- [ ] Telegram notification sent to user on status change
- [ ] View sourcing requests
- [ ] Set quoted price and change status
- [ ] Add and edit FAQ items
- [ ] Admin logs record actions

---

## 9. Architecture notes

### Security model (v1)
- Products and FAQs are publicly readable (anon key)
- Orders and sourcing requests: anon key INSERT, open SELECT (filtered client-side)
- Admin mutations: anon key with client-side ID check
- Notifications: server-side Vercel function (bot token never exposed)
- initData validation: server-side in `/api/validate-init`

### To harden for production
1. Route all admin mutations through `/api/admin/*` Vercel functions with server-side initData validation
2. Use the Supabase service role key only in Vercel functions
3. Add stricter RLS: users can only SELECT their own orders (requires Supabase Auth or custom JWT)
4. Add rate limiting on order creation
5. Restrict Storage uploads to authenticated users

### File structure
```
src/
  components/
    ui/          Button, Input, Select, Badge, Skeleton, Toast, Modal, ImageUpload
    layout/      BottomNav, Header, PageContainer
    products/    ProductCard, ProductGallery
  hooks/         useTelegram, useAdmin, useToast
  lib/           supabase, telegram
  pages/
    admin/       Dashboard, Products, ProductForm, Orders, OrderDetail, Sourcing, FAQ, Logs
    Home, Drops, ProductDetail, RequestSourcing, FAQ, Profile, OrderDetail, OrderFlow
  store/         Zustand global state
  types/         TypeScript types
  utils/         formatters, imageUtils
api/
  notify.ts      Telegram notification handler
  validate-init.ts  Telegram initData validation
supabase/
  schema.sql     Full database schema + seed data
  rls.sql        Row Level Security policies + storage policies
```
