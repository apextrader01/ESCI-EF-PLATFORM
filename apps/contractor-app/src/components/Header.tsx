import React from 'react';
import { Building2, ShieldCheck, LogOut } from 'lucide-react';

interface HeaderProps {
  businessName?: string;
  mode?: string;
  onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({ businessName, mode, onLogout }) => {
  const isGst = mode === 'GST_EOR';

  return (
    <header className="sticky top-0 z-40 bg-slate-900 text-white px-4 py-3 shadow-md">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-600 to-indigo-500 flex items-center justify-center shadow-md">
            <Building2 className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center space-x-1.5">
              <span className="font-extrabold text-sm tracking-tight text-white truncate max-w-[170px]">
                {businessName || 'Contractor Portal'}
              </span>
              <span
                className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                  isGst
                    ? 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                    : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                }`}
              >
                {isGst ? 'GST EOR (₹500)' : 'NON-GST SAAS (₹250)'}
              </span>
            </div>
            <p className="text-[10px] text-slate-400">Payroll, Attendance & Statutory Compliance</p>
          </div>
        </div>

        <button
          onClick={onLogout}
          className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-rose-400 flex items-center justify-center border border-slate-700 transition-colors"
          title="Logout"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
