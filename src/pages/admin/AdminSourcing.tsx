import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { db } from '../../lib/supabase';
import { getTelegramId } from '../../lib/telegram';
import type { SourcingRequest, SourcingStatus } from '../../types';
import { formatDate } from '../../utils/formatters';
import { SourcingStatusBadge } from '../../components/ui/Badge';
import { Input, Textarea } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Header from '../../components/layout/Header';
import PageContainer from '../../components/layout/PageContainer';
import { useToast } from '../../hooks/useToast';

const STATUS_OPTIONS: { value: SourcingStatus; label: SourcingStatus }[] = [
  'New', 'Reviewing', 'Quote Sent', 'Accepted', 'Declined', 'Unavailable', 'Converted to Order',
].map((s) => ({ value: s as SourcingStatus, label: s as SourcingStatus }));

export default function AdminSourcing() {
  const toast = useToast();
  const qc = useQueryClient();
  const adminId = getTelegramId();
  const [selected, setSelected] = useState<SourcingRequest | null>(null);
  const [newStatus, setNewStatus] = useState<SourcingStatus>('New');
  const [quotedPrice, setQuotedPrice] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const { data: requests, isLoading } = useQuery({
    queryKey: ['admin-sourcing'],
    queryFn: async () => {
      const { data, error } = await db.sourcing().select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as SourcingRequest[];
    },
    refetchInterval: 30_000,
  });

  function openRequest(req: SourcingRequest) {
    setSelected(req);
    setNewStatus(req.status);
    setQuotedPrice(req.quoted_price?.toString() ?? '');
    setAdminNotes(req.admin_notes ?? '');
  }

  async function saveRequest() {
    if (!selected) return;
    setSaving(true);
    const { error } = await db.sourcing().update({
      status: newStatus,
      quoted_price: quotedPrice ? parseFloat(quotedPrice) : null,
      admin_notes: adminNotes || null,
      updated_at: new Date().toISOString(),
    }).eq('id', selected.id);

    if (error) { toast.error('Save failed'); setSaving(false); return; }

    await db.adminLogs().insert({
      admin_telegram_id: adminId ?? '',
      action: 'sourcing_updated',
      entity_type: 'sourcing_request',
      entity_id: selected.id,
      metadata: { newStatus },
    });

    if (newStatus === 'Quote Sent' && quotedPrice) {
      fetch('/api/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'quote_sent',
          chatId: selected.telegram_id,
          reference: selected.product_reference,
          quotedPrice: `${quotedPrice} ${selected.currency}`,
        }),
      }).catch(() => {});
    }

    qc.invalidateQueries({ queryKey: ['admin-sourcing'] });
    toast.success('Request updated');
    setSelected(null);
    setSaving(false);
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Header title="Sourcing Requests" showBack />
      <PageContainer>
        {isLoading ? (
          <div className="p-4 text-neutral-500 text-sm text-center">Loading...</div>
        ) : !requests?.length ? (
          <div className="p-8 text-center">
            <p className="text-neutral-500 text-sm">No sourcing requests yet.</p>
          </div>
        ) : (
          <div className="p-4 space-y-3">
            {requests.map((req) => (
              <button
                key={req.id}
                onClick={() => openRequest(req)}
                className="w-full text-left bg-neutral-900 border border-neutral-800 rounded-2xl p-4 space-y-2 active:bg-neutral-800 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-neutral-500">@{req.telegram_id}</span>
                  <SourcingStatusBadge status={req.status} />
                </div>
                <p className="text-sm font-bold text-white line-clamp-2">{req.product_reference}</p>
                <div className="flex items-center justify-between text-xs text-neutral-500">
                  <span>{req.country || 'No country'}</span>
                  {req.target_budget && <span>${req.target_budget} {req.currency}</span>}
                  <span>{formatDate(req.created_at)}</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </PageContainer>

      {/* Detail modal */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title="Sourcing Request"
      >
        {selected && (
          <div className="p-4 space-y-4">
            <div className="bg-neutral-800 rounded-xl p-3 space-y-1.5">
              <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide">Request details</p>
              <p className="text-sm text-white">{selected.product_reference}</p>
              {selected.notes && <p className="text-xs text-neutral-400">{selected.notes}</p>}
              {selected.target_budget && (
                <p className="text-xs text-neutral-400">Budget: {selected.target_budget} {selected.currency}</p>
              )}
              <p className="text-xs text-neutral-400">Country: {selected.country}</p>
              {selected.preferred_quality_level && (
                <p className="text-xs text-neutral-400">Quality: {selected.preferred_quality_level}</p>
              )}
            </div>

            {(selected.image_url || selected.uploaded_image_url) && (
              <a
                href={selected.uploaded_image_url ?? selected.image_url ?? ''}
                target="_blank"
                rel="noopener noreferrer"
              >
                <img
                  src={selected.uploaded_image_url ?? selected.image_url ?? ''}
                  alt=""
                  className="w-full rounded-xl object-cover max-h-48"
                />
              </a>
            )}

            <Select
              label="Status"
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as SourcingStatus)}
              options={STATUS_OPTIONS}
            />
            <Input
              label="Quoted price (optional)"
              placeholder="200"
              type="number"
              value={quotedPrice}
              onChange={(e) => setQuotedPrice(e.target.value)}
            />
            <Textarea
              label="Admin notes"
              placeholder="Internal notes..."
              rows={3}
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
            />
            <Button fullWidth onClick={saveRequest} loading={saving}>Save</Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
