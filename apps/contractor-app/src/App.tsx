import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { BottomNav, TabKey } from './components/BottomNav';
import { DashboardTab } from './components/DashboardTab';
import { WorkforceTab } from './components/WorkforceTab';
import { ApprovalsTab } from './components/ApprovalsTab';
import { PayoutsTab } from './components/PayoutsTab';
import { LoginModal } from './components/LoginModal';
import { api } from './api';

export const App: React.FC = () => {
  const [currentTab, setCurrentTab] = useState<TabKey>('dashboard');
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showLogin, setShowLogin] = useState(false);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await api.getJson('/contractor/dashboard');
      if (res.success && res.dashboard) {
        setDashboardData(res.dashboard);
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
      setDashboardData(null);
      setShowLogin(true);
    }
  };

  const handleLoginSuccess = () => {
    setShowLogin(false);
    fetchDashboard();
  };

  if (loading) {
    return (
      <div className="mobile-container flex flex-col items-center justify-center min-h-screen bg-slate-900 text-white p-6">
        <div className="w-12 h-12 rounded-2xl bg-sky-500 animate-pulse flex items-center justify-center font-bold text-xl mb-3">
          SE
        </div>
        <p className="text-xs text-slate-400 font-semibold">Loading ShortEdge Contractor App...</p>
      </div>
    );
  }

  const contractor = dashboardData?.contractor;
  const pendingApprovalsCount = dashboardData?.stats?.pendingAttendanceCount || 0;

  return (
    <div className="mobile-container min-h-screen bg-slate-50 flex flex-col relative pb-16">
      {showLogin && <LoginModal onLoginSuccess={handleLoginSuccess} />}

      <Header
        businessName={contractor?.businessName}
        mode={contractor?.mode}
        onLogout={handleLogout}
      />

      <main className="flex-1 overflow-y-auto">
        {currentTab === 'dashboard' && (
          <DashboardTab
            data={dashboardData || {}}
            onNavigateTab={(tab) => setCurrentTab(tab)}
          />
        )}
        {currentTab === 'workforce' && <WorkforceTab />}
        {currentTab === 'approvals' && <ApprovalsTab />}
        {currentTab === 'payouts' && <PayoutsTab contractor={contractor} />}
      </main>

      <BottomNav
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        pendingCount={pendingApprovalsCount}
      />
    </div>
  );
};
