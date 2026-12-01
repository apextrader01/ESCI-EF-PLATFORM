import React from 'react';
import { Languages, ShieldCheck, User } from 'lucide-react';
import { Language, i18n } from '../i18n';

interface HeaderProps {
  lang: Language;
  onToggleLang: () => void;
  workerName?: string;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({ lang, onToggleLang, workerName, onLogout }) => {
  const t = i18n[lang];

  return (
    <header className="sticky top-0 z-40 bg-slate-900 text-white px-4 py-3 shadow-md">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-400 flex items-center justify-center shadow-md shadow-emerald-900/40">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center space-x-1.5">
              <span className="font-extrabold text-base tracking-tight text-white">{t.appName}</span>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-semibold px-1.5 py-0.5 rounded border border-emerald-500/30">
                2026 EOR
              </span>
            </div>
            <p className="text-[11px] text-slate-400 truncate max-w-[170px]">{workerName || t.appSubtitle}</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {/* Global English / Malayalam Bilingual Toggle Switcher */}
          <button
            onClick={onToggleLang}
            className="flex items-center space-x-1 bg-slate-800 hover:bg-slate-700 active:scale-95 transition-all text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-700 text-emerald-300 shadow-sm"
            title="Toggle English / Malayalam"
          >
            <Languages className="w-3.5 h-3.5" />
            <span>{lang === 'en' ? 'മലയാളം' : 'English'}</span>
          </button>

          <button
            onClick={onLogout}
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-400 hover:text-rose-400 border border-slate-700 text-xs transition-colors"
            title={t.logout}
          >
            <User className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
