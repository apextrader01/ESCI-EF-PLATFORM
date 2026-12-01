import React, { useState, useEffect } from 'react';
import { Wallet, Download, ArrowUpRight, CheckCircle2, FileText, Plus, AlertCircle } from 'lucide-react';
import { api } from '../api';

interface PayoutsTabProps {
  contractor: any;
}

export const PayoutsTab: React.FC<PayoutsTabProps> = ({ contractor }) => {
  const [batches, setBatches] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [showTopupModal, setShowTopupModal] = useState(false);
  const [topupAmount, setTopupAmount] = useState('25000');
  const [payoutType, setPayoutType] = useState('WEEKLY_NEFT');
  const [processing, setProcessing] = useState(false);

  const isGst = contractor?.mode === 'GST_EOR';

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [pRes, iRes] = await Promise.all([
        api.getJson('/contractor/payouts'),
        api.getJson('/contractor/invoices'),
      ]);
      if (pRes.success) setBatches(pRes.batches || []);
      if (iRes.success) setInvoices(iRes.invoices || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setProcessing(true);
      const res = await api.postJson('/contractor/payouts/create-batch', { payoutType });
      if (res.success) {
        alert(res.message);
        setShowBatchModal(false);
        fetchData();
      } else {
        alert(res.message || 'Failed to create batch');
      }
    } catch (err: any) {
      alert('Error creating payout batch: ' + err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleTopupEscrow = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setProcessing(true);
      const res = await api.postJson('/contractor/escrow/topup', { amount: Number(topupAmount) });
      if (res.success) {
        alert(res.message);
        setShowTopupModal(false);
        window.location.reload();
      }
    } catch (err) {
      alert('Failed to top up escrow');
    } finally {
      setProcessing(false);
    }
  };

  const handleDownloadNeftCsv = async (batchId: string, batchNumber: string) => {
    try {
      await api.downloadBlob(
        `/contractor/payouts/export-neft/${batchId}`,
        `${batchNumber}_NEFT_SALARY.csv`
      );
    } catch (err) {
      alert('Failed to download NEFT CSV');
    }
  };

  return (
    <div className="p-4 space-y-4 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">Payouts & Escrow Vault</h2>
          <p className="text-xs text-slate-500">Bank Bulk Transfers & Statutory Remittances</p>
        </div>
        <button
          onClick={() => setShowBatchModal(true)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-1.5 px-3 rounded-lg shadow-sm flex items-center space-x-1 active:scale-95"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Batch</span>
        </button>
      </div>

      {/* Mode Specific Wallet / Disbursal Card */}
      {isGst ? (
        <div className="bg-gradient-to-br from-indigo-950 to-slate-900 text-white p-4 rounded-2xl shadow-md border border-indigo-900/60 space-y-3">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] text-indigo-300 font-bold uppercase tracking-wider block">
                5-Day Rolling Escrow Wallet
              </span>
              <div className="text-2xl font-black text-white mt-1">
                ₹{contractor?.escrowBalance?.toLocaleString('en-IN') || '0.00'}
              </div>
            </div>
            <button
              onClick={() => setShowTopupModal(true)}
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold py-1.5 px-3 rounded-lg shadow-sm active:scale-95 transition-all"
            >
              + Top Up Wallet
            </button>
          </div>
          <p className="text-[11px] text-indigo-200/80 leading-relaxed">
            Automated evening UPI wages are disbursed from this rolling escrow advance. Evening payouts pause automatically if balance drops below 2 days of projected wages.
          </p>
        </div>
      ) : (
        <div className="bg-sky-50 border border-sky-200 p-4 rounded-2xl text-sky-950 space-y-2">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-5 h-5 text-sky-600 flex-shrink-0" />
            <h3 className="font-extrabold text-xs uppercase tracking-wider">
              Mode A: Direct Contractor Current A/C Disbursal
            </h3>
          </div>
          <p className="text-xs text-sky-900/90 leading-relaxed">
            Under Non-GST SaaS mode (₹250/worker/mo), wages never touch platform accounts. Download your weekly bank bulk NEFT CSV and upload to SBI/HDFC corporate banking with mandatory remark <strong className="text-sky-950">"SALARY"</strong>.
          </p>
          <div className="text-[11px] text-sky-800 font-semibold pt-1 border-t border-sky-200">
            Current Account: {contractor?.bankAccountNo} ({contractor?.bankIfsc})
          </div>
        </div>
      )}

      {/* Payout Batches List */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-bold uppercase text-slate-500 tracking-wider">Executed Disbursal Batches</h3>

        {batches.length === 0 ? (
          <div className="text-center py-8 text-slate-400 text-xs">No payout batches created yet</div>
        ) : (
          batches.map((b) => (
            <div key={b.id} className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <span className="font-mono text-xs font-black text-slate-900">{b.batchNumber}</span>
                  <p className="text-[11px] text-slate-500">
                    {b.payoutType.replace('_', ' ')} • {b.totalWorkers} worker(s)
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-sm font-black text-emerald-700">₹{b.totalAmount?.toFixed(2)}</span>
                  <span className="text-[10px] text-slate-400 block">{new Date(b.createdAt).toLocaleDateString()}</span>
                </div>
              </div>

              <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 flex items-center justify-between text-[11px]">
                <span className="text-slate-600">
                  Bank UTR / Ref: <strong className="font-mono text-slate-900">{b.bankUtrRef || 'Pending'}</strong>
                </span>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">
                  {b.status}
                </span>
              </div>

              <button
                onClick={() => handleDownloadNeftCsv(b.id, b.batchNumber)}
                className="w-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold py-2 rounded-lg flex items-center justify-center space-x-1.5 transition-all"
              >
                <Download className="w-3.5 h-3.5 text-sky-600" />
                <span>Export Bank NEFT CSV (Remark: "SALARY")</span>
              </button>
            </div>
          ))
        )}
      </div>

      {/* Platform Invoices List */}
      <div className="space-y-2.5 pt-2">
        <h3 className="text-xs font-bold uppercase text-slate-500 tracking-wider">Platform Billing Invoices</h3>
        {invoices.map((inv) => (
          <div key={inv.id} className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between text-xs">
            <div>
              <span className="font-mono font-bold text-slate-900">{inv.invoiceNumber}</span>
              <p className="text-[11px] text-slate-500">
                Month: {inv.month}/{inv.year} • {inv.workerCount} workers (SAC {inv.sacCode})
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs font-black text-slate-900">₹{inv.totalInvoiceAmount?.toFixed(2)}</span>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.2 rounded block mt-0.5">
                {inv.status}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* CREATE BATCH MODAL */}
      {showBatchModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-sm w-full space-y-3.5 shadow-2xl">
            <h3 className="text-sm font-bold text-slate-900">Create Wage Disbursal Batch</h3>
            <p className="text-xs text-slate-500">
              Aggregates all approved attendance wages and approved reimbursements into a bulk disbursal.
            </p>

            <form onSubmit={handleCreateBatch} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Disbursal Channel</label>
                <select
                  value={payoutType}
                  onChange={(e) => setPayoutType(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold"
                >
                  <option value="WEEKLY_NEFT">Weekly NEFT Bank Transfer (Saturday Cycle)</option>
                  <option value="DAILY_EVENING_UPI">Daily Evening UPI Salary Advance</option>
                </select>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] space-y-1">
                <div className="flex justify-between text-slate-600">
                  <span>Sender Account:</span>
                  <span className="font-bold text-slate-900">{contractor?.businessName}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Transaction Remark:</span>
                  <span className="font-mono font-bold text-emerald-700">"SALARY"</span>
                </div>
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBatchModal(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-2.5 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2.5 rounded-xl disabled:opacity-50"
                >
                  {processing ? 'Processing...' : 'Execute Batch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TOPUP ESCROW MODAL */}
      {showTopupModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-sm w-full space-y-3.5 shadow-2xl">
            <h3 className="text-sm font-bold text-slate-900">Top Up Escrow Vault</h3>
            <form onSubmit={handleTopupEscrow} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Top Up Amount (₹)</label>
                <input
                  type="number"
                  value={topupAmount}
                  onChange={(e) => setTopupAmount(e.target.value)}
                  placeholder="e.g. 25000"
                  required
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-mono font-bold"
                />
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowTopupModal(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-2.5 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2.5 rounded-xl disabled:opacity-50"
                >
                  {processing ? 'Processing...' : 'Confirm Top Up'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
