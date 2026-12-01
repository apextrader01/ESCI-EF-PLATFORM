import React from 'react';
import { LogOut, User, Bell, ShieldCheck } from 'lucide-react';

interface HeaderProps {
  adminName?: string;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({ adminName, onLogout }) => {
  return (
    <header className="h-16 bg-slate-950/80 backdrop-blur-md border-b border-slate-800 px-6 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center space-x-3">
        <span className="text-xs bg-indigo-500/10 text-indigo-400 font-bold px-2.5 py-1 rounded-md border border-indigo-500/20">
          OPERATIONS DESK
        </span>
        <span className="text-xs text-slate-400">
          Fintech & Statutory Compliance Authority • Ernakulam, Kerala
        </span>
      </div>

      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-indigo-400 border border-slate-700">
            <User className="w-4 h-4" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-200 block leading-tight">
              {adminName || 'Admin Anjali Pillai'}
            </span>
            <span className="text-[10px] text-emerald-400 font-semibold">Super Admin (Clearance L3)</span>
          </div>
        </div>

        <button
          onClick={onLogout}
          className="p-2 text-slate-400 hover:text-rose-400 bg-slate-900 hover:bg-slate-800 rounded-lg border border-slate-800 transition-colors"
          title="Sign Out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
