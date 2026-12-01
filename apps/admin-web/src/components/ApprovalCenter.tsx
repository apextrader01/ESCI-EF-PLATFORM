import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Building2,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Receipt,
  MessageSquare,
  Lock,
} from 'lucide-react';
import { api } from '../api';

export const ApprovalCenter: React.FC = () => {
  const [subTab, setSubTab] = useState<'contractors' | 'workers' | 'reimbursements' | 'grievances'>('reimbursements');
  const [contractors, setContractors] = useState<any[]>([]);
  const [workers, setWorkers] = useState<any[]>([]);
  const [claims, setClaims] = useState<any[]>([]);
  const [grievances, setGrievances] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [selectedGrievance, setSelectedGrievance] = useState<any>(null);

  useEffect(() => {
    fetchData();
  }, [subTab]);

  const fetchData = async () => {
    try {
      setLoading(true);
      if (subTab === 'contractors') {
        const res = await api.getJson('/admin/contractors');
        if (res.success) setContractors(res.contractors || []);
      } else if (subTab === 'workers') {
        const res = await api.getJson('/admin/workers');
        if (res.success) setWorkers(res.workers || []);
      } else if (subTab === 'reimbursements') {
        const res = await api.getJson('/admin/reimbursements/pending');
        if (res.success) setClaims(res.reimbursements || []);
      } else if (subTab === 'grievances') {
        const res = await api.getJson('/admin/grievances/escalated');
        if (res.success) setGrievances(res.grievances || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleKyc = async (id: string, currentStatus: boolean) => {
    const res = await api.patchJson(`/admin/contractors/${id}/kyc`, { isKycApproved: !currentStatus });
    if (res.success) fetchData();
  };

  const handleTriggerPennyDrop = async (workerId: string) => {
    const res = await api.postJson(`/admin/workers/${workerId}/verify-bank`, {});
    if (res.success) {
      alert(`Cashfree Penny-Drop Result: ${res.message} (UTR: ${res.pennyDrop?.utrNumber})`);
      fetchData();
    }
  };

  const handleApproveClaimL2 = async (id: string, action: 'APPROVE' | 'REJECT') => {
    const res = await api.postJson(`/admin/reimbursements/${id}/approve`, { action });
    if (res.success) {
      alert(res.message);
      fetchData();
    }
  };

  const handleResolveGrievance = async (id: string) => {
    if (!resolutionNotes.trim()) {
      alert('Please enter resolution notes');
      return;
    }
    const res = await api.postJson(`/admin/grievances/${id}/resolve`, { resolutionNotes });
    if (res.success) {
      alert('Grievance marked resolved!');
      setResolutionNotes('');
      setSelectedGrievance(null);
      fetchData();
    }
  };

  return (
    <div className="p-8 space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-white">Super Admin Approval & Escalations Center</h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Level-2 Approvals, Penny-Drop Bank Verifications & Escalation Ticket Interventions
        </p>
      </div>

      {/* Navigation Pills */}
      <div className="flex space-x-2 border-b border-slate-800 pb-3">
        <button
          onClick={() => setSubTab('reimbursements')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            subTab === 'reimbursements' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-400 hover:text-white'
          }`}
        >
          Level-2 Reimbursements ({claims.length})
        </button>
        <button
          onClick={() => setSubTab('grievances')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            subTab === 'grievances' ? 'bg-rose-600 text-white' : 'bg-slate-900 text-slate-400 hover:text-white'
          }`}
        >
          48-Hour Escalated Grievances ({grievances.length})
        </button>
        <button
          onClick={() => setSubTab('contractors')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            subTab === 'contractors' ? 'bg-sky-600 text-white' : 'bg-slate-900 text-slate-400 hover:text-white'
          }`}
        >
          Contractor KYC Verification
        </button>
        <button
          onClick={() => setSubTab('workers')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            subTab === 'workers' ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-slate-400 hover:text-white'
          }`}
        >
          Worker Penny-Drop Verification
        </button>
      </div>

      {/* REIMBURSEMENTS CONTENT (LEVEL-2) */}
      {subTab === 'reimbursements' && (
        <div className="space-y-3">
          <div className="bg-indigo-950/40 border border-indigo-500/30 p-3.5 rounded-xl text-indigo-200 text-xs flex items-center space-x-2">
            <Receipt className="w-4 h-4 text-indigo-400 flex-shrink-0" />
            <span>
              <strong>Level-2 Statutory Policy:</strong> Contractor-approved expense claims exceeding ₹1,000 are held for platform fraud and GST invoice verification. Approved claims disburse in the next payout batch.
            </span>
          </div>

          {claims.length === 0 ? (
            <div className="text-center py-16 text-slate-400 text-xs bg-slate-900 rounded-2xl border border-slate-800">
              No Level-2 claims pending admin approval
            </div>
          ) : (
            <div className="space-y-3">
              {claims.map((c) => (
                <div key={c.id} className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-extrabold text-white text-sm">{c.worker?.user?.name}</span>
                      <span className="text-[10px] bg-indigo-500/20 text-indigo-300 font-bold px-2 py-0.5 rounded border border-indigo-500/30">
                        {c.category}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">{c.description}</p>
                    <p className="text-[11px] text-slate-400">
                      Contractor: <strong className="text-slate-200">{c.contractor?.businessName}</strong> • Site: {c.workSite?.name}
                    </p>
                  </div>

                  <div className="text-right space-y-2">
                    <span className="text-lg font-black text-emerald-400 block">₹{c.amount?.toFixed(2)}</span>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleApproveClaimL2(c.id, 'REJECT')}
                        className="bg-slate-800 hover:bg-rose-900 text-slate-300 hover:text-white px-3 py-1 rounded-lg text-xs font-bold transition-colors"
                      >
                        Reject
                      </button>
                      <button
                        onClick={() => handleApproveClaimL2(c.id, 'APPROVE')}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1 rounded-lg text-xs font-bold shadow-md transition-all active:scale-95"
                      >
                        Approve (Level 2)
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 48-HOUR ESCALATED GRIEVANCES */}
      {subTab === 'grievances' && (
        <div className="space-y-4">
          <div className="bg-rose-950/40 border border-rose-500/30 p-3.5 rounded-xl text-rose-200 text-xs flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>
              <strong>Platform SLA Intervention:</strong> Tickets open &gt; 48 hours without contractor resolution escalate automatically. Super Admin intervention resolves issues directly or enforces penalty deductions.
            </span>
          </div>

          {grievances.length === 0 ? (
            <div className="text-center py-16 text-slate-400 text-xs bg-slate-900 rounded-2xl border border-slate-800">
              Zero escalated grievances. All contractor issues are currently within 48h SLA.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-3">
                {grievances.map((g) => (
                  <div
                    key={g.id}
                    onClick={() => setSelectedGrievance(g)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all ${
                      selectedGrievance?.id === g.id
                        ? 'bg-slate-800 border-indigo-500 shadow-md'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <span className="text-[10px] bg-rose-500/20 text-rose-300 font-bold px-2 py-0.5 rounded border border-rose-500/30">
                        {g.category}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        Escalated: {new Date(g.escalatedAt || g.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-white">{g.subject}</h4>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2">{g.description}</p>
                    <div className="flex justify-between items-center text-[11px] text-slate-500 pt-2 mt-2 border-t border-slate-800">
                      <span>Worker: <strong className="text-slate-300">{g.worker?.user?.name}</strong></span>
                      <span>Contractor: <strong className="text-slate-300">{g.contractor?.businessName}</strong></span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Chat & Resolution Console */}
              {selectedGrievance ? (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
                  <div className="border-b border-slate-800 pb-3">
                    <h3 className="font-extrabold text-sm text-white">{selectedGrievance.subject}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">{selectedGrievance.description}</p>
                  </div>

                  {/* Messages */}
                  <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                    {selectedGrievance.messages?.map((m: any) => (
                      <div
                        key={m.id}
                        className={`p-2.5 rounded-xl text-xs max-w-[90%] ${
                          m.senderRole === 'SUPER_ADMIN'
                            ? 'bg-indigo-900/60 border border-indigo-700 text-indigo-100 ml-auto'
                            : m.senderRole === 'WORKER'
                            ? 'bg-slate-800 border border-slate-700 text-slate-200'
                            : 'bg-sky-950/60 border border-sky-800 text-sky-200 ml-auto'
                        }`}
                      >
                        <div className="flex justify-between items-center text-[10px] font-bold mb-1 opacity-70">
                          <span>{m.senderRole}</span>
                          <span>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <p>{m.message}</p>
                      </div>
                    ))}
                  </div>

                  {/* Operational Notes Resolution Input */}
                  <div className="space-y-2 pt-2 border-t border-slate-800">
                    <label className="text-xs font-bold text-slate-300 block">Super Admin Resolution Notes</label>
                    <textarea
                      value={resolutionNotes}
                      onChange={(e) => setResolutionNotes(e.target.value)}
                      placeholder="Specify corrective actions taken or statutory compliance enforcement notes..."
                      rows={2}
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                    />
                    <button
                      onClick={() => handleResolveGrievance(selectedGrievance.id)}
                      className="w-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-2 rounded-xl active:scale-95 transition-all shadow-md"
                    >
                      Mark Ticket Resolved & Broadcast to Parties
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-10 flex flex-col items-center justify-center text-slate-500 text-xs">
                  <MessageSquare className="w-8 h-8 mb-2 text-slate-600" />
                  <span>Select an escalated grievance ticket to inspect chat and record resolution</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* CONTRACTOR KYC */}
      {subTab === 'contractors' && (
        <div className="space-y-3">
          <div className="space-y-2.5">
            {contractors.map((c) => (
              <div key={c.id} className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <h4 className="font-extrabold text-sm text-white">{c.businessName}</h4>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                        c.mode === 'GST_EOR'
                          ? 'bg-purple-500/20 text-purple-300 border-purple-500/30'
                          : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                      }`}
                    >
                      {c.mode}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Proprietor: {c.user?.name} (+91 {c.user?.phone}) • PAN: {c.proprietorPan}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    MSME: {c.udyamNumber} • EPFO Code: {c.epfoEstCode || 'Pending'} • ESIC Code: {c.esicEstCode || 'Pending'}
                  </p>
                </div>

                <div className="text-right space-y-1.5">
                  <span className="text-xs text-slate-400 block">
                    Turnover: <strong className="text-white">₹{c.cumulativeTurnover?.toLocaleString('en-IN')}</strong>
                  </span>
                  <button
                    onClick={() => handleToggleKyc(c.id, c.isKycApproved)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      c.isKycApproved
                        ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 hover:bg-rose-900/30 hover:text-rose-300'
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                    }`}
                  >
                    {c.isKycApproved ? 'KYC Approved (Active)' : 'Approve KYC'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* WORKER PENNY-DROP VERIFICATION */}
      {subTab === 'workers' && (
        <div className="space-y-3">
          <div className="space-y-2.5">
            {workers.map((w) => (
              <div key={w.id} className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <h4 className="font-extrabold text-sm text-white">{w.user?.name}</h4>
                    <span className="text-[10px] bg-slate-800 text-slate-300 font-semibold px-2 py-0.5 rounded">
                      {w.tradeRole?.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Aadhaar: {w.aadhaarNumber} • Bank: {w.bankName} ({w.bankAccountNo})
                  </p>
                  <p className="text-[11px] text-indigo-400">
                    EPFO UAN: {w.uanNumber || 'Pending'} • ESIC IP: {w.esicNumber || 'Pending'}
                  </p>
                </div>

                <div className="text-right space-y-1.5">
                  <span
                    className={`inline-flex items-center space-x-1 text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      w.isBankVerified
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}
                  >
                    {w.isBankVerified ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                    <span>{w.isBankVerified ? 'Penny Drop Verified' : 'Pending Verification'}</span>
                  </span>

                  {!w.isBankVerified && (
                    <button
                      onClick={() => handleTriggerPennyDrop(w.id)}
                      className="block bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-3 py-1 rounded-lg ml-auto shadow-sm active:scale-95 transition-all"
                    >
                      Trigger Cashfree Penny Drop
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
