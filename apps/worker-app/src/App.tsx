import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { BottomNav, TabKey } from './components/BottomNav';
import { HomeTab } from './components/HomeTab';
import { AttendanceTab } from './components/AttendanceTab';
import { PayslipsTab } from './components/PayslipsTab';
import { ProfileTab } from './components/ProfileTab';
import { ServicesTab } from './components/ServicesTab';
import { LoginModal } from './components/LoginModal';
import { Language, i18n } from './i18n';
import { api } from './api';

export const App: React.FC = () => {
  const [lang, setLang] = useState<Language>('ml'); // Default to Malayalam as per Kerala worker requirements
  const [currentTab, setCurrentTab] = useState<TabKey>('home');
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showLogin, setShowLogin] = useState(false);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await api.getJson('/worker/dashboard');
      if (res.success && res.dashboard) {
        setDashboardData(res.dashboard);
        if (res.dashboard.worker?.language) {
          setLang(res.dashboard.worker.language);
        }
      } else {
        setShowLogin(true);
      }
    } catch (err) {
      setShowLogin(true);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleLang = async () => {
    const nextLang: Language = lang === 'en' ? 'ml' : 'en';
    setLang(nextLang);
    try {
      await api.request('/auth/language', {
        method: 'PATCH',
        body: JSON.stringify({ language: nextLang }),
      });
    } catch (err) {
      // Local state is updated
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

  const handleLoginSuccess = (user: any) => {
    setShowLogin(false);
    if (user.language) setLang(user.language);
    fetchDashboard();
  };

  if (loading) {
    return (
      <div className="mobile-container flex flex-col items-center justify-center min-h-screen bg-slate-900 text-white p-6">
        <div className="w-12 h-12 rounded-2xl bg-emerald-500 animate-pulse flex items-center justify-center font-bold text-xl mb-3">
          SE
        </div>
        <p className="text-xs text-slate-400 font-semibold">Loading ShortEdge Worker App...</p>
      </div>
    );
  }

  return (
    <div className="mobile-container min-h-screen bg-slate-50 flex flex-col relative pb-16">
      {showLogin && <LoginModal lang={lang} onLoginSuccess={handleLoginSuccess} />}

      <Header
        lang={lang}
        onToggleLang={handleToggleLang}
        workerName={dashboardData?.worker?.name}
        onLogout={handleLogout}
      />

      <main className="flex-1 overflow-y-auto">
        {currentTab === 'home' && (
          <HomeTab
            data={dashboardData || {}}
            lang={lang}
            onNavigateTab={(tab) => setCurrentTab(tab)}
          />
        )}
        {currentTab === 'attendance' && <AttendanceTab lang={lang} />}
        {currentTab === 'payslips' && <PayslipsTab lang={lang} />}
        {currentTab === 'profile' && <ProfileTab lang={lang} />}
        {currentTab === 'services' && <ServicesTab lang={lang} />}
      </main>

      <BottomNav currentTab={currentTab} onSelectTab={setCurrentTab} lang={lang} />
    </div>
  );
};
