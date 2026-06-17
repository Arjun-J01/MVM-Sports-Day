import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { BarChart3, Trophy, Medal, TrendingUp } from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell,
} from 'recharts';
import type { House, Result, BonusPoint, SportsEvent } from '../../types';

const MEDAL_COLORS = ['#EAB308', '#94A3B8', '#F97316'];

export default function StatsPage() {
  const [houses, setHouses] = useState<House[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [bonusPoints, setBonusPoints] = useState<BonusPoint[]>([]);
  const [events, setEvents] = useState<SportsEvent[]>([]);

  useEffect(() => {
    Promise.all([
      supabase.from('houses').select('*').order('name'),
      supabase.from('results').select('*, houses(*)').order('created_at'),
      supabase.from('bonus_points').select('*'),
      supabase.from('events').select('*').order('scheduled_time', { ascending: true, nullsFirst: false }),
    ]).then(([h, r, b, e]) => {
      setHouses(h.data ?? []);
      setResults(r.data ?? []);
      setBonusPoints(b.data ?? []);
      setEvents(e.data ?? []);
    });
  }, []);

  const getHouseStats = (houseId: string) => {
    const hr = results.filter(r => r.house_id === houseId);
    const hb = bonusPoints.filter(b => b.house_id === houseId);
    return {
      totalPoints: hr.reduce((s, r) => s + r.points, 0) + hb.reduce((s, b) => s + b.points, 0),
      gold: hr.filter(r => r.position === 1).length,
      silver: hr.filter(r => r.position === 2).length,
      bronze: hr.filter(r => r.position === 3).length,
      events: hr.length,
      winPct: hr.length > 0 ? Math.round((hr.filter(r => r.position === 1).length / hr.length) * 100) : 0,
    };
  };

  const completedEvents = events.filter(e => e.status === 'completed');

  const pointGrowthData = completedEvents.map((event, idx) => {
    const entry: Record<string, string | number> = { name: event.name.length > 12 ? event.name.substring(0, 12) + '..' : event.name };
    const eventsUpToHere = completedEvents.slice(0, idx + 1);
    houses.forEach(h => {
      const cumPoints = results.filter(r => r.house_id === h.id && eventsUpToHere.some(e => e.id === r.event_id)).reduce((s, r) => s + r.points, 0);
      const cumBonus = bonusPoints.filter(b => b.house_id === h.id && new Date(b.created_at) <= new Date(event.completed_at || event.scheduled_time || '')).reduce((s, b) => s + b.points, 0);
      entry[h.name] = cumPoints + cumBonus;
    });
    return entry;
  });

  const comparisonData = houses.map(h => {
    const stats = getHouseStats(h.id);
    return { name: h.name, Points: stats.totalPoints, Gold: stats.gold, Silver: stats.silver, Bronze: stats.bronze };
  });

  const overallMedalData = [
    { name: 'Gold', value: results.filter(r => r.position === 1).length },
    { name: 'Silver', value: results.filter(r => r.position === 2).length },
    { name: 'Bronze', value: results.filter(r => r.position === 3).length },
  ].filter(d => d.value > 0);

  const mostSuccessfulHouse = houses.reduce((best, h) => {
    const stats = getHouseStats(h.id);
    const bestStats = getHouseStats(best.id);
    return stats.gold > bestStats.gold || (stats.gold === bestStats.gold && stats.totalPoints > bestStats.totalPoints) ? h : best;
  }, houses[0]);

  const mostCompetitiveEvent = completedEvents
    .map(event => {
      const eventResults = results.filter(r => r.event_id === event.id).sort((a, b) => a.position - b.position);
      if (eventResults.length < 2) return null;
      const gap = Math.abs(eventResults[0].points - eventResults[eventResults.length - 1].points);
      return { event, gap };
    })
    .filter(Boolean)
    .sort((a, b) => (a?.gap ?? 0) - (b?.gap ?? 0))[0]?.event;

  const tooltipStyle = { backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="text-center mb-10">
        <div className="inline-flex items-center gap-3 mb-2">
          <BarChart3 className="w-7 h-7 text-amber-400" />
          <h1 className="text-3xl font-bold">Statistics</h1>
        </div>
        <p className="text-slate-400">Deep dive into the competition</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        {houses.map(h => {
          const stats = getHouseStats(h.id);
          return (
            <div key={h.id} className="bg-slate-900 rounded-xl border border-slate-800 p-5" style={{ borderColor: h.color + '30' }}>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm" style={{ backgroundColor: h.color + '20', color: h.color }}>
                  {h.name.charAt(0)}
                </div>
                <span className="font-semibold text-white">{h.name}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-lg font-bold tabular-nums text-amber-400">{stats.gold}</p>
                  <p className="text-[10px] text-slate-500">Gold</p>
                </div>
                <div>
                  <p className="text-lg font-bold tabular-nums text-slate-300">{stats.silver}</p>
                  <p className="text-[10px] text-slate-500">Silver</p>
                </div>
                <div>
                  <p className="text-lg font-bold tabular-nums text-orange-400">{stats.bronze}</p>
                  <p className="text-[10px] text-slate-500">Bronze</p>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-slate-800 flex justify-between">
                <span className="text-sm text-slate-400">{stats.totalPoints} pts</span>
                <span className="text-sm text-emerald-400">{stats.winPct}% wins</span>
              </div>
            </div>
          );
        })}
      </div>

      {pointGrowthData.length > 1 && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6 mb-8">
          <h3 className="font-semibold text-white mb-4">Point Growth</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={pointGrowthData}>
              <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={{ stroke: '#334155' }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={{ stroke: '#334155' }} />
              <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: '#94a3b8' }} />
              <Legend />
              {houses.map(h => (
                <Line key={h.id} type="monotone" dataKey={h.name} stroke={h.color} strokeWidth={2} dot={{ fill: h.color, r: 3 }} />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-2 mb-8">
        {comparisonData.length > 0 && (
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6">
            <h3 className="font-semibold text-white mb-4">House Comparison</h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={comparisonData}>
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} axisLine={{ stroke: '#334155' }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={{ stroke: '#334155' }} />
                <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: '#94a3b8' }} />
                <Legend />
                <Bar dataKey="Points" fill="#EAB308" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Gold" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Silver" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Bronze" fill="#F97316" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {overallMedalData.length > 0 && (
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6">
            <h3 className="font-semibold text-white mb-4">Medal Distribution</h3>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={overallMedalData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                  {overallMedalData.map((_, idx) => (
                    <Cell key={idx} fill={MEDAL_COLORS[idx]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {mostSuccessfulHouse && (
          <div className="bg-slate-900 rounded-2xl border border-amber-500/20 p-6" style={{ borderColor: mostSuccessfulHouse.color + '30' }}>
            <div className="flex items-center gap-3 mb-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              <h3 className="font-semibold text-white">Most Successful House</h3>
            </div>
            <p className="text-2xl font-bold" style={{ color: mostSuccessfulHouse.color }}>{mostSuccessfulHouse.name}</p>
            <p className="text-sm text-slate-400 mt-1">
              {getHouseStats(mostSuccessfulHouse.id).gold} gold medals, {getHouseStats(mostSuccessfulHouse.id).totalPoints} points
            </p>
          </div>
        )}

        {mostCompetitiveEvent && (
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6">
            <div className="flex items-center gap-3 mb-2">
              <TrendingUp className="w-5 h-5 text-emerald-400" />
              <h3 className="font-semibold text-white">Most Competitive Event</h3>
            </div>
            <p className="text-2xl font-bold text-white">{mostCompetitiveEvent.name}</p>
            <p className="text-sm text-slate-400 mt-1">
              {mostCompetitiveEvent.category} - {mostCompetitiveEvent.type}
            </p>
          </div>
        )}

        {houses.map(h => {
          const bestEventResult = results.filter(r => r.house_id === h.id && r.position === 1)
            .sort((a, b) => b.points - a.points)[0];
          if (!bestEventResult) return null;
          const bestEvent = events.find(e => e.id === bestEventResult.event_id);
          return (
            <div key={h.id} className="bg-slate-900 rounded-2xl border border-slate-800 p-6">
              <div className="flex items-center gap-3 mb-2">
                <Medal className="w-5 h-5" style={{ color: h.color }} />
                <h3 className="font-semibold text-white">{h.name} - Best Event</h3>
              </div>
              <p className="text-xl font-bold text-white">{bestEvent?.name ?? 'Event'}</p>
              <p className="text-sm text-slate-400 mt-1">+{bestEventResult.points} points (1st place)</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
