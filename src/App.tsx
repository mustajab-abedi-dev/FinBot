import { useEffect, useState } from 'react';
import { HashRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Receipt, BarChart3, Sparkles, Settings, Shield,
  Menu, X
} from 'lucide-react';
import { seedDatabase } from './db/seed';
import DashboardPage from './pages/DashboardPage';
import TransactionsPage from './pages/TransactionsPage';
import AnalyticsPage from './pages/AnalyticsPage';
import RecommendPage from './pages/RecommendPage';
import SettingsPage from './pages/SettingsPage';

function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  // Close sidebar on nav on mobile
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const currentMonth = new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const pageTitle = (() => {
    switch (location.pathname) {
      case '/': return 'Dashboard';
      case '/transactions': return 'Transactions';
      case '/analytics': return 'Analytics';
      case '/recommend': return 'Smart Pay';
      case '/settings': return 'Settings';
      default: return 'FinBot';
    }
  })();

  return (
    <div className="app-layout">
      {/* Sidebar Overlay (mobile) */}
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">🏦</div>
          <span className="sidebar-logo-text">FinBot</span>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-nav-section">Main</div>
          <NavLink to="/" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
            <LayoutDashboard /> Dashboard
          </NavLink>
          <NavLink to="/transactions" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
            <Receipt /> Transactions
          </NavLink>
          <NavLink to="/analytics" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
            <BarChart3 /> Analytics
          </NavLink>

          <div className="sidebar-nav-section" style={{ marginTop: '8px' }}>Tools</div>
          <NavLink to="/recommend" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
            <Sparkles /> Smart Pay
          </NavLink>

          <div className="sidebar-nav-section" style={{ marginTop: '8px' }}>System</div>
          <NavLink to="/settings" className={({ isActive }) => `sidebar-nav-item ${isActive ? 'active' : ''}`}>
            <Settings /> Settings
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-privacy-badge">
            <Shield />
            Local-only mode · Data stays on device
          </div>
        </div>
      </aside>

      {/* Header */}
      <header className="header">
        <div className="header-left">
          <button className="header-menu-btn" onClick={() => setSidebarOpen(!sidebarOpen)}>
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <h1 className="header-title">{pageTitle}</h1>
        </div>
        <div className="header-right">
          <span className="header-month">{currentMonth}</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="main-content">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/recommend" element={<RecommendPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    seedDatabase().then(() => setReady(true));
  }, []);

  if (!ready) {
    return (
      <div style={{
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#0a0e17',
        color: '#10b981',
        fontFamily: 'Inter, sans-serif',
        fontSize: '1.1rem',
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>🏦</div>
          <div style={{ fontWeight: 600 }}>Loading FinBot...</div>
          <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '8px' }}>
            Setting up your personal finance cockpit
          </div>
        </div>
      </div>
    );
  }

  return (
    <HashRouter>
      <AppShell />
    </HashRouter>
  );
}
