import { useState, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { db, supabase, STORAGE_BUCKETS } from '../lib/supabase';
import { getTelegramId, getTelegramUser, haptic, openTelegramLink } from '../lib/telegram';
import type { Product, PaymentMethod } from '../types';

const SUPPORT_HANDLE = import.meta.env.VITE_SUPPORT_TELEGRAM_HANDLE || 'Nishishei1';
import { formatPrice, generateOrderNumber } from '../utils/formatters';
import { compressImage, validateImageFile } from '../utils/imageUtils';
import { useToast } from '../hooks/useToast';
import Button from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import Header from '../components/layout/Header';
import PageContainer from '../components/layout/PageContainer';
import { classNames } from '../utils/formatters';

interface CustomerForm {
  customer_name: string;
  country: string;
  address: string;
  phone: string;
}

const PAYMENT_METHODS: { id: PaymentMethod; label: string; type: string; icon: string }[] = [
  { id: 'USDT TRC20', label: 'USDT (TRC20)', type: 'crypto', icon: '₮' },
  { id: 'USDT ERC20', label: 'USDT (ERC20)', type: 'crypto', icon: '₮' },
  { id: 'TON', label: 'TON', type: 'crypto', icon: '◎' },
  { id: 'Wise', label: 'Wise Transfer', type: 'transfer', icon: 'W' },
  { id: 'Bank Transfer', label: 'Bank Transfer', type: 'bank', icon: '🏦' },
  { id: 'Revolut', label: 'Revolut', type: 'transfer', icon: 'R' },
];

type Step = 'details' | 'payment_method' | 'confirm' | 'success';

export default function OrderFlow() {
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const telegramId = getTelegramId() || import.meta.env.VITE_ADMIN_TELEGRAM_ID || 'dev-user';
  const tgUser = getTelegramUser();
  const fileRef = useRef<HTMLInputElement>(null);

  const locationState = location.state as { selectedOptions?: Record<string, string> } | null;
  const selectedOptions = locationState?.selectedOptions ?? {};

  const [step, setStep] = useState<Step>('details');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [customerData, setCustomerData] = useState<CustomerForm | null>(null);
  const [screenshotUrl, setScreenshotUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const { data: product } = useQuery({
    queryKey: ['product-by-id', productId],
    queryFn: async () => {
      const { data, error } = await db.products().select('*').eq('id', productId).single();
      if (error) throw error;
      return data as Product;
    },
    enabled: !!productId,
  });

  const { data: paymentConfigs } = useQuery({
    queryKey: ['payment-methods'],
    queryFn: async () => {
      const { data } = await db.paymentMethods().select('*').eq('is_enabled', true);
      return data ?? [];
    },
    staleTime: 300_000,
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
    getValues,
  } = useForm<CustomerForm>();

  function goBack() {
    const steps: Step[] = ['details', 'payment_method', 'confirm', 'success'];
    const currentIdx = steps.indexOf(step);
    if (currentIdx > 0) setStep(steps[currentIdx - 1]);
    else navigate(-1);
  }

  async function onDetailsSubmit(data: CustomerForm) {
    setCustomerData(data);
    haptic('light');
    setStep('payment_method');
  }

  async function confirmOrder() {
    if (!product || !paymentMethod || !customerData) {
      toast.error('Missing order information.');
      return;
    }
    haptic('medium');

    const number = generateOrderNumber();
    const { data, error } = await db.orders().insert({
      order_number: number,
      telegram_id: telegramId,
      telegram_username: tgUser?.username ?? '',
      product_id: product.id,
      product_snapshot: product,
      selected_options: selectedOptions,
      customer_name: customerData.customer_name,
      country: customerData.country,
      address: customerData.address,
      phone: customerData.phone,
      price: product.price ?? 0,
      currency: product.currency,
      payment_method: paymentMethod,
      payment_status: 'Pending',
      order_status: product.price === null ? 'Pending Quote' : 'Pending Payment',
    }).select('id').single();

    if (error) {
      toast.error('Failed to place order. Try again.');
      return;
    }

    setOrderId(data.id);
    setOrderNumber(number);

    fetch('/api/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'new_order',
        orderNumber: number,
        telegramId,
        username: tgUser?.username ?? '',
        product: product.name,
        price: `${product.price ?? 'TBD'} ${product.currency}`,
        paymentMethod,
        country: customerData.country,
      }),
    }).catch(() => {});

    haptic('success');
    setStep('success');
  }

  async function handleScreenshotUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !orderId) return;
    const err = validateImageFile(file);
    if (err) { toast.error(err); return; }

    setUploading(true);
    try {
      const blob = file.size > 500 * 1024 ? await compressImage(file) : file;
      const path = `${STORAGE_BUCKETS.paymentScreenshots}/${orderId}-${Date.now()}.jpg`;
      const { error } = await supabase.storage
        .from(STORAGE_BUCKETS.paymentScreenshots)
        .upload(path, blob, { contentType: 'image/jpeg', upsert: true });
      if (error) throw error;

      const { data: urlData } = supabase.storage
        .from(STORAGE_BUCKETS.paymentScreenshots)
        .getPublicUrl(path);

      await db.orders().update({
        payment_screenshot_url: urlData.publicUrl,
        payment_status: 'Screenshot Uploaded',
      }).eq('id', orderId);

      setScreenshotUrl(urlData.publicUrl);
      toast.success('Payment screenshot uploaded');

      fetch('/api/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'payment_screenshot',
          orderNumber,
          telegramId,
        }),
      }).catch(() => {});
    } catch {
      toast.error('Upload failed. Try again.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  const paymentConfig = paymentConfigs?.find(
    (p: { name: string }) => p.name === paymentMethod
  );

  if (!product) {
    return (
      <div className="flex flex-col min-h-screen">
        <Header title="Order" showBack />
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-vault-bg">
      <Header
        title={step === 'success' ? 'Order Placed' : 'Place Order'}
        showBack={step !== 'success'}
        onBack={goBack}
      />

      <PageContainer padBottom={false}>
        <div className="px-4 py-4 pb-10">
          {/* Product summary (all steps) */}
          {step !== 'success' && (
            <div className="flex gap-3 bg-neutral-900 border border-neutral-800 rounded-2xl p-3 mb-5">
              {product.image_urls?.[0] && (
                <img
                  src={product.image_urls[0]}
                  alt={product.name}
                  className="w-16 h-16 rounded-xl object-cover shrink-0"
                />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-white line-clamp-2">{product.name}</p>
                <p className="text-base font-extrabold text-white mt-0.5">
                  {formatPrice(product.price, product.currency)}
                </p>
                {Object.entries(selectedOptions).map(([k, v]) => (
                  <p key={k} className="text-xs text-neutral-500">{k}: {v}</p>
                ))}
              </div>
            </div>
          )}

          {/* Step 1: Customer details */}
          {step === 'details' && (
            <form onSubmit={handleSubmit(onDetailsSubmit)} className="space-y-4">
              <Input
                label="Full name *"
                placeholder="Your full name"
                error={errors.customer_name?.message}
                {...register('customer_name', { required: 'Required' })}
              />
              <Input
                label="Country *"
                placeholder="France"
                error={errors.country?.message}
                {...register('country', { required: 'Required' })}
              />
              <Input
                label="Shipping address *"
                placeholder="Street, city, postal code"
                error={errors.address?.message}
                {...register('address', { required: 'Required' })}
              />
              <Input
                label="Phone / WhatsApp *"
                placeholder="+33 6 00 00 00 00"
                error={errors.phone?.message}
                {...register('phone', { required: 'Required' })}
              />
              <Button type="submit" fullWidth size="lg">Continue</Button>
            </form>
          )}

          {/* Step 2: Payment method */}
          {step === 'payment_method' && (
            <div className="space-y-4">
              <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide">Select payment method</p>
              <div className="space-y-2">
                {PAYMENT_METHODS.map((pm) => (
                  <button
                    key={pm.id}
                    onClick={() => setPaymentMethod(pm.id)}
                    className={classNames(
                      'w-full flex items-center gap-3 px-4 py-3 rounded-2xl border transition-colors text-left',
                      paymentMethod === pm.id
                        ? 'bg-white/5 border-white/30'
                        : 'bg-neutral-900 border-neutral-800',
                    )}
                  >
                    <span className="w-8 h-8 rounded-full bg-neutral-800 flex items-center justify-center text-sm font-bold text-white shrink-0">
                      {pm.icon}
                    </span>
                    <span className="text-sm font-semibold text-white">{pm.label}</span>
                    {paymentMethod === pm.id && (
                      <svg className="w-4 h-4 text-white ml-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </button>
                ))}
              </div>
              <Button fullWidth size="lg" disabled={!paymentMethod} onClick={() => setStep('confirm')}>
                Continue
              </Button>
            </div>
          )}

          {/* Step 3: Confirm */}
          {step === 'confirm' && customerData && (
            <div className="space-y-4">
              <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide mb-2">Review your order</p>
<p className="text-sm text-neutral-400 mb-3">
  QC photos are sent before shipping so you can approve the item first.
</p>

              <div className="bg-neutral-900 border border-neutral-800 rounded-2xl divide-y divide-neutral-800">
                {[
                  { label: 'Product', value: product.name },
                  { label: 'Price', value: formatPrice(product.price, product.currency) },
                  { label: 'Name', value: customerData.customer_name },
                  { label: 'Country', value: customerData.country },
                  { label: 'Payment', value: paymentMethod ?? '' },
                ].map((row) => (
                  <div key={row.label} className="flex justify-between px-4 py-3">
                    <span className="text-sm text-neutral-500">{row.label}</span>
                    <span className="text-sm font-semibold text-white">{row.value}</span>
                  </div>
                ))}
              </div>

              <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 space-y-1.5">
                <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide">What happens next</p>
                {[
                  'Your order is created and assigned a unique ID.',
                  'We confirm the details and payment method.',
                  'QC photos are sent before dispatch when available.',
                  'You upload payment confirmation if required.',
                  'We dispatch and add tracking.',
                ].map((s, i) => (
                  <div key={i} className="flex gap-2 text-sm text-neutral-400">
                    <span className="text-neutral-600 shrink-0">{i + 1}.</span>
                    {s}
                  </div>
                ))}
              </div>

              {/* Telegram support CTA on confirm step */}
              <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 text-center">
                <p className="text-sm text-neutral-400 mb-3">Need help before confirming?</p>
                <button
                  onClick={() => openTelegramLink(SUPPORT_HANDLE)}
                  className="text-sm font-semibold text-white underline underline-offset-2"
                >
                  Chat with us on Telegram
                </button>
              </div>

              <Button fullWidth size="lg" onClick={confirmOrder}>
                Confirm order
              </Button>
            </div>
          )}

          {/* Step 4: Success */}
          {step === 'success' && (
            <div className="space-y-5">
              <div className="text-center py-4">
                <div className="w-16 h-16 rounded-full bg-emerald-400/10 border border-emerald-400/20 flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h2 className="text-xl font-bold text-white">Order received</h2>
                <p className="text-neutral-500 text-sm mt-1 font-mono">{orderNumber}</p>
                <p className="text-xs text-neutral-600 mt-2">
                  We will continue through Telegram if confirmation is needed.
                </p>
              </div>

              {/* Payment instructions */}
              {paymentConfig ? (
                <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 space-y-3">
                  <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide">Payment instructions</p>
                  <p className="text-sm text-neutral-300 leading-relaxed">{paymentConfig.instructions}</p>
                  {paymentConfig.wallet_address && (
                    <div className="bg-neutral-800 rounded-xl p-3">
                      <p className="text-xs text-neutral-500 mb-1">Address {paymentConfig.network && `(${paymentConfig.network} only)`}</p>
                      <button
                        onClick={() => { navigator.clipboard.writeText(paymentConfig.wallet_address); toast.success('Address copied'); }}
                        className="text-sm font-mono text-white break-all text-left"
                      >
                        {paymentConfig.wallet_address}
                      </button>
                      {paymentConfig.network && (
                        <p className="text-xs text-amber-400 mt-2 font-semibold">
                          Send only on {paymentConfig.network} network
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4">
                  <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide mb-2">Payment</p>
                  <p className="text-sm text-neutral-300">Payment details for <strong className="text-white">{paymentMethod}</strong> will be sent to you on Telegram shortly.</p>
                </div>
              )}

              {/* Screenshot upload */}
              <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 space-y-3">
                <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide">Upload payment screenshot</p>
                {screenshotUrl ? (
                  <div className="flex items-center gap-3">
                    <img src={screenshotUrl} alt="Screenshot" className="w-12 h-12 rounded-xl object-cover" />
                    <div>
                      <p className="text-sm font-semibold text-emerald-400">Screenshot received</p>
                      <p className="text-xs text-neutral-500">We will confirm your payment shortly.</p>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-sm text-neutral-400">Once you have sent payment, upload a screenshot here.</p>
                    <button
                      onClick={() => fileRef.current?.click()}
                      disabled={uploading}
                      className="w-full bg-white text-black text-sm font-bold py-3 rounded-xl active:bg-neutral-200 disabled:opacity-50 transition-colors"
                    >
                      {uploading ? 'Uploading...' : 'Upload screenshot'}
                    </button>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*"
                      onChange={handleScreenshotUpload}
                      className="hidden"
                    />
                  </>
                )}
              </div>

              {/* Navigation */}
              <div className="flex gap-3">
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={() => orderId && navigate(`/orders/${orderId}`)}
                >
                  View order
                </Button>
                <Button
                  variant="ghost"
                  fullWidth
                  onClick={() => navigate('/drops')}
                >
                  Back to drops
                </Button>
              </div>
            </div>
          )}
        </div>
      </PageContainer>
    </div>
  );
}
