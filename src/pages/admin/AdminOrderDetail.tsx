import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { db, supabase, STORAGE_BUCKETS } from '../../lib/supabase';
import { getTelegramId } from '../../lib/telegram';
import type { Order, OrderStatus, QcImage } from '../../types';
import { formatPrice, formatDateTime } from '../../utils/formatters';
import { compressImage, validateImageFile } from '../../utils/imageUtils';
import { useToast } from '../../hooks/useToast';
import { OrderStatusBadge } from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import Header from '../../components/layout/Header';
import PageContainer from '../../components/layout/PageContainer';
import { PageSkeleton } from '../../components/ui/Skeleton';

const STATUS_OPTIONS: { value: OrderStatus; label: OrderStatus }[] = [
  'Pending Quote', 'Quote Sent', 'Pending Payment', 'Paid', 'QC Pending', 'QC Uploaded',
  'QC Approved', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Refunded',
].map((s) => ({ value: s as OrderStatus, label: s as OrderStatus }));

export default function AdminOrderDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const qc = useQueryClient();
  const adminId = getTelegramId();

  const [saving, setSaving] = useState(false);
  const [newStatus, setNewStatus] = useState<OrderStatus | ''>('');
  const [tracking, setTracking] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [qcUploading, setQcUploading] = useState(false);

  const { data: order, isLoading } = useQuery({
    queryKey: ['admin-order', id],
    queryFn: async () => {
      const { data, error } = await db.orders().select('*').eq('id', id).single();
      if (error) throw error;
      const o = data as Order;
      setNewStatus(o.order_status);
      setTracking(o.tracking_number ?? '');
      setAdminNotes(o.admin_notes ?? '');
      return o;
    },
    enabled: !!id,
  });

  const { data: qcImages, refetch: refetchQc } = useQuery({
    queryKey: ['admin-qc-images', id],
    queryFn: async () => {
      const { data } = await db.orderQcImages().select('*').eq('order_id', id).order('created_at');
      return (data ?? []) as QcImage[];
    },
    enabled: !!id,
  });

  async function saveChanges() {
    if (!order) return;
    setSaving(true);
    const updates: Partial<Order> = { updated_at: new Date().toISOString() };
    if (newStatus && newStatus !== order.order_status) updates.order_status = newStatus as OrderStatus;
    if (tracking !== (order.tracking_number ?? '')) updates.tracking_number = tracking;
    if (adminNotes !== (order.admin_notes ?? '')) updates.admin_notes = adminNotes;
    if (newStatus === 'Paid') updates.payment_status = 'Paid';

    const { error } = await db.orders().update(updates).eq('id', order.id);
    if (error) { toast.error('Save failed'); setSaving(false); return; }

    // Log admin action
    await db.adminLogs().insert({
      admin_telegram_id: adminId ?? '',
      action: 'order_updated',
      entity_type: 'order',
      entity_id: order.id,
      metadata: { changes: updates },
    });

    // Notify user
    if (updates.order_status) {
      fetch('/api/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'order_status_update',
          chatId: order.telegram_id,
          orderNumber: order.order_number,
          newStatus: updates.order_status,
          trackingNumber: updates.tracking_number,
        }),
      }).catch(() => {});
    }

    qc.invalidateQueries({ queryKey: ['admin-order', id] });
    qc.invalidateQueries({ queryKey: ['admin-orders'] });
    toast.success('Order updated');
    setSaving(false);
  }

