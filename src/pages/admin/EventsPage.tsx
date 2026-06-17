import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { useRealtimeSubscription } from '../../hooks/useRealtime';
import { Plus, Calendar, Edit2, Trash2, Play, CheckCircle, X } from 'lucide-react';
import type { SportsEvent } from '../../types';

export default function EventsPage() {
  const [events, setEvents] = useState<SportsEvent[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ name: '', category: 'boys' as string, type: 'track' as string, scheduled_time: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchEvents = useCallback(async () => {
    const { data } = await supabase.from('events').select('*').order('scheduled_time', { ascending: true, nullsFirst: false });
    setEvents(data ?? []);
  }, []);

  useEffect(() => { fetchEvents(); }, [fetchEvents]);
  useRealtimeSubscription('events', fetchEvents);

  const resetForm = () => {
    setFormData({ name: '', category: 'boys', type: 'track', scheduled_time: '' });
    setShowForm(false);
    setEditingId(null);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (editingId) {
        const { error: err } = await supabase.from('events').update({
          name: formData.name,
          category: formData.category,
          type: formData.type,
          scheduled_time: formData.scheduled_time || null,
        }).eq('id', editingId);
        if (err) throw err;
      } else {
        const { error: err } = await supabase.from('events').insert({
          name: formData.name,
          category: formData.category,
          type: formData.type,
          scheduled_time: formData.scheduled_time || null,
        });
        if (err) throw err;
      }
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save event');
    } finally {
      setLoading(false);
    }
  };

  const startEditing = (event: SportsEvent) => {
    setEditingId(event.id);
    setShowForm(true);
    setFormData({
      name: event.name,
      category: event.category,
      type: event.type,
      scheduled_time: event.scheduled_time ? new Date(event.scheduled_time).toISOString().slice(0, 16) : '',
    });
  };

  const updateStatus = async (id: string, status: string) => {
    const updates: Record<string, unknown> = { status };
    if (status === 'completed') updates.completed_at = new Date().toISOString();
    await supabase.from('events').update(updates).eq('id', id);
  };

  const deleteEvent = async (id: string) => {
    const { data: results } = await supabase.from('results').select('id').eq('event_id', id).limit(1);
    if (results && results.length > 0) {
      setError('Cannot delete event with results. Remove results first.');
      setTimeout(() => setError(null), 3000);
      return;
    }
    await supabase.from('events').delete().eq('id', id);
  };

  const statusColor = (status: string) => {
    if (status === 'upcoming') return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
    if (status === 'in_progress') return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
    return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
  };

  const grouped = {
    in_progress: events.filter(e => e.status === 'in_progress'),
    upcoming: events.filter(e => e.status === 'upcoming'),
    completed: events.filter(e => e.status === 'completed'),
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Calendar className="w-6 h-6 text-amber-400" /> Events
        </h1>
        <button
          onClick={() => { resetForm(); setShowForm(true); }}
          className="flex items-center gap-2 px-4 py-2 bg-amber-500 text-slate-900 rounded-lg font-semibold text-sm hover:bg-amber-400 transition-colors"
        >
          <Plus className="w-4 h-4" /> Add Event
        </button>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg px-4 py-3 text-sm mb-4">{error}</div>
      )}

      {showForm && (
        <div className="bg-slate-900 rounded-xl border border-slate-800 p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white">{editingId ? 'Edit Event' : 'New Event'}</h3>
            <button onClick={resetForm} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Event Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none"
                placeholder="e.g., 100m Boys"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Category</label>
                <select
                  value={formData.category}
                  onChange={e => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none"
                >
                  <option value="boys">Boys</option>
                  <option value="girls">Girls</option>
                  <option value="mixed">Mixed</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Type</label>
                <select
                  value={formData.type}
                  onChange={e => setFormData({ ...formData, type: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none"
                >
                  <option value="track">Track</option>
                  <option value="field">Field</option>
                  <option value="relay">Relay</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Scheduled Time (optional)</label>
              <input
                type="datetime-local"
                value={formData.scheduled_time}
                onChange={e => setFormData({ ...formData, scheduled_time: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-amber-500 text-slate-900 font-semibold rounded-lg hover:bg-amber-400 disabled:opacity-50 transition-colors text-sm"
            >
              {loading ? 'Saving...' : editingId ? 'Update Event' : 'Create Event'}
            </button>
          </form>
        </div>
      )}

      {['in_progress', 'upcoming', 'completed'].map(status => {
        const items = grouped[status as keyof typeof grouped];
        if (items.length === 0) return null;
        return (
          <div key={status} className="mb-8">
            <h3 className="text-sm font-medium text-slate-400 mb-3 uppercase tracking-wider">
              {status === 'in_progress' ? 'In Progress' : status === 'upcoming' ? 'Upcoming' : 'Completed'}
            </h3>
            <div className="space-y-2">
              {items.map(event => (
                <div key={event.id} className="bg-slate-900 rounded-xl border border-slate-800 p-4 flex items-center gap-4">
                  <span className={`px-2.5 py-1 rounded-lg text-xs font-medium border ${statusColor(event.status)}`}>
                    {event.status.replace('_', ' ')}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-white">{event.name}</p>
                    <div className="flex gap-2 text-xs text-slate-500 mt-0.5">
                      <span className={event.category === 'boys' ? 'text-blue-400' : event.category === 'girls' ? 'text-pink-400' : 'text-purple-400'}>
                        {event.category}
                      </span>
                      <span>{event.type}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {event.status === 'upcoming' && (
                      <button onClick={() => updateStatus(event.id, 'in_progress')} className="p-1.5 rounded-lg text-amber-400 hover:bg-amber-500/10 transition-colors" title="Start Event">
                        <Play className="w-4 h-4" />
                      </button>
                    )}
                    {event.status === 'in_progress' && (
                      <button onClick={() => updateStatus(event.id, 'completed')} className="p-1.5 rounded-lg text-emerald-400 hover:bg-emerald-500/10 transition-colors" title="Complete Event">
                        <CheckCircle className="w-4 h-4" />
                      </button>
                    )}
                    <button onClick={() => startEditing(event)} className="p-1.5 rounded-lg text-slate-400 hover:bg-white/5 hover:text-white transition-colors" title="Edit">
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => deleteEvent(event.id)} className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10 transition-colors" title="Delete">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {events.length === 0 && (
        <div className="text-center py-16 text-slate-500">
          <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No events yet. Click "Add Event" to create your first event.</p>
        </div>
      )}
    </div>
  );
}
