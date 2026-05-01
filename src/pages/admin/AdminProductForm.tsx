import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { db, supabase, STORAGE_BUCKETS } from '../../lib/supabase';
import { getTelegramId } from '../../lib/telegram';
import type { Product, ProductBadge, ProductCategory, ProductStatus, ProductOption } from '../../types';
import { slugify } from '../../utils/formatters';
import { compressImage, validateImageFile } from '../../utils/imageUtils';
import { useToast } from '../../hooks/useToast';
import Button from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import Header from '../../components/layout/Header';
import PageContainer from '../../components/layout/PageContainer';
import SortableImageGrid from '../../components/admin/SortableImageGrid';

const BADGE_OPTIONS = [
  { value: '', label: 'None' },
  ...(['New Drop', 'Best Seller', 'Private Batch', 'Ready to Ship', 'Sourced on Request', 'QC Available'] as ProductBadge[])
    .map((b) => ({ value: b, label: b })),
];

const STATUS_OPTIONS = [
  { value: '', label: 'None' },
  ...(['Stock limited', 'Batch available', 'Restock not guaranteed', 'Ready to ship', 'Quote required'] as ProductStatus[])
    .map((s) => ({ value: s, label: s })),
];

const CATEGORY_OPTIONS: { value: ProductCategory; label: ProductCategory }[] = [
  'Bags', 'Accessories', 'Leather Goods', 'Digital', 'Vintage', 'Apparel', 'Other',
].map((c) => ({ value: c as ProductCategory, label: c as ProductCategory }));

const CURRENCY_OPTIONS = ['USD', 'EUR', 'GBP', 'AUD'].map((c) => ({ value: c, label: c }));

type FormState = Omit<Product, 'id' | 'created_at' | 'updated_at'>;

const DEFAULT_FORM: FormState = {
  name: '',
  slug: '',
  category: 'Bags',
  price: null,
  old_price: null,
  currency: 'USD',
  badge: null,
  status: null,
  short_description: '',
  description: '',
  bullet_points: [],
  included_items: [],
  shipping_estimate: '',
  qc_available: true,
  image_urls: [],
  video_url: null,
  options: [],
  is_featured: false,
  is_visible: true,
};

