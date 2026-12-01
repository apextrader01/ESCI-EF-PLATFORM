import React, { useState } from 'react';
import { Building2, Phone, Lock, ArrowRight } from 'lucide-react';
import { api } from '../api';

interface LoginModalProps {
  onLoginSuccess: (user: any) => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({ onLoginSuccess }) => {
  const [phone, setPhone] = useState('9847111222'); // Anoop Menon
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
    } catch (err) {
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
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-sky-600 to-indigo-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-sky-600/30">
            <Building2 className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-black text-slate-900 pt-1">Contractor Portal Login</h2>
          <p className="text-xs text-slate-500">Dual-Mode: Non-GST SaaS & GST EOR</p>
        </div>

        {error && (
          <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl text-center font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-3">
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Phone Number</label>
            <div className="relative">
              <Phone className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-mono font-medium focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-medium focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white text-xs font-bold py-2.5 rounded-xl shadow-md flex items-center justify-center space-x-1.5 active:scale-95 transition-all disabled:opacity-50"
          >
            <span>{loading ? 'Logging in...' : 'Sign In as Contractor'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>

        {/* Demo Fast-Switch Buttons */}
        <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500">
          <span className="font-semibold block mb-1.5 text-slate-700">Quick Test Contractors:</span>
          <div className="space-y-1.5">
            <button
              onClick={() => handleQuickSelect('9847111222')}
              className="w-full text-left p-2 bg-slate-50 hover:bg-sky-50 rounded-lg border border-slate-200 text-[11px] flex items-center justify-between"
            >
              <div>
                <span className="font-bold block text-slate-900">Anoop Menon Painting</span>
                <span className="text-[10px] text-emerald-700 font-semibold">Mode A: Non-GST (₹250/mo)</span>
              </div>
              <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-1.5 py-0.5 rounded">
                ₹16.4L Alert
              </span>
            </button>

            <button
              onClick={() => handleQuickSelect('9847222333')}
              className="w-full text-left p-2 bg-slate-50 hover:bg-sky-50 rounded-lg border border-slate-200 text-[11px] flex items-center justify-between"
            >
              <div>
                <span className="font-bold block text-slate-900">Kochi Smart Facility</span>
                <span className="text-[10px] text-purple-700 font-semibold">Mode B: GST EOR (₹500/mo)</span>
              </div>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded">
                Escrow Wallet
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
