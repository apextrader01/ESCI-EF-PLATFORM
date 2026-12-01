import React, { useState, useEffect } from 'react';
import { Sidebar, NavItem } from './components/Sidebar';
import { Header } from './components/Header';
import { ExecutiveDashboard } from './components/ExecutiveDashboard';
import { ApprovalCenter } from './components/ApprovalCenter';
import { StatutoryFilings } from './components/StatutoryFilings';
import { BillingCommissions } from './components/BillingCommissions';
import { AdminLogin } from './components/AdminLogin';
import { api } from './api';

export const App: React.FC = () => {
  const [currentNav, setCurrentNav] = useState<NavItem>('dashboard');
  const [stats, setStats] = useState<any>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showLogin, setShowLogin] = useState(false);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const [statsRes, meRes] = await Promise.all([
        api.getJson('/admin/dashboard'),
        api.getJson('/auth/me'),
      ]);

      if (statsRes.success && meRes.success) {
        if (meRes.user.role !== 'SUPER_ADMIN') {
          setShowLogin(true);
          return;
        }
        setStats(statsRes.stats);
        setCurrentUser(meRes.user);
      } else {
        setShowLogin(true);
      }
    } catch (err) {
      setShowLogin(true);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await api.postJson('/auth/logout', {});
    } catch (err) {
      // Ignore
    } finally {
      api.clearToken();
      setStats(null);
      setCurrentUser(null);
      setShowLogin(true);
    }
  };

  const handleLoginSuccess = () => {
    setShowLogin(false);
    fetchDashboard();
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-white p-6">
        <div className="w-12 h-12 rounded-2xl bg-indigo-600 animate-pulse flex items-center justify-center font-bold text-xl mb-3 shadow-lg shadow-indigo-600/40">
          SE
        </div>
        <p className="text-xs text-slate-400 font-semibold">Loading ShortEdge Operations Portal...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100 font-sans">
      {showLogin && <AdminLogin onLoginSuccess={handleLoginSuccess} />}

      <Sidebar
        currentNav={currentNav}
        onSelectNav={setCurrentNav}
        pendingL2Count={stats?.pendingReimbursementsL2}
        escalatedCount={stats?.escalatedGrievances}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header adminName={currentUser?.name} onLogout={handleLogout} />

        <main className="flex-1 overflow-y-auto">
          {currentNav === 'dashboard' && (
            <ExecutiveDashboard stats={stats || {}} onNavigateTab={(nav) => setCurrentNav(nav)} />
          )}
          {currentNav === 'approvals' && <ApprovalCenter />}
          {currentNav === 'statutory' && <StatutoryFilings />}
          {currentNav === 'billing' && <BillingCommissions />}
        </main>
      </div>
    </div>
  );
};
