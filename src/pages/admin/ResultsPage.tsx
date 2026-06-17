import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { useRealtimeSubscription } from '../../hooks/useRealtime';
import { Medal, Plus, Edit2, Trash2, X, Gift } from 'lucide-react';
import type { House, SportsEvent, Result, ScoringConfig } from '../../types';

export default function ResultsPage() {
  const [houses, setHouses] = useState<House[]>([]);
  const [events, setEvents] = useState<SportsEvent[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [scoringConfig, setScoringConfig] = useState<ScoringConfig[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [showBonus, setShowBonus] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    event_id: '',
    position1_house: '',
    position1_athlete: '',
    position2_house: '',
    position2_athlete: '',
    position3_house: '',
    position3_athlete: '',
  });

  const [bonusData, setBonusData] = useState({ house_id: '', points: 0, reason: '' });

  const fetchData = useCallback(async () => {
    const [h, e, r, s] = await Promise.all([
      supabase.from('houses').select('*').order('name'),
      supabase.from('events').select('*').order('name'),
      supabase.from('results').select('*, houses(*)').order('created_at', { ascending: false }),
      supabase.from('scoring_config').select('*').order('position'),
    ]);
    setHouses(h.data ?? []);
    setEvents(e.data ?? []);
    setResults(r.data ?? []);
    setScoringConfig(s.data ?? []);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useRealtimeSubscription('results', fetchData);
  useRealtimeSubscription('events', fetchData);

  const getPointsForPosition = (position: number) => {
    const config = scoringConfig.find(s => s.position === position);
    return config?.points ?? (position === 1 ? 5 : position === 2 ? 3 : 1);
  };

  const eligibleEvents = events.filter(e => e.status === 'in_progress' || e.status === 'completed');
  const houseOptions = houses.map(h => (
    <option key={h.id} value={h.id}>{h.name}</option>
  ));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const positions = [
        { position: 1, house_id: formData.position1_house, athlete: formData.position1_athlete },
        { position: 2, house_id: formData.position2_house, athlete: formData.position2_athlete },
        { position: 3, house_id: formData.position3_house, athlete: formData.position3_athlete },
      ].filter(p => p.house_id);

      const duplicates = positions.map(p => p.house_id);
      if (new Set(duplicates).size !== duplicates.length) {
        throw new Error('A house cannot hold multiple positions in the same event');
      }

      if (editingId) {
        const oldResults = results.filter(r => r.event_id === formData.event_id);
        for (const old of oldResults) {
          await supabase.from('point_audit_log').insert({
            house_id: old.house_id,
            points_change: -old.points,
            source_type: 'correction',
            source_id: old.id,
            description: `Result edited for event`,
          });
        }
        await supabase.from('results').delete().eq('event_id', formData.event_id);
      }

      for (const pos of positions) {
        const points = getPointsForPosition(pos.position);
        const { data: newResult, error: insertErr } = await supabase.from('results').insert({
          event_id: formData.event_id,
          house_id: pos.house_id,
          position: pos.position,
          points,
          athlete_name: pos.athlete || null,
        }).select().single();

        if (insertErr) throw insertErr;

        if (newResult) {
          await supabase.from('point_audit_log').insert({
            house_id: pos.house_id,
            points_change: points,
            source_type: 'result',
            source_id: newResult.id,
            description: `${pos.position === 1 ? '1st' : pos.position === 2 ? '2nd' : '3rd'} place in event`,
          });
        }
      }

      const eventName = events.find(e => e.id === formData.event_id)?.name ?? 'Event';
      const houseMap = Object.fromEntries(houses.map(h => [h.id, h.name]));
      const medalSummary = positions.map(p =>
        `${p.position === 1 ? '1st' : p.position === 2 ? '2nd' : '3rd'}: ${houseMap[p.house_id] ?? '?'} (+${getPointsForPosition(p.position)})`
      ).join(', ');

      await supabase.from('announcements').insert({
        type: 'result',
        title: `NEW RESULT - ${eventName}`,
        message: medalSummary,
        event_id: formData.event_id,
        is_active: true,
      });

      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save results');
    } finally {
      setLoading(false);
    }
  };

  const handleBonus = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { error: bpErr } = await supabase.from('bonus_points').insert({
        house_id: bonusData.house_id,
        points: bonusData.points,
        reason: bonusData.reason,
      });
      if (bpErr) throw bpErr;

      await supabase.from('point_audit_log').insert({
        house_id: bonusData.house_id,
        points_change: bonusData.points,
        source_type: 'bonus',
        description: bonusData.reason,
      });

      const houseName = houses.find(h => h.id === bonusData.house_id)?.name ?? 'House';
      await supabase.from('announcements').insert({
        type: 'bonus',
        title: `BONUS POINTS`,
        message: `${houseName}: ${bonusData.points > 0 ? '+' : ''}${bonusData.points} pts - ${bonusData.reason}`,
        is_active: true,
      });

      setShowBonus(false);
      setBonusData({ house_id: '', points: 0, reason: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add bonus');
    } finally {
      setLoading(false);
    }
  };

  const deleteResult = async (eventId: string) => {
    const eventResults = results.filter(r => r.event_id === eventId);
    for (const r of eventResults) {
      await supabase.from('point_audit_log').insert({
        house_id: r.house_id,
        points_change: -r.points,
        source_type: 'correction',
        source_id: r.id,
        description: `Result deleted for event`,
      });
    }
    await supabase.from('results').delete().eq('event_id', eventId);
  };

  const resetForm = () => {
    setFormData({ event_id: '', position1_house: '', position1_athlete: '', position2_house: '', position2_athlete: '', position3_house: '', position3_athlete: '' });
    setShowForm(false);
    setEditingId(null);
    setError(null);
  };

  const startEdit = (eventId: string) => {
    const eventResults = results.filter(r => r.event_id === eventId);
    setFormData({
      event_id: eventId,
      position1_house: eventResults.find(r => r.position === 1)?.house_id ?? '',
      position1_athlete: eventResults.find(r => r.position === 1)?.athlete_name ?? '',
      position2_house: eventResults.find(r => r.position === 2)?.house_id ?? '',
      position2_athlete: eventResults.find(r => r.position === 2)?.athlete_name ?? '',
      position3_house: eventResults.find(r => r.position === 3)?.house_id ?? '',
      position3_athlete: eventResults.find(r => r.position === 3)?.athlete_name ?? '',
    });
    setEditingId(eventId);
    setShowForm(true);
  };

  const eventsWithResults = events.filter(e => results.some(r => r.event_id === e.id));

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Medal className="w-6 h-6 text-amber-400" /> Results
        </h1>
        <div className="flex gap-2">
          <button onClick={() => { setShowBonus(true); setError(null); }} className="flex items-center gap-2 px-3 py-2 bg-emerald-500/20 text-emerald-400 rounded-lg font-medium text-sm hover:bg-emerald-500/30 transition-colors border border-emerald-500/30">
            <Gift className="w-4 h-4" /> Bonus
          </button>
          <button onClick={() => { resetForm(); setShowForm(true); }} className="flex items-center gap-2 px-4 py-2 bg-amber-500 text-slate-900 rounded-lg font-semibold text-sm hover:bg-amber-400 transition-colors">
            <Plus className="w-4 h-4" /> Add Result
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg px-4 py-3 text-sm mb-4">{error}</div>
      )}

      {showForm && (
        <div className="bg-slate-900 rounded-xl border border-slate-800 p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white">{editingId ? 'Edit Result' : 'Enter Result'}</h3>
            <button onClick={resetForm} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Event</label>
              <select
                value={formData.event_id}
                onChange={e => setFormData({ ...formData, event_id: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none"
                required
                disabled={!!editingId}
              >
                <option value="">Select event...</option>
                {eligibleEvents.map(e => (
                  <option key={e.id} value={e.id}>{e.name} ({e.category})</option>
                ))}
              </select>
            </div>

            {[1, 2, 3].map(pos => (
              <div key={pos} className="grid grid-cols-[1fr_2fr_1fr] gap-3 items-end">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    {pos === 1 ? '1st' : pos === 2 ? '2nd' : '3rd'} Place
                  </label>
                  <div className={`px-3 py-2.5 rounded-lg text-center text-sm font-bold ${
                    pos === 1 ? 'bg-amber-500/20 text-amber-400' :
                    pos === 2 ? 'bg-slate-400/20 text-slate-300' :
                    'bg-orange-500/20 text-orange-400'
                  }`}>
                    +{getPointsForPosition(pos)} pts
                  </div>
                </div>
                <div>
                  <select
                    value={(formData as Record<string, string>)[`position${pos}_house`]}
                    onChange={e => setFormData({ ...formData, [`position${pos}_house`]: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none"
                  >
                    <option value="">Select house...</option>
                    {houseOptions}
                  </select>
                </div>
                <div>
                  <input
                    type="text"
                    value={(formData as Record<string, string>)[`position${pos}_athlete`]}
                    onChange={e => setFormData({ ...formData, [`position${pos}_athlete`]: e.target.value })}
                    className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none"
                    placeholder="Athlete (opt)"
                  />
                </div>
              </div>
            ))}

            <button type="submit" disabled={loading} className="w-full py-2.5 bg-amber-500 text-slate-900 font-semibold rounded-lg hover:bg-amber-400 disabled:opacity-50 transition-colors text-sm">
              {loading ? 'Saving...' : editingId ? 'Update Result' : 'Submit Result'}
            </button>
          </form>
        </div>
      )}

      {showBonus && (
        <div className="bg-slate-900 rounded-xl border border-emerald-500/20 p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-white flex items-center gap-2"><Gift className="w-4 h-4 text-emerald-400" /> Award Bonus Points</h3>
            <button onClick={() => setShowBonus(false)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
          </div>
          <form onSubmit={handleBonus} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">House</label>
              <select value={bonusData.house_id} onChange={e => setBonusData({ ...bonusData, house_id: e.target.value })} className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none" required>
                <option value="">Select house...</option>
                {houseOptions}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Points (negative for penalty)</label>
              <input type="number" value={bonusData.points} onChange={e => setBonusData({ ...bonusData, points: parseInt(e.target.value) || 0 })} className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Reason</label>
              <input type="text" value={bonusData.reason} onChange={e => setBonusData({ ...bonusData, reason: e.target.value })} className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none" placeholder="Reason for bonus/penalty" required />
            </div>
            <button type="submit" disabled={loading} className="w-full py-2.5 bg-emerald-500 text-white font-semibold rounded-lg hover:bg-emerald-400 disabled:opacity-50 transition-colors text-sm">
              {loading ? 'Saving...' : 'Award Points'}
            </button>
          </form>
        </div>
      )}

      <div className="space-y-4">
        {eventsWithResults.map(event => {
          const eventResults = results.filter(r => r.event_id === event.id).sort((a, b) => a.position - b.position);
          return (
            <div key={event.id} className="bg-slate-900 rounded-xl border border-slate-800 p-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h4 className="font-medium text-white">{event.name}</h4>
                  <span className="text-xs text-slate-500">{event.category} - {event.type}</span>
                </div>
                <div className="flex gap-1.5">
                  <button onClick={() => startEdit(event.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors" title="Edit">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => deleteResult(event.id)} className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10 transition-colors" title="Delete results">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="grid gap-2">
                {eventResults.map(r => (
                  <div key={r.id} className="flex items-center gap-3 text-sm">
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                      r.position === 1 ? 'bg-amber-500/20 text-amber-400' :
                      r.position === 2 ? 'bg-slate-400/20 text-slate-300' :
                      'bg-orange-500/20 text-orange-400'
                    }`}>{r.position}</span>
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: r.houses?.color ?? '#666' }} />
                    <span className="text-white font-medium">{r.houses?.name ?? 'House'}</span>
                    <span className="text-slate-500 tabular-nums">+{r.points}</span>
                    {r.athlete_name && <span className="text-slate-400 ml-auto">{r.athlete_name}</span>}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {eventsWithResults.length === 0 && (
        <div className="text-center py-16 text-slate-500">
          <Medal className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No results yet. Click "Add Result" to enter the first one.</p>
        </div>
      )}
    </div>
  );
}