async function uploadQcImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !id) return;

    const err = validateImageFile(file);
    if (err) {
      toast.error(err);
      return;
    }

    setQcUploading(true);

    try {
      const blob = file.size > 500 * 1024 ? await compressImage(file) : file;
      const path = `${id}/${Date.now()}.jpg`;

      const uploadResult = await supabase.storage
        .from(STORAGE_BUCKETS.qcImages)
        .upload(path, blob, {
          contentType: 'image/jpeg',
          upsert: true,
        });

      console.log('QC upload result:', uploadResult);

      if (uploadResult.error) {
        toast.error(`Storage upload failed: ${uploadResult.error.message}`);
        return;
      }

      const { data: urlData } = supabase.storage
        .from(STORAGE_BUCKETS.qcImages)
        .getPublicUrl(path);

      console.log('QC public URL:', urlData.publicUrl);

      const insertResult = await db.orderQcImages().insert({
        order_id: id,
        image_url: urlData.publicUrl,
        caption: '',
      });

      console.log('QC insert result:', insertResult);

      if (insertResult.error) {
        toast.error(`Database insert failed: ${insertResult.error.message}`);
        return;
      }

      await refetchQc();

      qc.invalidateQueries({ queryKey: ['admin-qc-images', id] });
      qc.invalidateQueries({ queryKey: ['order-qc-images', id] });

      toast.success('QC photo uploaded');
    } catch (error) {
      console.error('QC upload unexpected error:', error);
      toast.error('Upload failed. Check console.');
    } finally {
      setQcUploading(false);
      e.target.value = '';
    }
  }

  if (isLoading) return <PageSkeleton />;
  if (!order) return <div className="p-4 text-neutral-500 text-sm">Order not found.</div>;

  return (
    <div className="flex flex-col min-h-screen">
      <Header title={order.order_number} showBack />
      <PageContainer>
        <div className="px-4 py-4 space-y-4">
          {/* Status overview */}
          <div className="flex items-center gap-3">
            <OrderStatusBadge status={order.order_status} />
            <span className="text-xs text-neutral-500">{formatDateTime(order.created_at)}</span>
          </div>

          {/* Update status */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 space-y-3">
            <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide">Update order</p>
            <Select
              label="Status"
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as OrderStatus)}
              options={STATUS_OPTIONS}
            />
            <Input
              label="Tracking number"
              placeholder="Track12345"
              value={tracking}
              onChange={(e) => setTracking(e.target.value)}
            />
            <Textarea
              label="Admin notes (internal)"
              placeholder="Notes visible only to you..."
              rows={3}
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
            />
            <Button fullWidth onClick={saveChanges} loading={saving}>Save changes</Button>
          </div>

          {/* Product */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4">
            <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide mb-2">Product</p>
            <p className="text-sm font-bold text-white">{order.product_snapshot?.name}</p>
            <p className="text-base font-extrabold text-white">{formatPrice(order.price, order.currency)}</p>
            <p className="text-xs text-neutral-500 mt-0.5">Payment: {order.payment_method ?? 'TBD'}</p>
          </div>

          {/* Customer */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl divide-y divide-neutral-800">
            {[
              { label: 'Name', value: order.customer_name },
              { label: 'Country', value: order.country },
              { label: 'Address', value: order.address },
              { label: 'Phone', value: order.phone },
              { label: 'Telegram', value: `@${order.telegram_username || order.telegram_id}` },
            ].map((row) => (
              <div key={row.label} className="flex flex-col px-4 py-2.5">
                <span className="text-xs text-neutral-500">{row.label}</span>
                <span className="text-sm font-semibold text-white">{row.value}</span>
              </div>
            ))}
          </div>

          {/* Payment screenshot */}
          {order.payment_screenshot_url && (
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4">
              <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide mb-3">Payment screenshot</p>
              <a href={order.payment_screenshot_url} target="_blank" rel="noopener noreferrer">
                <img
                  src={order.payment_screenshot_url}
                  alt="Payment screenshot"
                  className="w-full rounded-xl object-cover max-h-60"
                />
              </a>
            </div>
          )}

          {/* QC images */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide">QC photos</p>
              <label className="text-xs font-semibold text-white cursor-pointer">
                {qcUploading ? 'Uploading...' : '+ Upload'}
                <input type="file" accept="image/*" onChange={uploadQcImage} className="hidden" />
              </label>
            </div>
            {qcImages && qcImages.length > 0 ? (
              <div className="grid grid-cols-3 gap-2">
                {qcImages.map((img) => (
                  <a key={img.id} href={img.image_url} target="_blank" rel="noopener noreferrer"
                    className="aspect-square rounded-xl overflow-hidden bg-neutral-800"
                  >
                    <img src={img.image_url} alt="" className="w-full h-full object-cover" />
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-xs text-neutral-600">No QC photos yet.</p>
            )}
          </div>
        </div>
      </PageContainer>
    </div>
  );
}
