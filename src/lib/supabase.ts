import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Missing Supabase env vars. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
}

export const supabase = createClient(supabaseUrl || '', supabaseAnonKey || '', {
  auth: { persistSession: false },
});

// ─── Storage helpers ──────────────────────────────────────────────────────────

export const STORAGE_BUCKETS = {
  products: 'products',
  qcImages: 'qc-images',
  paymentScreenshots: 'payment-screenshots',
  sourcing: 'sourcing',
} as const;

export async function uploadImage(
  bucket: string,
  path: string,
  file: File | Blob,
): Promise<string> {
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    upsert: true,
    contentType: 'image/jpeg',
  });
  if (error) throw error;

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

export function getPublicUrl(bucket: string, path: string): string {
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
}

// ─── Typed table helpers ──────────────────────────────────────────────────────

export const db = {
  products: () => supabase.from('products'),
  orders: () => supabase.from('orders'),
  sourcing: () => supabase.from('sourcing_requests'),
  faq: () => supabase.from('faq_items'),
  users: () => supabase.from('users'),
  adminUsers: () => supabase.from('admin_users'),
  paymentMethods: () => supabase.from('payment_methods'),
  orderQcImages: () => supabase.from('order_qc_images'),
  adminLogs: () => supabase.from('admin_logs'),
  shippingZones: () => supabase.from('shipping_zones'),
  productQuestions: () => supabase.from('product_questions'),
};
