import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { db } from '../../lib/supabase';
import { useToast } from '../../hooks/useToast';
import type { FaqItem } from '../../types';
import { Input, Textarea } from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Header from '../../components/layout/Header';
import PageContainer from '../../components/layout/PageContainer';
import { classNames } from '../../utils/formatters';

const EMPTY_FORM = { category: '', question: '', answer: '', sort_order: 99, is_visible: true };

export default function AdminFAQ() {
  const toast = useToast();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Partial<FaqItem> | null>(null);
  const [saving, setSaving] = useState(false);

  const { data: items, isLoading } = useQuery({
    queryKey: ['admin-faq'],
    queryFn: async () => {
      const { data, error } = await db.faq().select('*').order('sort_order', { ascending: true });
      if (error) throw error;
      return (data ?? []) as FaqItem[];
    },
  });

  async function save() {
    if (!editing?.question || !editing?.answer || !editing?.category) {
      toast.error('Fill in all required fields');
      return;
    }
    setSaving(true);
    let error;
    if (editing.id) {
      ({ error } = await db.faq().update({
        category: editing.category,
        question: editing.question,
        answer: editing.answer,
        sort_order: editing.sort_order ?? 99,
        is_visible: editing.is_visible ?? true,
        updated_at: new Date().toISOString(),
      }).eq('id', editing.id));
    } else {
      ({ error } = await db.faq().insert({
        category: editing.category,
        question: editing.question,
        answer: editing.answer,
        sort_order: editing.sort_order ?? 99,
        is_visible: editing.is_visible ?? true,
      }));
    }
    if (error) { toast.error('Save failed'); setSaving(false); return; }
    qc.invalidateQueries({ queryKey: ['admin-faq'] });
    qc.invalidateQueries({ queryKey: ['faq'] });
    toast.success('FAQ saved');
    setEditing(null);
    setSaving(false);
  }

  async function toggleVisibility(item: FaqItem) {
    await db.faq().update({ is_visible: !item.is_visible }).eq('id', item.id);
    qc.invalidateQueries({ queryKey: ['admin-faq'] });
  }

  async function deleteItem(item: FaqItem) {
    if (!confirm('Delete this FAQ item?')) return;
    await db.faq().delete().eq('id', item.id);
    qc.invalidateQueries({ queryKey: ['admin-faq'] });
    toast.success('Deleted');
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Header
        title="FAQ Manager"
        showBack
        right={
          <Button size="sm" onClick={() => setEditing(EMPTY_FORM)}>+ Add</Button>
        }
      />
      <PageContainer>
        {isLoading ? (
          <div className="p-4 text-neutral-500 text-sm text-center">Loading...</div>
        ) : (
          <div className="p-4 space-y-2">
            {(!items || items.length === 0) && (
              <div className="py-8 text-center">
                <p className="text-neutral-500 text-sm mb-4">No FAQ items yet.</p>
                <Button onClick={() => setEditing(EMPTY_FORM)}>Add first item</Button>
              </div>
            )}
            {items?.map((item) => (
              <div
                key={item.id}
                className={classNames(
                  'bg-neutral-900 border border-neutral-800 rounded-2xl p-4',
                  !item.is_visible && 'opacity-50',
                )}
              >
                <p className="text-[10px] font-bold text-neutral-600 uppercase tracking-wide mb-1">{item.category}</p>
                <p className="text-sm font-semibold text-white mb-1">{item.question}</p>
                <p className="text-xs text-neutral-500 line-clamp-2">{item.answer}</p>
                <div className="flex gap-3 mt-3 pt-3 border-t border-neutral-800">
                  <button onClick={() => setEditing(item)} className="text-xs font-semibold text-white">Edit</button>
                  <button onClick={() => toggleVisibility(item)} className="text-xs font-semibold text-neutral-400">
                    {item.is_visible ? 'Hide' : 'Show'}
                  </button>
                  <button onClick={() => deleteItem(item)} className="text-xs font-semibold text-red-500 ml-auto">Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </PageContainer>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? 'Edit FAQ' : 'New FAQ item'}>
        {editing && (
          <div className="p-4 space-y-3">
            <Input
              label="Category *"
              placeholder="Ordering"
              value={editing.category ?? ''}
              onChange={(e) => setEditing({ ...editing, category: e.target.value })}
            />
            <Input
              label="Question *"
              placeholder="How does ordering work?"
              value={editing.question ?? ''}
              onChange={(e) => setEditing({ ...editing, question: e.target.value })}
            />
            <Textarea
              label="Answer *"
              placeholder="..."
              rows={4}
              value={editing.answer ?? ''}
              onChange={(e) => setEditing({ ...editing, answer: e.target.value })}
            />
            <Input
              label="Sort order"
              type="number"
              value={editing.sort_order ?? 99}
              onChange={(e) => setEditing({ ...editing, sort_order: parseInt(e.target.value) })}
            />
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={editing.is_visible ?? true}
                onChange={(e) => setEditing({ ...editing, is_visible: e.target.checked })}
                className="w-4 h-4 accent-white"
              />
              <span className="text-sm text-neutral-300">Visible to customers</span>
            </label>
            <Button fullWidth onClick={save} loading={saving}>Save</Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
