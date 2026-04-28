import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { db, supabase, STORAGE_BUCKETS } from '../lib/supabase';
import { getTelegramId, getTelegramUser, openTelegramLink } from '../lib/telegram';

const SUPPORT_HANDLE = import.meta.env.VITE_SUPPORT_TELEGRAM_HANDLE || 'Nishishei1';
import { compressImage, validateImageFile } from '../utils/imageUtils';
import { useToast } from '../hooks/useToast';
import Header from '../components/layout/Header';
import PageContainer from '../components/layout/PageContainer';
import Button from '../components/ui/Button';
import { Input, Textarea } from '../components/ui/Input';
import { Select } from '../components/ui/Select';

interface FormData {
  product_reference: string;
  image_url: string;
  target_budget: string;
  currency: string;
  preferred_quality_level: string;
  country: string;
  notes: string;
}

const QUALITY_OPTIONS = [
  { value: '', label: 'Select quality tier' },
  { value: 'Standard', label: 'Standard' },
  { value: 'Premium', label: 'Premium' },
  { value: 'Top Tier', label: 'Top Tier' },
  { value: 'Any', label: 'No preference' },
];

const CURRENCY_OPTIONS = [
  { value: 'USD', label: 'USD' },
  { value: 'EUR', label: 'EUR' },
  { value: 'GBP', label: 'GBP' },
];

export default function RequestSourcing() {
  const toast = useToast();
  const telegramId = getTelegramId();
  const user = getTelegramUser();
  const [submitted, setSubmitted] = useState(false);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ defaultValues: { currency: 'USD' } });

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const validationError = validateImageFile(file);
    if (validationError) { toast.error(validationError); return; }

    setUploading(true);
    try {
      const blob = file.size > 500 * 1024 ? await compressImage(file) : file;
      const path = `sourcing/${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`;
      const { error } = await supabase.storage.from(STORAGE_BUCKETS.sourcing).upload(path, blob, {
        contentType: 'image/jpeg',
        upsert: true,
      });
      if (error) throw error;
      const { data } = supabase.storage.from(STORAGE_BUCKETS.sourcing).getPublicUrl(path);
      setUploadedImageUrl(data.publicUrl);
      toast.success('Photo uploaded');
    } catch {
      toast.error('Upload failed. Try again.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function onSubmit(values: FormData) {
    if (!telegramId) {
      toast.error('Could not identify your Telegram account. Open this app through Telegram.');
      return;
    }

    const { error } = await db.sourcing().insert({
      telegram_id: telegramId,
      product_reference: values.product_reference,
      image_url: values.image_url || null,
      uploaded_image_url: uploadedImageUrl,
      target_budget: values.target_budget ? parseFloat(values.target_budget) : null,
      currency: values.currency,
      preferred_quality_level: values.preferred_quality_level || null,
      country: values.country,
      notes: values.notes || null,
      status: 'New',
    });

    if (error) {
      toast.error('Failed to submit. Please try again.');
      return;
    }

    // Notify admin (fire and forget)
    fetch('/api/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'new_sourcing_request',
        telegramId,
        username: user?.username ?? '',
        reference: values.product_reference,
        budget: values.target_budget ? `${values.target_budget} ${values.currency}` : 'Not specified',
        country: values.country,
      }),
    }).catch(() => {});

    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div className="flex flex-col min-h-screen">
        <Header title="Request Sourcing" showBack />
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center max-w-xs">
            <div className="w-16 h-16 rounded-full bg-emerald-400/10 border border-emerald-400/20 flex items-center justify-center mx-auto mb-5">
              <svg className="w-8 h-8 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-white mb-2">Request received</h2>
            <p className="text-sm text-neutral-400 leading-relaxed mb-6">
              We will review availability and reply through Telegram.
            </p>
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4">
              <p className="text-xs text-neutral-500 mb-3">Want to send extra photos or details?</p>
              <button
                onClick={() => openTelegramLink(SUPPORT_HANDLE)}
                className="w-full bg-white text-black text-sm font-bold py-2.5 rounded-xl active:bg-neutral-200 transition-colors"
              >
                Chat on Telegram
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Header title="Request Sourcing" showBack />
      <PageContainer>
        <form onSubmit={handleSubmit(onSubmit)} className="px-4 py-4 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-white mb-1">Request Sourcing</h2>
            <p className="text-sm text-neutral-400 leading-relaxed">
              Send a reference, photo, or budget. We check availability and reply through Telegram.
            </p>
          </div>
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 text-xs text-neutral-500 leading-relaxed">
            More detail helps us check faster. Include size, color, or any specifics.
          </div>

          <Input
            label="Item reference or description *"
            placeholder="e.g. Small black shoulder bag, vintage style"
            error={errors.product_reference?.message}
            {...register('product_reference', { required: 'Required' })}
          />

          <Input
            label="Reference image URL (optional)"
            placeholder="https://..."
            {...register('image_url')}
          />

          {/* Image upload */}
          <div className="space-y-1.5">
            <p className="text-sm font-medium text-neutral-300">Or upload a photo (optional)</p>
            <label className="flex items-center gap-3 bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-3 cursor-pointer">
              {uploading ? (
                <span className="text-xs text-neutral-500">Uploading...</span>
              ) : uploadedImageUrl ? (
                <>
                  <img src={uploadedImageUrl} alt="" className="w-10 h-10 rounded-lg object-cover" />
                  <span className="text-xs text-emerald-400 font-semibold">Photo uploaded</span>
                </>
              ) : (
                <>
                  <svg className="w-5 h-5 text-neutral-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                  </svg>
                  <span className="text-xs text-neutral-500">Tap to upload photo</span>
                </>
              )}
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
          </div>

          <div className="flex gap-3">
            <div className="flex-1">
              <Input
                label="Target budget (optional)"
                placeholder="150"
                type="number"
                min="0"
                {...register('target_budget')}
              />
            </div>
            <div className="w-24">
              <Select
                label="Currency"
                options={CURRENCY_OPTIONS}
                {...register('currency')}
              />
            </div>
          </div>

          <Select
            label="Preferred quality tier"
            options={QUALITY_OPTIONS}
            {...register('preferred_quality_level')}
          />

          <Input
            label="Your country *"
            placeholder="e.g. France"
            error={errors.country?.message}
            {...register('country', { required: 'Required' })}
          />

          <Textarea
            label="Additional notes (optional)"
            placeholder="Color preference, size, specific details..."
            rows={4}
            {...register('notes')}
          />

          <Button
            type="submit"
            fullWidth
            loading={isSubmitting}
            size="lg"
          >
            Send sourcing request
          </Button>
        </form>
      </PageContainer>
    </div>
  );
}
