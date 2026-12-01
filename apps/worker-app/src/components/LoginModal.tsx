import React, { useState } from 'react';
import { ShieldCheck, Phone, Lock, ArrowRight, UserCheck } from 'lucide-react';
import { Language, i18n } from '../i18n';
import { api } from '../api';

interface LoginModalProps {
  lang: Language;
  onLoginSuccess: (user: any) => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ lang, onLoginSuccess }) => {
  const t = i18n[lang];
  const [phone, setPhone] = useState('9847333001'); // Suresh Kumar
  const [password, setPassword] = useState('password123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');
      const res = await api.postJson('/auth/login', { phone, password });
      if (res.success && res.tokens) {
        api.setToken(res.tokens.accessToken);
        onLoginSuccess(res.user);
      } else {
        setError(res.message || 'Login failed');
      }
    } catch (err: any) {
      setError('Connection error or invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickSelect = (p: string) => {
    setPhone(p);
    setPassword('password123');
  };

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl border border-slate-100">
        <div className="text-center space-y-1">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-400 text-white flex items-center justify-center mx-auto shadow-lg shadow-emerald-600/30">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-black text-slate-900 pt-1">{t.loginTitle}</h2>
          <p className="text-xs text-slate-500">{t.loginDesc}</p>
        </div>

        {error && (
          <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl text-center font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-3">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">{t.phone}</label>
            <div className="relative">
              <Phone className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-mono font-medium focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">{t.password}</label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-medium focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-bold py-2.5 rounded-xl shadow-md flex items-center justify-center space-x-1.5 active:scale-95 transition-all disabled:opacity-50"
          >
            <span>{loading ? 'Logging in...' : t.loginButton}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>

        {/* Demo Fast-Switch Buttons */}
        <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500">
          <span className="font-semibold block mb-1 text-slate-700">Quick Test Workers:</span>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={() => handleQuickSelect('9847333001')}
              className="text-left p-1.5 bg-slate-50 hover:bg-emerald-50 rounded-lg border border-slate-200 text-[10px]"
            >
              <span className="font-bold block text-slate-800">Suresh Kumar</span>
              <span className="text-slate-400">Painter (Lead)</span>
            </button>
            <button
              onClick={() => handleQuickSelect('9847333003')}
              className="text-left p-1.5 bg-slate-50 hover:bg-emerald-50 rounded-lg border border-slate-200 text-[10px]"
            >
              <span className="font-bold block text-slate-800">Maniyan P.</span>
              <span className="text-slate-400">Helper</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
