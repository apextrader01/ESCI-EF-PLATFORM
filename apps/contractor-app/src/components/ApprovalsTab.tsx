import React, { useState, useEffect } from 'react';
import { CheckSquare, CheckCircle2, XCircle, Clock, Check, AlertCircle, ShieldCheck } from 'lucide-react';
import { api } from '../api';

export const ApprovalsTab: React.FC = () => {
  const [subTab, setSubTab] = useState<'attendance' | 'leaves' | 'reimbursements'>('attendance');
  const [pendingAttendance, setPendingAttendance] = useState<any[]>([]);
  const [pendingLeaves, setPendingLeaves] = useState<any[]>([]);
  const [pendingClaims, setPendingClaims] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchData();
  }, [subTab]);

  const fetchData = async () => {
    try {
      setLoading(true);
      if (subTab === 'attendance') {
        const res = await api.getJson('/contractor/attendance/pending');
        if (res.success) setPendingAttendance(res.attendanceLogs || []);
      } else if (subTab === 'leaves') {
        const res = await api.getJson('/contractor/leaves');
        if (res.success) setPendingLeaves(res.leaves || []);
      } else if (subTab === 'reimbursements') {
        const res = await api.getJson('/contractor/reimbursements');
        if (res.success) setPendingClaims(res.reimbursements || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleApproveAttendance = async (logIds: string[], action: 'APPROVED' | 'REJECTED') => {
    try {
      setProcessing(true);
      const res = await api.postJson('/contractor/attendance/approve', { logIds, action });
      if (res.success) {
        fetchData();
      }
    } catch (err) {
      alert('Failed to process approval');
    } finally {
      setProcessing(false);
    }
  };

  const handleApproveLeave = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      setProcessing(true);
      const res = await api.postJson(`/contractor/leaves/${id}/approve`, { status });
      if (res.success) fetchData();
    } catch (err) {
      alert('Failed to update leave');
    } finally {
      setProcessing(false);
    }
  };

  const handleApproveClaim = async (id: string, action: 'APPROVE' | 'REJECT') => {
    try {
      setProcessing(true);
      const res = await api.postJson(`/contractor/reimbursements/${id}/approve`, { action });
      if (res.success) {
        alert(res.message);
        fetchData();
      }
    } catch (err) {
      alert('Failed to update claim');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="p-4 space-y-4 pb-20">
      <div>
        <h2 className="text-base font-extrabold text-slate-900">Contractor Approval Center</h2>
        <p className="text-xs text-slate-500">Level-1 Attendance, Leaves & Reimbursement Approvals</p>
      </div>

      {/* Sub Tabs */}
      <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
        <button
          onClick={() => setSubTab('attendance')}
          className={`py-2 text-xs font-bold rounded-lg transition-all ${
            subTab === 'attendance' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
          }`}
        >
          Attendance ({pendingAttendance.length})
        </button>
        <button
          onClick={() => setSubTab('leaves')}
          className={`py-2 text-xs font-bold rounded-lg transition-all ${
            subTab === 'leaves' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
          }`}
        >
          Leaves
        </button>
        <button
          onClick={() => setSubTab('reimbursements')}
          className={`py-2 text-xs font-bold rounded-lg transition-all ${
            subTab === 'reimbursements' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
          }`}
        >
          Claims
        </button>
      </div>

      {/* ATTENDANCE APPROVALS (1-TAP) */}
      {subTab === 'attendance' && (
        <div className="space-y-3">
          {pendingAttendance.length > 0 && (
            <div className="flex items-center justify-between bg-sky-50 p-3 rounded-xl border border-sky-200">
              <div>
                <span className="text-xs font-bold text-sky-950 block">Today's Attendance Queue</span>
                <span className="text-[11px] text-sky-800">
                  {pendingAttendance.length} worker(s) ready for 1-tap approval
                </span>
              </div>
              <button
                onClick={() =>
                  handleApproveAttendance(
                    pendingAttendance.map((l) => l.id),
                    'APPROVED'
                  )
                }
                disabled={processing}
                className="bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-bold py-2 px-3.5 rounded-xl shadow-md flex items-center space-x-1.5 transition-all disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                <span>1-Tap Approve All</span>
              </button>
            </div>
          )}

          {loading ? (
            <div className="text-center py-10 text-slate-400 text-xs">Loading queue...</div>
          ) : pendingAttendance.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-xs bg-white rounded-2xl border border-slate-200 p-6 space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
              <p className="font-bold text-slate-800">All attendance records are approved!</p>
              <p className="text-slate-400 text-[11px]">Approved net wages are queued for your next payout batch.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {pendingAttendance.map((log) => {
                const w = log.worker;
                const u = w?.user;

                return (
                  <div
                    key={log.id}
                    className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm space-y-2"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center space-x-1.5">
                          <h4 className="text-xs font-bold text-slate-900">{u?.name}</h4>
                          <span className="text-[10px] text-slate-500">({w?.tradeRole?.replace('_', ' ')})</span>
                        </div>
                        <p className="text-[11px] text-slate-400">
                          Site: {log.workSite?.name || 'Assigned Site'} • {log.hoursWorked} hrs
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="text-xs font-extrabold text-emerald-700">₹{log.netPayable?.toFixed(2)}</span>
                        <span className="text-[10px] text-slate-400 block">Net Payout</span>
                      </div>
                    </div>

                    {/* Breakdown */}
                    <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 flex items-center justify-between text-[10px]">
                      <span>Gross: ₹{log.grossEarned?.toFixed(2)}</span>
                      <span>EE Ded: -₹{(log.employeePf + log.employeeEsic + log.keralaLwfEmployee + log.keralaPtDeduction)?.toFixed(2)}</span>
                      <span>ER Statutory: +₹{log.totalEmployerStatutory?.toFixed(2)}</span>
                    </div>

                    {/* Action buttons */}
                    <div className="flex space-x-2 pt-1">
                      <button
                        onClick={() => handleApproveAttendance([log.id], 'REJECTED')}
                        disabled={processing}
                        className="flex-1 bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-600 text-xs font-bold py-1.5 rounded-lg border border-slate-200 transition-all"
                      >
                        Reject
                      </button>
                      <button
                        onClick={() => handleApproveAttendance([log.id], 'APPROVED')}
                        disabled={processing}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-1.5 rounded-lg transition-all shadow-sm flex items-center justify-center space-x-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* LEAVES APPROVALS */}
      {subTab === 'leaves' && (
        <div className="space-y-2.5">
          {pendingLeaves.length === 0 ? (
            <div className="text-center py-10 text-slate-400 text-xs">No leave requests found</div>
          ) : (
            pendingLeaves.map((l) => (
              <div key={l.id} className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm space-y-2">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">{l.worker?.user?.name}</h4>
                    <span className="text-[10px] font-semibold text-slate-500">{l.leaveType.replace('_', ' ')}</span>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                      l.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {l.status}
                  </span>
                </div>
                <p className="text-xs text-slate-600">{l.reason}</p>
                <div className="text-[11px] text-slate-400 flex justify-between pt-1 border-t border-slate-100">
                  <span>{new Date(l.startDate).toLocaleDateString()} to {new Date(l.endDate).toLocaleDateString()}</span>
                  <span>{l.daysCount} Day(s)</span>
                </div>

                {l.status === 'PENDING' && (
                  <div className="flex space-x-2 pt-1">
                    <button
                      onClick={() => handleApproveLeave(l.id, 'REJECTED')}
                      className="flex-1 bg-slate-100 text-slate-700 text-xs font-bold py-1.5 rounded-lg"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => handleApproveLeave(l.id, 'APPROVED')}
                      className="flex-1 bg-emerald-600 text-white text-xs font-bold py-1.5 rounded-lg"
                    >
                      Approve
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* REIMBURSEMENTS APPROVALS */}
      {subTab === 'reimbursements' && (
        <div className="space-y-2.5">
          <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-3 text-indigo-900 text-xs flex items-start space-x-2">
            <ShieldCheck className="w-4 h-4 text-indigo-700 flex-shrink-0 mt-0.5" />
            <span>
              <strong>2-Tier Approval Policy:</strong> Claims up to ₹1,000 are approved directly by Contractor. Claims exceeding ₹1,000 route automatically to Super Admin for Level-2 Fraud & Statutory Verification.
            </span>
          </div>

          {pendingClaims.map((c) => (
            <div key={c.id} className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">{c.worker?.user?.name}</h4>
                  <span className="text-[10px] font-semibold text-slate-400 uppercase">{c.category}</span>
                </div>
                <span className="text-sm font-black text-slate-900">₹{c.amount?.toFixed(2)}</span>
              </div>
              <p className="text-xs text-slate-600">{c.description}</p>
              <div className="flex justify-between items-center text-[10px] text-slate-400 pt-1 border-t border-slate-100">
                <span>Site: {c.workSite?.name || 'Site'}</span>
                <span className="font-bold text-sky-700">{c.status.replace('_', ' ')}</span>
              </div>

              {c.status === 'PENDING_CONTRACTOR' && (
                <div className="flex space-x-2 pt-1">
                  <button
                    onClick={() => handleApproveClaim(c.id, 'REJECT')}
                    className="flex-1 bg-slate-100 text-slate-700 text-xs font-bold py-1.5 rounded-lg"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => handleApproveClaim(c.id, 'APPROVE')}
                    className="flex-1 bg-sky-600 text-white text-xs font-bold py-1.5 rounded-lg"
                  >
                    {c.amount > 1000 ? 'Approve & Route to Admin (L2)' : 'Approve for Payout'}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
