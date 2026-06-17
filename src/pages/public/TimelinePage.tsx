import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { useRealtimeSubscription } from '../../hooks/useRealtime';
import { Clock, Search, Filter, Medal } from 'lucide-react';
import type { SportsEvent, Result, House } from '../../types';

export default function TimelinePage() {
  const [events, setEvents] = useState<SportsEvent[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [houses, setHouses] = useState<House[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  const fetchData = useCallback(async () => {
    const [eventsRes, resultsRes, housesRes] = await Promise.all([
      supabase.from('events').select('*').order('scheduled_time', { ascending: true, nullsFirst: false }),
      supabase.from('results').select('*, houses(*)').order('position'),
      supabase.from('houses').select('*'),
    ]);
    setEvents(eventsRes.data ?? []);
    setResults(resultsRes.data ?? []);
    setHouses(housesRes.data ?? []);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useRealtimeSubscription('events', fetchData);
  useRealtimeSubscription('results', fetchData);

  const completedEvents = events.filter(e => e.status === 'completed');
  const upcomingEvents = events.filter(e => e.status !== 'completed');

  const filtered = completedEvents.filter(e => {
    const matchCategory = categoryFilter === 'all' || e.category === categoryFilter;
    const matchSearch = e.name.toLowerCase().includes(search.toLowerCase());
    return matchCategory && matchSearch;
  });

  const getEventResults = (eventId: string) => results.filter(r => r.event_id === eventId);

  const formatTime = (date: string | null) => {
    if (!date) return '';
    return new Date(date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  const medalColors: Record<number, string> = {
    1: 'text-amber-400',
    2: 'text-slate-300',
    3: 'text-orange-400',
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="text-center mb-10">
        <div className="inline-flex items-center gap-3 mb-2">
          <Clock className="w-7 h-7 text-amber-400" />
          <h1 className="text-3xl font-bold">Event Timeline</h1>
        </div>
        <p className="text-slate-400">Everything that has happened so far</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-8">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search events..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-800 rounded-lg text-white text-sm placeholder-slate-500 focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-500" />
          {['all', 'boys', 'girls', 'mixed'].map(cat => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                categoryFilter === cat
                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                  : 'bg-slate-900 text-slate-400 border border-slate-800 hover:border-slate-700'
              }`}
            >
              {cat.charAt(0).toUpperCase() + cat.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 && completedEvents.length === 0 && (
        <div className="text-center py-16 text-slate-500">
          <Clock className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No completed events yet</p>
        </div>
      )}

      <div className="relative">
        <div className="absolute left-6 top-0 bottom-0 w-px bg-slate-800" />

        <div className="space-y-6">
          {filtered.map((event, idx) => {
            const eventResults = getEventResults(event.id);
            const houseMap = Object.fromEntries(houses.map(h => [h.id, h]));

            return (
              <div key={event.id} className="relative pl-16 animate-fade-in" style={{ animationDelay: `${idx * 80}ms` }}>
                <div className="absolute left-4 top-6 w-4 h-4 rounded-full border-2 border-amber-400 bg-slate-950 z-10" />

                <div className="bg-slate-900 rounded-xl border border-slate-800 p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="text-xs text-slate-500">
                        {formatTime(event.scheduled_time) || `Event ${idx + 1}`}
                      </p>
                      <h3 className="text-lg font-semibold text-white mt-0.5">{event.name}</h3>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                      event.category === 'boys' ? 'bg-blue-500/20 text-blue-400' :
                      event.category === 'girls' ? 'bg-pink-500/20 text-pink-400' :
                      'bg-purple-500/20 text-purple-400'
                    }`}>
                      {event.category}
                    </span>
                  </div>

                  {eventResults.length > 0 && (
                    <div className="space-y-2">
                      {eventResults.map(r => {
                        const house = houseMap[r.house_id];
                        return (
                          <div key={r.id} className="flex items-center gap-3">
                            <Medal className={`w-4 h-4 ${medalColors[r.position]}`} />
                            <span className="font-medium text-white">{house?.name ?? 'Unknown'}</span>
                            <span className="text-xs text-slate-500">(+{r.points} pts)</span>
                            {r.athlete_name && <span className="text-xs text-slate-400 ml-auto">{r.athlete_name}</span>}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {upcomingEvents.length > 0 && (
        <div className="mt-12">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-slate-400" /> Upcoming Events
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {upcomingEvents.map(event => (
              <div key={event.id} className="bg-slate-900 rounded-xl border border-slate-800 border-dashed p-4">
                <h4 className="font-medium text-white">{event.name}</h4>
                <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                  <span className={`px-2 py-0.5 rounded ${
                    event.category === 'boys' ? 'bg-blue-500/10 text-blue-400' :
                    event.category === 'girls' ? 'bg-pink-500/10 text-pink-400' :
                    'bg-purple-500/10 text-purple-400'
                  }`}>{event.category}</span>
                  <span>{event.type}</span>
                  {event.scheduled_time && <span>{formatTime(event.scheduled_time)}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
