import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Shield, Trophy, Medal } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { House, Result, BonusPoint } from '../../types';

export default function HousesPage() {
  const [houses, setHouses] = useState<House[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [bonusPoints, setBonusPoints] = useState<BonusPoint[]>([]);

  useEffect(() => {
    Promise.all([
      supabase.from('houses').select('*').order('name'),
      supabase.from('results').select('*, houses(*)'),
      supabase.from('bonus_points').select('*, houses(*)'),
    ]).then(([h, r, b]) => {
      setHouses(h.data ?? []);
      setResults(r.data ?? []);
      setBonusPoints(b.data ?? []);
    });
  }, []);

  const getHouseStats = (houseId: string) => {
    const houseResults = results.filter(r => r.house_id === houseId);
    const houseBonus = bonusPoints.filter(b => b.house_id === houseId);
    const totalPoints = houseResults.reduce((s, r) => s + r.points, 0) + houseBonus.reduce((s, b) => s + b.points, 0);
    const gold = houseResults.filter(r => r.position === 1).length;
    const silver = houseResults.filter(r => r.position === 2).length;
    const bronze = houseResults.filter(r => r.position === 3).length;
    return { totalPoints, gold, silver, bronze, eventsParticipated: houseResults.length };
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="text-center mb-10">
        <div className="inline-flex items-center gap-3 mb-2">
          <Shield className="w-7 h-7 text-amber-400" />
          <h1 className="text-3xl font-bold">Houses</h1>
        </div>
        <p className="text-slate-400">Meet the competing houses</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        {houses.map(house => {
          const stats = getHouseStats(house.id);
          return (
            <Link
              key={house.id}
              to={`/house/${house.id}`}
              className="group bg-slate-900 rounded-2xl border border-slate-800 p-6 hover:border-opacity-60 transition-all duration-300 hover:shadow-lg"
              style={{ borderColor: house.color + '30' }}
            >
              <div className="flex items-start gap-4">
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl font-bold flex-shrink-0"
                  style={{ backgroundColor: house.color + '20', color: house.color }}
                >
                  {house.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-xl font-bold text-white group-hover:transition-colors" style={{ color: house.color }}>
                    {house.name} House
                  </h3>
                  {house.captain && <p className="text-sm text-slate-400 mt-0.5">Captain: {house.captain}</p>}
                  {house.motto && <p className="text-xs text-slate-500 mt-1 italic">"{house.motto}"</p>}
                </div>
              </div>

              <div className="grid grid-cols-4 gap-3 mt-5">
                <div className="text-center">
                  <p className="text-2xl font-bold tabular-nums text-white">{stats.totalPoints}</p>
                  <p className="text-xs text-slate-500">Points</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold tabular-nums text-amber-400">{stats.gold}</p>
                  <p className="text-xs text-slate-500 flex items-center justify-center gap-1"><Trophy className="w-3 h-3" /> Gold</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold tabular-nums text-slate-300">{stats.silver}</p>
                  <p className="text-xs text-slate-500 flex items-center justify-center gap-1"><Medal className="w-3 h-3" /> Silver</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold tabular-nums text-orange-400">{stats.bronze}</p>
                  <p className="text-xs text-slate-500 flex items-center justify-center gap-1"><Medal className="w-3 h-3" /> Bronze</p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
