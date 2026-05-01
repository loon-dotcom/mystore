import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { db } from '../../lib/supabase';
import { useToast } from '../../hooks/useToast';
import type { Product } from '../../types';

interface Props {
  product: Product;
  onClose: () => void;
}

export default function QuickEditModal({ product, onClose }: Props) {
  const qc = useQueryClient();
  const toast = useToast();
  const [price, setPrice] = useState(product.price?.toString() ?? '');
  const [visible, setVisible] = useState(product.is_visible);
  const [featured, setFeatured] = useState(product.is_featured);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    const { error } = await db.products().update({
      price: price !== '' ? parseFloat(price) : null,
      is_visible: visible,
      is_featured: featured,
      updated_at: new Date().toISOString(),
    }).eq('id', product.id);
    setSaving(false);
    if (error) { toast.error('Save failed'); return; }
    qc.invalidateQueries({ queryKey: ['admin-products'] });
    qc.invalidateQueries({ queryKey: ['products'] });
    toast.success('Updated');
    onClose();
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div
        className="relative w-full max-w-sm bg-[#111111] border border-[#1A1A1A] rounded-2xl p-5 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[9px] font-bold text-neutral-600 uppercase tracking-[0.18em] mb-0.5">Quick edit</p>
            <p className="text-[13px] font-semibold text-[#F5F5F1] line-clamp-1">{product.name}</p>
          </div>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-full bg-neutral-800 text-neutral-500 hover:text-white transition-colors shrink-0">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Price */}
        <div>
          <label className="text-[10px] font-bold text-neutral-600 uppercase tracking-[0.14em] block mb-1.5">Price</label>
          <div className="flex items-center bg-[#0B0B0B] border border-[#1A1A1A] rounded-xl overflow-hidden focus-within:border-neutral-600 transition-colors">
            <span className="px-3 text-neutral-500 text-sm">{product.currency}</span>
            <input
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="—"
              className="flex-1 bg-transparent py-2.5 pr-3 text-sm text-[#F5F5F1] outline-none"
            />
          </div>
        </div>

        {/* Toggles */}
        <div className="space-y-1 bg-[#0B0B0B] border border-[#1A1A1A] rounded-xl overflow-hidden">
          <Toggle label="Visible to customers" value={visible} onChange={setVisible} />
          <div className="h-px bg-[#1A1A1A]" />
          <Toggle label="Featured on home" value={featured} onChange={setFeatured} />
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-1">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl bg-neutral-900 border border-neutral-800 text-[13px] text-neutral-400 font-medium transition-colors hover:text-white"
          >
            Cancel
          </button>
          <button
            onClick={save}
            disabled={saving}
            className="flex-1 py-2.5 rounded-xl bg-[#F5F5F1] text-black text-[13px] font-semibold transition-all hover:brightness-105 active:scale-[0.97] disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between px-4 py-3 cursor-pointer">
      <span className="text-[13px] text-neutral-400">{label}</span>
      <button
        type="button"
        onClick={() => onChange(!value)}
        className={[
          'w-9 h-5 rounded-full transition-colors duration-200 relative',
          value ? 'bg-[#F5F5F1]' : 'bg-neutral-700',
        ].join(' ')}
      >
        <span className={[
          'absolute top-0.5 w-4 h-4 rounded-full bg-black transition-transform duration-200',
          value ? 'translate-x-4' : 'translate-x-0.5',
        ].join(' ')} />
      </button>
    </label>
  );
}
