import { useQuery } from '@tanstack/react-query';
import { db } from '../../lib/supabase';
import { formatDateTime } from '../../utils/formatters';
import Header from '../../components/layout/Header';
import PageContainer from '../../components/layout/PageContainer';

export default function AdminLogs() {
  const { data: logs, isLoading } = useQuery({
    queryKey: ['admin-logs'],
    queryFn: async () => {
      const { data, error } = await db.adminLogs().select('*').order('created_at', { ascending: false }).limit(100);
      if (error) throw error;
      return data ?? [];
    },
  });

  const ACTION_LABELS: Record<string, string> = {
    product_created: 'Product created',
    product_updated: 'Product updated',
    product_hidden: 'Product hidden',
    product_deleted: 'Product deleted',
    order_updated: 'Order updated',
    sourcing_updated: 'Sourcing request updated',
  };

  return (
    <div className="flex flex-col min-h-screen">
      <Header title="Admin Logs" showBack />
      <PageContainer>
        {isLoading ? (
          <div className="p-4 text-neutral-500 text-sm text-center">Loading...</div>
        ) : !logs?.length ? (
          <div className="p-8 text-center">
            <p className="text-neutral-500 text-sm">No logs yet.</p>
          </div>
        ) : (
          <div className="p-4 space-y-2">
            {logs.map((log: { id: string; action: string; entity_type: string; entity_id: string | null; admin_telegram_id: string; created_at: string; metadata: Record<string, unknown> }) => (
              <div key={log.id} className="bg-neutral-900 border border-neutral-800 rounded-2xl px-4 py-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-white">
                    {ACTION_LABELS[log.action] ?? log.action}
                  </span>
                  <span className="text-xs text-neutral-600">{formatDateTime(log.created_at)}</span>
                </div>
                <p className="text-xs text-neutral-500">
                  {log.entity_type} {log.entity_id ? `• ${log.entity_id.slice(0, 8)}...` : ''}
                </p>
                {log.metadata?.name != null && (
                  <p className="text-xs text-neutral-400 mt-0.5">{String(log.metadata.name as string)}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </PageContainer>
    </div>
  );
}
