import React, { useState, useEffect } from 'react';
import { Banknote, FileText, CheckCircle2, TrendingUp, HandCoins } from 'lucide-react';
import { api } from '../api';

export const BillingCommissions: React.FC = () => {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [commissions, setCommissions] = useState<any[]>([]);
  const [totalCommissions, setTotalCommissions] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBilling();
  }, []);

  const fetchBilling = async () => {
    try {
      setLoading(true);
      const res = await api.getJson('/admin/billing');
      if (res.success) {
        setInvoices(res.invoices || []);
        setCommissions(res.referralCommissions || []);
        setTotalCommissions(res.totalCommissionsEarned || 0);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-white">Platform Billing & Loan Referral Commissions</h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Dual-Mode Tax Invoicing (SAC 9985) & NBFC Underwriting Referral Fee Revenue
        </p>
      </div>

      {/* NBFC Referral Revenue Highlight Card */}
      <div className="bg-gradient-to-r from-emerald-950/60 to-slate-900 border-2 border-emerald-500/40 rounded-2xl p-5 space-y-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
              <HandCoins className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-white">Partner NBFC Loan Referral Commissions</h3>
              <span className="text-[11px] text-emerald-300">
                1.25% Direct Underwriting Commission on Sanctioned Blue-Collar Loans
              </span>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-slate-400 uppercase font-semibold block">Total Commissions Accrued</span>
            <span className="text-xl font-black text-emerald-400">₹{totalCommissions.toFixed(2)}</span>
          </div>
        </div>

        <div className="space-y-2 pt-1">
          {commissions.map((c, i) => (
            <div
              key={i}
              className="bg-slate-950/80 p-3 rounded-xl border border-slate-800 flex items-center justify-between text-xs"
            >
              <div>
                <span className="font-bold text-white block">{c.workerName}</span>
                <span className="text-[11px] text-slate-400">
                  Partner: {c.nbfcPartner} • Sanctioned: ₹{c.loanSanctionedAmount?.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs font-black text-emerald-400 block">+₹{c.commissionEarned?.toFixed(2)}</span>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.2 rounded font-semibold">
                  {c.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Monthly Platform Billing Invoices */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase text-slate-400 tracking-wider">Platform Tax Invoices (SAC 9985)</h3>
        <div className="space-y-2.5">
          {invoices.map((inv) => {
            const isGst = inv.mode === 'GST_EOR';

            return (
              <div
                key={inv.id}
                className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="font-mono font-bold text-white text-sm">{inv.invoiceNumber}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                        isGst
                          ? 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                          : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                      }`}
                    >
                      {inv.mode}
                    </span>
                  </div>
                  <p className="text-slate-400">
                    Employer: <strong className="text-slate-200">{inv.contractor?.businessName}</strong> • {inv.workerCount} Active Workers
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Period: {inv.month}/{inv.year} • Taxable: ₹{inv.taxableValue?.toFixed(2)} • GST (18%): ₹{inv.totalGst?.toFixed(2)} • TDS (1%): -₹{inv.tdsDeduction?.toFixed(2)}
                  </p>
                </div>

                <div className="text-right space-y-1">
                  <span className="text-base font-black text-white block">₹{inv.netPayable?.toFixed(2)}</span>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-bold px-2 py-0.5 rounded border border-emerald-500/30 inline-block">
                    {inv.status}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
