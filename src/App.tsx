import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './lib/auth';
import PublicLayout from './components/shared/PublicLayout';
import AdminLayout from './components/shared/AdminLayout';
import ScoreboardPage from './pages/public/ScoreboardPage';
import TimelinePage from './pages/public/TimelinePage';
import StatsPage from './pages/public/StatsPage';
import HousesPage from './pages/public/HousesPage';
import HouseProfilePage from './pages/public/HouseProfilePage';
import LoginPage from './pages/public/LoginPage';
import AdminOverview from './pages/admin/AdminOverview';
import EventsPage from './pages/admin/EventsPage';
import ResultsPage from './pages/admin/ResultsPage';
import ScoringPage from './pages/admin/ScoringPage';
import AuditPage from './pages/admin/AuditPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<PublicLayout />}>
            <Route path="/" element={<ScoreboardPage />} />
            <Route path="/timeline" element={<TimelinePage />} />
            <Route path="/stats" element={<StatsPage />} />
            <Route path="/houses" element={<HousesPage />} />
            <Route path="/house/:id" element={<HouseProfilePage />} />
          </Route>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminOverview />} />
            <Route path="events" element={<EventsPage />} />
            <Route path="results" element={<ResultsPage />} />
            <Route path="scoring" element={<ScoringPage />} />
            <Route path="history" element={<AuditPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