export default function AdminProductForm() {
  const { id } = useParams<{ id: string }>();
  const isEditing = !!id && id !== 'new';
  const navigate = useNavigate();
  const toast = useToast();
  const qc = useQueryClient();
  const adminId = getTelegramId();

  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [bulletInput, setBulletInput] = useState('');
  const [includedInput, setIncludedInput] = useState('');
  const [optionNameInput, setOptionNameInput] = useState('');
  const [optionValuesInput, setOptionValuesInput] = useState('');

  const { isLoading } = useQuery({
    queryKey: ['admin-product-edit', id],
    queryFn: async () => {
      const { data, error } = await db.products().select('*').eq('id', id).single();
      if (error) throw error;
      const p = data as Product;
      setForm({
        name: p.name,
        slug: p.slug,
        category: p.category,
        price: p.price,
        old_price: p.old_price,
        currency: p.currency,
        badge: p.badge,
        status: p.status,
        short_description: p.short_description,
        description: p.description,
        bullet_points: p.bullet_points ?? [],
        included_items: p.included_items ?? [],
        shipping_estimate: p.shipping_estimate,
        qc_available: p.qc_available,
        image_urls: p.image_urls ?? [],
        video_url: p.video_url,
        options: p.options ?? [],
        is_featured: p.is_featured,
        is_visible: p.is_visible,
      });
      return p;
    },
    enabled: isEditing,
  });

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => {
      const updated = { ...f, [key]: value };
      if (key === 'name' && !isEditing) {
        updated.slug = slugify(value as string);
      }
      return updated;
    });
  }

  async function uploadImages(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setImageUploading(true);
    const added: string[] = [];
    for (const file of files) {
      const err = validateImageFile(file);
      if (err) { toast.error(`${file.name}: ${err}`); continue; }
      try {
        const blob = file.size > 500 * 1024 ? await compressImage(file) : file;
        const path = `products/${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`;
        const { error } = await supabase.storage.from(STORAGE_BUCKETS.products).upload(path, blob, {
          contentType: 'image/jpeg', upsert: true,
        });
        if (error) throw error;
        const { data: urlData } = supabase.storage.from(STORAGE_BUCKETS.products).getPublicUrl(path);
        added.push(urlData.publicUrl);
      } catch {
        toast.error(`Failed: ${file.name}`);
      }
    }
    if (added.length) {
      set('image_urls', [...form.image_urls, ...added]);
      toast.success(`${added.length} image${added.length > 1 ? 's' : ''} uploaded`);
    }
    setImageUploading(false);
    e.target.value = '';
  }

  function addBullet() {
    if (!bulletInput.trim()) return;
    set('bullet_points', [...form.bullet_points, bulletInput.trim()]);
    setBulletInput('');
  }

  function removeBullet(i: number) {
    set('bullet_points', form.bullet_points.filter((_, idx) => idx !== i));
  }

  function addIncluded() {
    if (!includedInput.trim()) return;
    set('included_items', [...form.included_items, includedInput.trim()]);
    setIncludedInput('');
  }

  function addOption() {
    if (!optionNameInput.trim() || !optionValuesInput.trim()) return;
    const values = optionValuesInput.split(',').map((v) => v.trim()).filter(Boolean);
    const opt: ProductOption = { name: optionNameInput.trim(), values };
    set('options', [...form.options, opt]);
    setOptionNameInput('');
    setOptionValuesInput('');
  }

  function removeOption(i: number) {
    set('options', form.options.filter((_, idx) => idx !== i));
  }

  async function save() {
    if (!form.name.trim() || !form.slug.trim()) {
      toast.error('Name and slug are required');
      return;
    }
    setSaving(true);

    const payload = {
      ...form,
      price: form.price !== null ? Number(form.price) : null,
      old_price: form.old_price !== null ? Number(form.old_price) : null,
      badge: form.badge || null,
      status: form.status || null,
      video_url: form.video_url || null,
    };

    let error;
    if (isEditing) {
      ({ error } = await db.products().update({ ...payload, updated_at: new Date().toISOString() }).eq('id', id));
    } else {
      ({ error } = await db.products().insert(payload));
    }

    if (error) {
      toast.error(error.message || 'Save failed');
      setSaving(false);
      return;
    }

    await db.adminLogs().insert({
      admin_telegram_id: adminId ?? '',
      action: isEditing ? 'product_updated' : 'product_created',
      entity_type: 'product',
      entity_id: id ?? form.slug,
      metadata: { name: form.name },
    });

    qc.invalidateQueries({ queryKey: ['admin-products'] });
    qc.invalidateQueries({ queryKey: ['products'] });
    toast.success(isEditing ? 'Product saved' : 'Product created');
    navigate('/admin/products');
  }

  if (isEditing && isLoading) {
    return (
      <div className="flex flex-col min-h-screen">
        <Header title="Edit Product" showBack />
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Header
        title={isEditing ? 'Edit Product' : 'New Product'}
        showBack
        right={
          <Button size="sm" loading={saving} onClick={save}>Save</Button>
        }
      />
      <PageContainer>
        <div className="px-4 py-4 space-y-5 pb-10">
          {/* Basic info */}
          <Section title="Basic info">
            <Input label="Product name *" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Leather Shoulder Bag" />
            <Input label="Slug *" value={form.slug} onChange={(e) => set('slug', e.target.value)} placeholder="leather-shoulder-bag" hint="Auto-generated from name. Used in URL." />
            <Select label="Category" value={form.category} onChange={(e) => set('category', e.target.value as ProductCategory)} options={CATEGORY_OPTIONS} />
            <Input label="Short description" value={form.short_description} onChange={(e) => set('short_description', e.target.value)} placeholder="One line benefit description" />
          </Section>

          {/* Pricing */}
          <Section title="Pricing">
            <div className="flex gap-3">
              <div className="flex-1">
                <Input label="Price" type="number" value={form.price ?? ''} onChange={(e) => set('price', e.target.value ? parseFloat(e.target.value) : null)} placeholder="0" hint="Leave blank = Quote required" />
              </div>
              <div className="flex-1">
                <Input label="Old price" type="number" value={form.old_price ?? ''} onChange={(e) => set('old_price', e.target.value ? parseFloat(e.target.value) : null)} placeholder="0" />
              </div>
              <div className="w-20">
                <Select label="Currency" value={form.currency} onChange={(e) => set('currency', e.target.value)} options={CURRENCY_OPTIONS} />
              </div>
            </div>
          </Section>

          {/* Status & badge */}
          <Section title="Display">
            <Select label="Badge" value={form.badge ?? ''} onChange={(e) => set('badge', (e.target.value as ProductBadge) || null)} options={BADGE_OPTIONS} />
            <Select label="Status line" value={form.status ?? ''} onChange={(e) => set('status', (e.target.value as ProductStatus) || null)} options={STATUS_OPTIONS} />
            <Input label="Shipping estimate" value={form.shipping_estimate} onChange={(e) => set('shipping_estimate', e.target.value)} placeholder="7 to 14 business days" />
          </Section>

          {/* Images */}
          <Section title="Images">
            <SortableImageGrid
              urls={form.image_urls}
              onChange={(urls) => set('image_urls', urls)}
            />
            {form.image_urls.length > 0 && (
              <p className="text-[10px] text-neutral-600 -mt-1">Drag to reorder · first image = main</p>
            )}
            <label className={[
              'flex items-center gap-2 text-xs font-semibold cursor-pointer',
              'bg-vault-card border border-vault-border rounded-xl p-3 transition-colors',
              imageUploading ? 'opacity-50 pointer-events-none' : 'hover:border-neutral-700',
            ].join(' ')}>
              {imageUploading ? (
                <span className="flex items-center gap-2 text-neutral-500">
                  <span className="w-3.5 h-3.5 border border-neutral-600 border-t-white rounded-full animate-spin" />
                  Uploading…
                </span>
              ) : (
                <>
                  <svg className="w-4 h-4 text-neutral-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  <span className="text-[#F5F5F1]">Add images</span>
                  <span className="text-neutral-600 font-normal">— select multiple at once</span>
                </>
              )}
              <input type="file" accept="image/*" multiple onChange={uploadImages} disabled={imageUploading} className="hidden" />
            </label>
            <Input label="Video URL (optional)" value={form.video_url ?? ''} onChange={(e) => set('video_url', e.target.value || null)} placeholder="https://..." />
          </Section>

          {/* Description */}
          <Section title="Description">
            <Textarea label="Full description" value={form.description} onChange={(e) => set('description', e.target.value)} rows={5} placeholder="Full product description..." />
          </Section>

          {/* Bullet points */}
          <Section title="Key features">
            {form.bullet_points.map((b, i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-neutral-300">
                <span className="text-emerald-400">✓</span>
                <span className="flex-1">{b}</span>
                <button onClick={() => removeBullet(i)} className="text-red-500 text-xs">×</button>
              </div>
            ))}
            <div className="flex gap-2">
              <input
                value={bulletInput}
                onChange={(e) => setBulletInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addBullet()}
                className="flex-1 bg-neutral-900 border border-neutral-800 rounded-xl px-3 py-2 text-sm text-white"
                placeholder="Add bullet point..."
              />
              <button onClick={addBullet} className="px-3 py-2 bg-neutral-800 rounded-xl text-xs font-bold text-white">+</button>
            </div>
          </Section>

          {/* Included items */}
          <Section title="Included items">
            {form.included_items.map((item, i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-neutral-300">
                <span className="text-neutral-500">•</span>
                <span className="flex-1">{item}</span>
                <button onClick={() => set('included_items', form.included_items.filter((_, idx) => idx !== i))} className="text-red-500 text-xs">×</button>
              </div>
            ))}
            <div className="flex gap-2">
              <input
                value={includedInput}
                onChange={(e) => setIncludedInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addIncluded()}
                className="flex-1 bg-neutral-900 border border-neutral-800 rounded-xl px-3 py-2 text-sm text-white"
                placeholder="e.g. Dust bag, card, box"
              />
              <button onClick={addIncluded} className="px-3 py-2 bg-neutral-800 rounded-xl text-xs font-bold text-white">+</button>
            </div>
          </Section>

          {/* Options */}
          <Section title="Product options">
            {form.options.map((opt, i) => (
              <div key={i} className="flex items-center gap-2 bg-neutral-800 rounded-xl px-3 py-2">
                <div className="flex-1">
                  <span className="text-xs font-bold text-white">{opt.name}: </span>
                  <span className="text-xs text-neutral-400">{opt.values.join(', ')}</span>
                </div>
                <button onClick={() => removeOption(i)} className="text-red-500 text-xs">×</button>
              </div>
            ))}
            <div className="space-y-2">
              <input
                value={optionNameInput}
                onChange={(e) => setOptionNameInput(e.target.value)}
                className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-3 py-2 text-sm text-white"
                placeholder="Option name (e.g. Size)"
              />
              <input
                value={optionValuesInput}
                onChange={(e) => setOptionValuesInput(e.target.value)}
                className="w-full bg-neutral-900 border border-neutral-800 rounded-xl px-3 py-2 text-sm text-white"
                placeholder="Values comma-separated (e.g. S, M, L)"
              />
              <button onClick={addOption} className="w-full py-2 bg-neutral-800 rounded-xl text-xs font-bold text-white">
                Add option
              </button>
            </div>
          </Section>

          {/* Visibility toggles */}
          <Section title="Settings">
            <label className="flex items-center justify-between py-2 cursor-pointer">
              <span className="text-sm text-neutral-300">Visible to customers</span>
              <input type="checkbox" checked={form.is_visible} onChange={(e) => set('is_visible', e.target.checked)} className="w-4 h-4 accent-white" />
            </label>
            <label className="flex items-center justify-between py-2 cursor-pointer">
              <span className="text-sm text-neutral-300">Featured on home page</span>
              <input type="checkbox" checked={form.is_featured} onChange={(e) => set('is_featured', e.target.checked)} className="w-4 h-4 accent-white" />
            </label>
            <label className="flex items-center justify-between py-2 cursor-pointer">
              <span className="text-sm text-neutral-300">QC available</span>
              <input type="checkbox" checked={form.qc_available} onChange={(e) => set('qc_available', e.target.checked)} className="w-4 h-4 accent-white" />
            </label>
          </Section>

          <Button fullWidth size="lg" loading={saving} onClick={save}>
            {isEditing ? 'Save changes' : 'Create product'}
          </Button>
        </div>
      </PageContainer>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <p className="text-xs font-bold text-neutral-500 uppercase tracking-wider">{title}</p>
      <div className="space-y-3">{children}</div>
    </div>
  );
}
