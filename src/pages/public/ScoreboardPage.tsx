import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { useRealtimeSubscription, useAnimatedValue } from '../../hooks/useRealtime';
import { Trophy, Medal, TrendingUp, Megaphone, X } from 'lucide-react';
import type { House, Result, BonusPoint, Announcement, LeaderboardEntry } from '../../types';
import { Link } from 'react-router-dom';

function AnimatedNumber({ value }: { value: number }) {
  const animated = useAnimatedValue(value);
  return <span className="tabular-nums">{animated}</span>;
}

function MedalIcon({ type }: { type: 'gold' | 'silver' | 'bronze' }) {
  const colors = {
    gold: 'text-amber-400',
    silver: 'text-slate-300',
    bronze: 'text-orange-400',
  };
  return <Medal className={`w-4 h-4 ${colors[type]}`} />;
}

export default function ScoreboardPage() {
  const [houses, setHouses] = useState<House[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [bonusPoints, setBonusPoints] = useState<BonusPoint[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [activeAnnouncement, setActiveAnnouncement] = useState<Announcement | null>(null);
  const [eventsCompleted, setEventsCompleted] = useState(0);
  const [eventsTotal, setEventsTotal] = useState(0);

  const fetchData = useCallback(async () => {
    const [housesRes, resultsRes, bonusRes, announcementsRes, eventsRes] = await Promise.all([
      supabase.from('houses').select('*').order('name'),
      supabase.from('results').select('*, houses(*)'),
      supabase.from('bonus_points').select('*, houses(*)'),
      supabase.from('announcements').select('*').eq('is_active', true).order('created_at', { ascending: false }).limit(5),
      supabase.from('events').select('status'),
    ]);

    setHouses(housesRes.data ?? []);
    setResults(resultsRes.data ?? []);
    setBonusPoints(bonusRes.data ?? []);
    setAnnouncements(announcementsRes.data ?? []);
    const events = eventsRes.data ?? [];
    setEventsCompleted(events.filter(e => e.status === 'completed').length);
    setEventsTotal(events.length);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  useRealtimeSubscription('results', fetchData);
  useRealtimeSubscription('bonus_points', fetchData);
  useRealtimeSubscription('announcements', fetchData);
  useRealtimeSubscription('events', fetchData);

  useEffect(() => {
    if (announcements.length > 0) {
      const latest = announcements[0];
      setActiveAnnouncement(latest);
      const timer = setTimeout(() => setActiveAnnouncement(null), 8000);
      return () => clearTimeout(timer);
    }
  }, [announcements]);

  const computeLeaderboard = (): LeaderboardEntry[] => {
    return houses.map(house => {
      const houseResults = results.filter(r => r.house_id === house.id);
      const houseBonus = bonusPoints.filter(b => b.house_id === house.id);
      const totalPoints = houseResults.reduce((sum, r) => sum + r.points, 0) + houseBonus.reduce((sum, b) => sum + b.points, 0);
      const goldCount = houseResults.filter(r => r.position === 1).length;
      const silverCount = houseResults.filter(r => r.position === 2).length;
      const bronzeCount = houseResults.filter(r => r.position === 3).length;
      return { house, totalPoints, goldCount, silverCount, bronzeCount, rank: 0 };
    })
      .sort((a, b) => b.totalPoints - a.totalPoints || b.goldCount - a.goldCount || b.silverCount - a.silverCount)
      .map((entry, idx) => ({ ...entry, rank: idx + 1 }));
  };

  const leaderboard = computeLeaderboard();
  const champion = leaderboard[0];
  const recentResult = results.length > 0 ? results[results.length - 1] : null;

  const rankBadge = (rank: number) => {
    if (rank === 1) return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
    if (rank === 2) return 'bg-slate-400/20 text-slate-300 border-slate-400/30';
    if (rank === 3) return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
    return 'bg-slate-700/50 text-slate-400 border-slate-600';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {activeAnnouncement && (
        <div className="fixed top-20 right-4 z-50 max-w-sm animate-slide-in">
          <div className="bg-slate-800 border border-amber-500/30 rounded-xl p-4 shadow-2xl shadow-amber-500/10">
            <div className="flex items-start gap-3">
              <Megaphone className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-amber-400 font-semibold text-sm">{activeAnnouncement.title}</p>
                <p className="text-slate-300 text-sm mt-1">{activeAnnouncement.message}</p>
              </div>
              <button onClick={() => setActiveAnnouncement(null)} className="text-slate-500 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="text-center mb-10">
        <div className="inline-flex items-center gap-3 mb-4">
          <Trophy className="w-8 h-8 text-amber-400" />
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">House Championship</h1>
        </div>
        <div className="flex items-center justify-center gap-4 text-sm text-slate-400">
          <span className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            {eventsCompleted} / {eventsTotal} events completed
          </span>
          <div className="w-32 h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-amber-400 rounded-full transition-all duration-700"
              style={{ width: eventsTotal > 0 ? `${(eventsCompleted / eventsTotal) * 100}%` : '0%' }}
            />
          </div>
        </div>
      </div>

      {champion && (
        <div className="mb-8 relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-500/10 to-transparent border border-amber-500/20 p-6 sm:p-8">
          <div className="absolute top-0 right-0 w-40 h-40 bg-amber-500/5 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="relative flex items-center gap-4 sm:gap-6">
            <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-2xl flex items-center justify-center text-3xl sm:text-4xl font-bold"
              style={{ backgroundColor: champion.house.color + '20', color: champion.house.color, border: `2px solid ${champion.house.color}40` }}>
              1
            </div>
            <div>
              <p className="text-amber-400 text-sm font-medium mb-1">Current Leader</p>
              <h2 className="text-2xl sm:text-3xl font-bold" style={{ color: champion.house.color }}>
                {champion.house.name} House
              </h2>
              <p className="text-3xl sm:text-4xl font-bold text-white tabular-nums mt-1">
                <AnimatedNumber value={champion.totalPoints} /> pts
              </p>
            </div>
            <div className="ml-auto hidden sm:flex items-center gap-4 text-sm">
              <span className="flex items-center gap-1 text-amber-400"><MedalIcon type="gold" /> {champion.goldCount}</span>
              <span className="flex items-center gap-1 text-slate-300"><MedalIcon type="silver" /> {champion.silverCount}</span>
              <span className="flex items-center gap-1 text-orange-400"><MedalIcon type="bronze" /> {champion.bronzeCount}</span>
            </div>
          </div>
        </div>
      )}

      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="font-semibold text-lg">Live Rankings</h3>
          <span className="text-xs text-slate-500">Auto-updating</span>
        </div>
        <div className="divide-y divide-slate-800">
          {leaderboard.map((entry) => (
            <Link
              to={`/house/${entry.house.id}`}
              key={entry.house.id}
              className="flex items-center gap-4 px-6 py-5 hover:bg-white/[0.02] transition-colors group"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold border ${rankBadge(entry.rank)}`}>
                {entry.rank}
              </div>
              <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: entry.house.color }} />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-white group-hover:text-amber-400 transition-colors">
                  {entry.house.name} House
                </p>
                <div className="flex items-center gap-3 text-xs text-slate-500 mt-0.5">
                  <span className="flex items-center gap-1"><MedalIcon type="gold" /> {entry.goldCount}</span>
                  <span className="flex items-center gap-1"><MedalIcon type="silver" /> {entry.silverCount}</span>
                  <span className="flex items-center gap-1"><MedalIcon type="bronze" /> {entry.bronzeCount}</span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold tabular-nums text-white">
                  <AnimatedNumber value={entry.totalPoints} />
                </p>
                <p className="text-xs text-slate-500">points</p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {recentResult && (
        <div className="mt-8 bg-slate-900 rounded-2xl border border-slate-800 p-6">
          <h3 className="text-sm font-medium text-slate-400 mb-3">Latest Result</h3>
          <div className="text-white font-semibold">
            {recentResult.events?.name ?? 'Event'}
          </div>
          <div className="mt-2 text-sm text-slate-300">
            Position {recentResult.position} - {recentResult.houses?.name ?? 'House'} (+{recentResult.points})
          </div>
        </div>
      )}

      {leaderboard.length === 0 && (
        <div className="text-center py-20 text-slate-500">
          <Trophy className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p className="text-lg">No results yet</p>
          <p className="text-sm mt-1">Results will appear here once the admin enters them.</p>
        </div>
      )}
    </div>
  );
}
