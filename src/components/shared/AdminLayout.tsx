import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Trophy, Calendar, Medal, Settings, History, ArrowLeft, LogOut, BarChart3 } from 'lucide-react';
import { useAuth } from '../../lib/auth';

export default function AdminLayout() {
  const { isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-white mb-4">Admin Access Required</h2>
          <p className="text-slate-400 mb-6">Please sign in to access the admin dashboard.</p>
          <NavLink to="/login" className="px-6 py-3 bg-amber-500 text-slate-900 rounded-lg font-semibold hover:bg-amber-400 transition-colors">
            Sign In
          </NavLink>
        </div>
      </div>
    );
  }

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
      isActive
        ? 'bg-amber-500/20 text-amber-400'
        : 'text-slate-400 hover:text-white hover:bg-white/5'
    }`;

  return (
    <div className="min-h-screen bg-slate-950 text-white flex">
      <aside className="hidden lg:flex w-64 bg-slate-900 border-r border-slate-800 flex-col">
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <Trophy className="w-6 h-6 text-amber-400" />
            <span className="text-lg font-bold tracking-tight">VictoryTrack</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">Admin Dashboard</p>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          <NavLink to="/admin" className={navLinkClass} end>
            <BarChart3 className="w-4 h-4" /> Overview
          </NavLink>
          <NavLink to="/admin/events" className={navLinkClass}>
            <Calendar className="w-4 h-4" /> Events
          </NavLink>
          <NavLink to="/admin/results" className={navLinkClass}>
            <Medal className="w-4 h-4" /> Results
          </NavLink>
          <NavLink to="/admin/scoring" className={navLinkClass}>
            <Settings className="w-4 h-4" /> Scoring
          </NavLink>
          <NavLink to="/admin/history" className={navLinkClass}>
            <History className="w-4 h-4" /> Audit Log
          </NavLink>
        </nav>
        <div className="p-4 border-t border-slate-800 space-y-2">
          <NavLink to="/" className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-white/5 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Scoreboard
          </NavLink>
          <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors w-full">
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col">
        <header className="lg:hidden sticky top-0 z-50 bg-slate-900/80 backdrop-blur-xl border-b border-slate-800 px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Trophy className="w-5 h-5 text-amber-400" />
              <span className="font-bold">Admin</span>
            </div>
            <div className="flex items-center gap-2">
              <NavLink to="/" className="p-2 text-slate-400 hover:text-white"><ArrowLeft className="w-5 h-5" /></NavLink>
              <button onClick={handleLogout} className="p-2 text-red-400 hover:text-red-300"><LogOut className="w-5 h-5" /></button>
            </div>
          </div>
          <nav className="flex gap-1 mt-2 overflow-x-auto pb-1">
            <NavLink to="/admin" className={navLinkClass} end>
              <BarChart3 className="w-4 h-4" /> Overview
            </NavLink>
            <NavLink to="/admin/events" className={navLinkClass}>
              <Calendar className="w-4 h-4" /> Events
            </NavLink>
            <NavLink to="/admin/results" className={navLinkClass}>
              <Medal className="w-4 h-4" /> Results
            </NavLink>
            <NavLink to="/admin/scoring" className={navLinkClass}>
              <Settings className="w-4 h-4" /> Scoring
            </NavLink>
            <NavLink to="/admin/history" className={navLinkClass}>
              <History className="w-4 h-4" /> Audit
            </NavLink>
          </nav>
        </header>
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
