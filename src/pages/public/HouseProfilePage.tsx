import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useParams, Link } from 'react-router-dom';
import { Shield, Trophy, Medal, ArrowLeft, TrendingUp } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import type { House, Result, BonusPoint, SportsEvent } from '../../types';

export default function HouseProfilePage() {
  const { id } = useParams<{ id: string }>();
  const [house, setHouse] = useState<House | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [bonusPoints, setBonusPoints] = useState<BonusPoint[]>([]);
  const [allEvents, setAllEvents] = useState<SportsEvent[]>([]);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      supabase.from('houses').select('*').eq('id', id).maybeSingle(),
      supabase.from('results').select('*, houses(*)').eq('house_id', id).order('created_at'),
      supabase.from('bonus_points').select('*').eq('house_id', id),
      supabase.from('events').select('*').order('scheduled_time', { ascending: true, nullsFirst: false }),
    ]).then(([h, r, b, e]) => {
      setHouse(h.data);
      setResults(r.data ?? []);
      setBonusPoints(b.data ?? []);
      setAllEvents(e.data ?? []);
    });
  }, [id]);

  if (!house) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center text-slate-500">
        <Shield className="w-12 h-12 mx-auto mb-4 opacity-50" />
        <p>House not found</p>
        <Link to="/houses" className="text-amber-400 hover:underline mt-2 inline-block">Back to Houses</Link>
      </div>
    );
  }

  const totalPoints = results.reduce((s, r) => s + r.points, 0) + bonusPoints.reduce((s, b) => s + b.points, 0);
  const goldCount = results.filter(r => r.position === 1).length;
  const silverCount = results.filter(r => r.position === 2).length;
  const bronzeCount = results.filter(r => r.position === 3).length;
  const winPercentage = results.length > 0 ? Math.round((goldCount / results.length) * 100) : 0;
  const recentWins = results.filter(r => r.position === 1).slice(-5).reverse();

  const completedEvents = allEvents.filter(e => e.status === 'completed');
  const pointGrowth = completedEvents.map((event, idx) => {
    const cumulativePoints = completedEvents.slice(0, idx + 1).reduce((sum, ev) => {
      return sum + results.filter(r => r.event_id === ev.id).reduce((s, r) => s + r.points, 0);
    }, 0);
    const bonusUpToHere = bonusPoints.filter(b => {
      return new Date(b.created_at) <= new Date(event.completed_at || event.scheduled_time || '');
    }).reduce((s, b) => s + b.points, 0);
    return { name: event.name.length > 15 ? event.name.substring(0, 15) + '...' : event.name, points: cumulativePoints + bonusUpToHere };
  });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link to="/houses" className="inline-flex items-center gap-2 text-slate-400 hover:text-white text-sm mb-6 transition-colors">
        <ArrowLeft className="w-4 h-4" /> All Houses
      </Link>

      <div className="relative overflow-hidden rounded-2xl p-6 sm:p-8 mb-8"
        style={{ backgroundColor: house.color + '10', border: `1px solid ${house.color}30` }}>
        <div className="absolute top-0 right-0 w-60 h-60 rounded-full -translate-y-1/2 translate-x-1/2"
          style={{ backgroundColor: house.color + '08' }} />
        <div className="relative flex items-center gap-5">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl flex items-center justify-center text-3xl sm:text-4xl font-bold"
            style={{ backgroundColor: house.color + '20', color: house.color }}>
            {house.name.charAt(0)}
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold" style={{ color: house.color }}>{house.name} House</h1>
            {house.captain && <p className="text-slate-400 mt-1">Captain: {house.captain}</p>}
            {house.motto && <p className="text-slate-500 text-sm italic mt-1">"{house.motto}"</p>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mb-8">
        {[
          { label: 'Points', value: totalPoints, color: 'text-white' },
          { label: 'Gold', value: goldCount, color: 'text-amber-400', icon: Trophy },
          { label: 'Silver', value: silverCount, color: 'text-slate-300', icon: Medal },
          { label: 'Bronze', value: bronzeCount, color: 'text-orange-400', icon: Medal },
          { label: 'Win %', value: `${winPercentage}%`, color: 'text-emerald-400', icon: TrendingUp },
        ].map(stat => (
          <div key={stat.label} className="bg-slate-900 rounded-xl border border-slate-800 p-4 text-center">
            <p className={`text-2xl font-bold tabular-nums ${stat.color}`}>{stat.value}</p>
            <p className="text-xs text-slate-500 mt-1 flex items-center justify-center gap-1">
              {stat.icon && <stat.icon className="w-3 h-3" />} {stat.label}
            </p>
          </div>
        ))}
      </div>

      {pointGrowth.length > 1 && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 mb-8">
          <h3 className="font-semibold text-white mb-4">Points Progression</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={pointGrowth}>
              <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={{ stroke: '#334155' }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={{ stroke: '#334155' }} />
              <Tooltip
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                labelStyle={{ color: '#94a3b8' }}
                itemStyle={{ color: house.color }}
              />
              <Line type="monotone" dataKey="points" stroke={house.color} strokeWidth={2.5} dot={{ fill: house.color, r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {recentWins.length > 0 && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 mb-8">
          <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" /> Recent Wins
          </h3>
          <div className="space-y-2">
            {recentWins.map(r => (
              <div key={r.id} className="flex items-center gap-3 py-2 px-3 bg-amber-500/5 rounded-lg">
                <Trophy className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <span className="text-white text-sm font-medium">{r.events?.name ?? 'Event'}</span>
                <span className="text-amber-400 text-xs ml-auto">+{r.points} pts</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {results.length > 0 && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6">
          <h3 className="font-semibold text-white mb-4">All Results</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-slate-500 text-xs border-b border-slate-800">
                  <th className="text-left py-2 font-medium">Event</th>
                  <th className="text-center py-2 font-medium">Position</th>
                  <th className="text-center py-2 font-medium">Points</th>
                  <th className="text-right py-2 font-medium">Athlete</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {results.map(r => (
                  <tr key={r.id}>
                    <td className="py-2.5 text-white">{r.events?.name ?? 'Event'}</td>
                    <td className="py-2.5 text-center">
                      <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                        r.position === 1 ? 'bg-amber-500/20 text-amber-400' :
                        r.position === 2 ? 'bg-slate-400/20 text-slate-300' :
                        'bg-orange-500/20 text-orange-400'
                      }`}>{r.position}</span>
                    </td>
                    <td className="py-2.5 text-center tabular-nums text-white">+{r.points}</td>
                    <td className="py-2.5 text-right text-slate-400">{r.athlete_name || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
