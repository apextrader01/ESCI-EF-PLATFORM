import React from 'react';
import { Home, CalendarCheck, FileText, UserCircle2, Sparkles } from 'lucide-react';
import { Language, i18n } from '../i18n';

export type TabKey = 'home' | 'attendance' | 'payslips' | 'profile' | 'services';

interface BottomNavProps {
  currentTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  lang: Language;
}

export const BottomNav: React.FC<BottomNavProps> = ({ currentTab, onSelectTab, lang }) => {
  const t = i18n[lang];

  const tabs: Array<{ key: TabKey; label: string; icon: React.ReactNode }> = [
    { key: 'home', label: t.home, icon: <Home className="w-5 h-5" /> },
    { key: 'attendance', label: t.attendance, icon: <CalendarCheck className="w-5 h-5" /> },
    { key: 'payslips', label: t.payslips, icon: <FileText className="w-5 h-5" /> },
    { key: 'profile', label: t.profile, icon: <UserCircle2 className="w-5 h-5" /> },
    { key: 'services', label: t.services, icon: <Sparkles className="w-5 h-5" /> },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 max-w-[480px] mx-auto bg-white/95 backdrop-blur-md border-t border-slate-200 z-50 px-2 py-1.5 shadow-lg">
      <div className="grid grid-cols-5 gap-1">
        {tabs.map((tab) => {
          const isActive = currentTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => onSelectTab(tab.key)}
              className={`flex flex-col items-center justify-center py-1 rounded-xl transition-all ${
                isActive
                  ? 'text-emerald-700 font-bold bg-emerald-50/80 scale-105'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <div className={`${isActive ? 'stroke-[2.5]' : 'stroke-[1.8]'}`}>{tab.icon}</div>
              <span className="text-[10px] mt-0.5 tracking-tight truncate max-w-[65px]">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
