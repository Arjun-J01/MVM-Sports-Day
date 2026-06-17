import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Settings, Save } from 'lucide-react';
import type { ScoringConfig } from '../../types';

export default function ScoringPage() {
  const [config, setConfig] = useState<ScoringConfig[]>([]);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    supabase.from('scoring_config').select('*').order('position').then(({ data }) => {
      setConfig(data ?? []);
    });
  }, []);

  const handleSave = async () => {
    setLoading(true);
    setSaved(false);
    try {
      for (const c of config) {
        await supabase.from('scoring_config').update({ points: c.points }).eq('id', c.id);
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setLoading(false);
    }
  };

  const positionLabel = (pos: number) => pos === 1 ? '1st Place' : pos === 2 ? '2nd Place' : '3rd Place';
  const positionColor = (pos: number) => pos === 1 ? 'text-amber-400' : pos === 2 ? 'text-slate-300' : 'text-orange-400';

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-white flex items-center gap-2 mb-6">
        <Settings className="w-6 h-6 text-amber-400" /> Scoring Configuration
      </h1>

      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-6">
        <p className="text-sm text-slate-400 mb-6">
          Configure the points awarded for each position. Changes apply to future result entries only -- existing results keep their original points.
        </p>

        <div className="space-y-4">
          {config.map((c, idx) => (
            <div key={c.id} className="flex items-center gap-4">
              <span className={`w-28 text-sm font-semibold ${positionColor(c.position)}`}>
                {positionLabel(c.position)}
              </span>
              <div className="flex-1 flex items-center gap-3">
                <input
                  type="number"
                  min={0}
                  value={c.points}
                  onChange={e => {
                    const updated = [...config];
                    updated[idx] = { ...updated[idx], points: parseInt(e.target.value) || 0 };
                    setConfig(updated);
                  }}
                  className="w-24 px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white text-sm tabular-nums focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none"
                />
                <span className="text-sm text-slate-500">points</span>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 pt-4 border-t border-slate-800">
          <button
            onClick={handleSave}
            disabled={loading}
            className="flex items-center gap-2 px-6 py-2.5 bg-amber-500 text-slate-900 font-semibold rounded-lg hover:bg-amber-400 disabled:opacity-50 transition-colors text-sm"
          >
            <Save className="w-4 h-4" />
            {loading ? 'Saving...' : saved ? 'Saved!' : 'Save Configuration'}
          </button>
        </div>
      </div>

      <div className="mt-6 bg-slate-900/50 rounded-xl border border-slate-800/50 p-4">
        <h3 className="text-sm font-medium text-slate-300 mb-2">How Scoring Works</h3>
        <ul className="text-xs text-slate-500 space-y-1.5">
          <li>When you enter a result, the system looks up the points for each position from this config.</li>
          <li>Points are baked into each result at entry time. Changing config here does not update past results.</li>
          <li>To retroactively change points, delete the old result and re-enter it.</li>
        </ul>
      </div>
    </div>
  );
}
