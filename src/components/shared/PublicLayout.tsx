import { NavLink, Outlet } from 'react-router-dom';
import { Trophy, Clock, BarChart3, Shield, Maximize, Minimize, QrCode } from 'lucide-react';
import { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';

export default function PublicLayout() {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showQR, setShowQR] = useState(false);

  useEffect(() => {
    const handleChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleChange);
    return () => document.removeEventListener('fullscreenchange', handleChange);
  }, []);

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
      isActive
        ? 'bg-white/10 text-white'
        : 'text-slate-400 hover:text-white hover:bg-white/5'
    }`;

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <nav className="sticky top-0 z-50 bg-slate-900/80 backdrop-blur-xl border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <Trophy className="w-6 h-6 text-amber-400" />
              <span className="text-lg font-bold tracking-tight">VictoryTrack</span>
            </div>
            <div className="hidden sm:flex items-center gap-1">
              <NavLink to="/" className={navLinkClass} end>
                <Trophy className="w-4 h-4" /> Scoreboard
              </NavLink>
              <NavLink to="/timeline" className={navLinkClass}>
                <Clock className="w-4 h-4" /> Timeline
              </NavLink>
              <NavLink to="/stats" className={navLinkClass}>
                <BarChart3 className="w-4 h-4" /> Stats
              </NavLink>
              <NavLink to="/houses" className={navLinkClass}>
                <Shield className="w-4 h-4" /> Houses
              </NavLink>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowQR(!showQR)}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
                title="QR Code"
              >
                <QrCode className="w-5 h-5" />
              </button>
              <button
                onClick={toggleFullscreen}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
                title="Toggle Fullscreen"
              >
                {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
              </button>
              <NavLink
                to="/admin"
                className="ml-2 px-3 py-1.5 text-xs font-medium bg-amber-500/20 text-amber-400 rounded-lg hover:bg-amber-500/30 transition-colors"
              >
                Admin
              </NavLink>
            </div>
          </div>
          <div className="sm:hidden flex gap-1 pb-3 overflow-x-auto">
            <NavLink to="/" className={navLinkClass} end>
              <Trophy className="w-4 h-4" /> Scoreboard
            </NavLink>
            <NavLink to="/timeline" className={navLinkClass}>
              <Clock className="w-4 h-4" /> Timeline
            </NavLink>
            <NavLink to="/stats" className={navLinkClass}>
              <BarChart3 className="w-4 h-4" /> Stats
            </NavLink>
            <NavLink to="/houses" className={navLinkClass}>
              <Shield className="w-4 h-4" /> Houses
            </NavLink>
          </div>
        </div>
      </nav>

      {showQR && (
        <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-center justify-center" onClick={() => setShowQR(false)}>
          <div className="bg-white p-6 rounded-2xl text-center" onClick={e => e.stopPropagation()}>
            <p className="text-slate-900 font-semibold mb-3">Scan to view live scoreboard</p>
            <QRCodeSVG value={window.location.origin} size={200} />
            <p className="text-slate-500 text-sm mt-3">{window.location.origin}</p>
          </div>
        </div>
      )}

      <main>
        <Outlet />
      </main>
    </div>
  );
}
