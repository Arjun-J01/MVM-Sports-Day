import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { useRealtimeSubscription } from '../../hooks/useRealtime';
import { Trophy, Calendar, Medal, TrendingUp, Award } from 'lucide-react';
import type { House, Result, BonusPoint, SportsEvent } from '../../types';

export default function AdminOverview() {
  const [houses, setHouses] = useState<House[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [bonusPoints, setBonusPoints] = useState<BonusPoint[]>([]);
  const [events, setEvents] = useState<SportsEvent[]>([]);

  const fetchData = useCallback(async () => {
    const [h, r, b, e] = await Promise.all([
      supabase.from('houses').select('*').order('name'),
      supabase.from('results').select('*, houses(*)'),
      supabase.from('bonus_points').select('*'),
      supabase.from('events').select('*').order('created_at', { ascending: false }),
    ]);
    setHouses(h.data ?? []);
    setResults(r.data ?? []);
    setBonusPoints(b.data ?? []);
    setEvents(e.data ?? []);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useRealtimeSubscription('results', fetchData);
  useRealtimeSubscription('events', fetchData);

  const getHousePoints = (houseId: string) =>
    results.filter(r => r.house_id === houseId).reduce((s, r) => s + r.points, 0) +
    bonusPoints.filter(b => b.house_id === houseId).reduce((s, b) => s + b.points, 0);

  const leaderboard = houses.map(h => ({ house: h, points: getHousePoints(h.id) }))
    .sort((a, b) => b.points - a.points);

  const upcoming = events.filter(e => e.status === 'upcoming').length;
  const inProgress = events.filter(e => e.status === 'in_progress').length;
  const completed = events.filter(e => e.status === 'completed').length;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-white mb-6">Dashboard Overview</h1>

      <div className="grid gap-4 sm:grid-cols-3 mb-8">
        <div className="bg-slate-900 rounded-xl border border-slate-800 p-5">
          <div className="flex items-center gap-3 mb-2">
            <Calendar className="w-5 h-5 text-blue-400" />
            <span className="text-sm text-slate-400">Upcoming</span>
          </div>
          <p className="text-3xl font-bold tabular-nums text-white">{upcoming}</p>
        </div>
        <div className="bg-slate-900 rounded-xl border border-amber-500/20 p-5">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp className="w-5 h-5 text-amber-400" />
            <span className="text-sm text-slate-400">In Progress</span>
          </div>
          <p className="text-3xl font-bold tabular-nums text-amber-400">{inProgress}</p>
        </div>
        <div className="bg-slate-900 rounded-xl border border-emerald-500/20 p-5">
          <div className="flex items-center gap-3 mb-2">
            <Trophy className="w-5 h-5 text-emerald-400" />
            <span className="text-sm text-slate-400">Completed</span>
          </div>
          <p className="text-3xl font-bold tabular-nums text-emerald-400">{completed}</p>
        </div>
      </div>

      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 mb-8">
        <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
          <Award className="w-5 h-5 text-amber-400" /> Current Standings
        </h3>
        <div className="space-y-3">
          {leaderboard.map((entry, idx) => (
            <div key={entry.house.id} className="flex items-center gap-4">
              <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${
                idx === 0 ? 'bg-amber-500/20 text-amber-400' :
                idx === 1 ? 'bg-slate-400/20 text-slate-300' :
                idx === 2 ? 'bg-orange-500/20 text-orange-400' :
                'bg-slate-700 text-slate-400'
              }`}>{idx + 1}</span>
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.house.color }} />
              <span className="font-medium text-white flex-1">{entry.house.name}</span>
              <div className="w-48 h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: leaderboard[0]?.points ? `${(entry.points / leaderboard[0].points) * 100}%` : '0%',
                    backgroundColor: entry.house.color,
                  }}
                />
              </div>
              <span className="tabular-nums font-bold text-white w-16 text-right">{entry.points}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6">
        <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
          <Medal className="w-5 h-5 text-amber-400" /> Recent Results
        </h3>
        {results.length === 0 ? (
          <p className="text-slate-500 text-sm">No results entered yet. Go to Results to add the first one.</p>
        ) : (
          <div className="space-y-2">
            {results.slice(-5).reverse().map(r => (
              <div key={r.id} className="flex items-center gap-3 py-2 text-sm">
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                  r.position === 1 ? 'bg-amber-500/20 text-amber-400' :
                  r.position === 2 ? 'bg-slate-400/20 text-slate-300' :
                  'bg-orange-500/20 text-orange-400'
                }`}>{r.position}</span>
                <span className="text-slate-300">{r.events?.name ?? 'Event'}</span>
                <span className="ml-auto text-white tabular-nums">+{r.points}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
