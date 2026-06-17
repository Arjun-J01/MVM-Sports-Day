import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { useRealtimeSubscription } from '../../hooks/useRealtime';
import { History, RotateCcw } from 'lucide-react';
import type { PointAuditLog } from '../../types';

export default function AuditPage() {
  const [logs, setLogs] = useState<PointAuditLog[]>([]);

  const fetchData = useCallback(async () => {
    const { data } = await supabase.from('point_audit_log').select('*, houses(*)').order('created_at', { ascending: false }).limit(100);
    setLogs(data ?? []);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useRealtimeSubscription('point_audit_log', fetchData);

  const reverseEntry = async (log: PointAuditLog) => {
    const houseName = log.houses?.name ?? 'House';
    await supabase.from('bonus_points').insert({
      house_id: log.house_id,
      points: -log.points_change,
      reason: `Reversal: ${log.description}`,
    });

    await supabase.from('point_audit_log').insert({
      house_id: log.house_id,
      points_change: -log.points_change,
      source_type: 'correction',
      description: `Reversed: ${log.description}`,
    });

    await supabase.from('announcements').insert({
      type: 'bonus',
      title: 'POINT ADJUSTMENT',
      message: `${houseName}: ${-log.points_change > 0 ? '+' : ''}${-log.points_change} pts - Reversal`,
      is_active: true,
    });
  };

  const formatTime = (date: string) =>
    new Date(date).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

  const sourceBadge = (type: string) => {
    if (type === 'result') return 'bg-blue-500/20 text-blue-400';
    if (type === 'bonus') return 'bg-emerald-500/20 text-emerald-400';
    return 'bg-red-500/20 text-red-400';
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-white flex items-center gap-2 mb-6">
        <History className="w-6 h-6 text-amber-400" /> Audit Log
      </h1>

      <div className="space-y-2">
        {logs.map(log => (
          <div key={log.id} className="bg-slate-900 rounded-xl border border-slate-800 p-4 flex items-center gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${sourceBadge(log.source_type)}`}>
                  {log.source_type}
                </span>
                <span className="text-xs text-slate-500">{formatTime(log.created_at)}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: log.houses?.color ?? '#666' }} />
                <span className="text-white font-medium text-sm">{log.houses?.name ?? 'House'}</span>
                <span className={`font-bold tabular-nums text-sm ${log.points_change > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {log.points_change > 0 ? '+' : ''}{log.points_change}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 truncate">{log.description}</p>
            </div>
            <button
              onClick={() => reverseEntry(log)}
              className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors flex-shrink-0"
              title="Reverse this change"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {logs.length === 0 && (
        <div className="text-center py-16 text-slate-500">
          <History className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No audit entries yet. They will appear when results or bonuses are added.</p>
        </div>
      )}
    </div>
  );
}
