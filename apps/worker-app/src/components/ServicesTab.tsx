import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Receipt,
  CalendarDays,
  LifeBuoy,
  Plus,
  Send,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ChevronRight,
} from 'lucide-react';
import { Language, i18n } from '../i18n';
import { api } from '../api';

interface ServicesTabProps {
  lang: Language;
}

export const ServicesTab: React.FC<ServicesTabProps> = ({ lang }) => {
  const t = i18n[lang];
  const [subTab, setSubTab] = useState<'reimbursements' | 'leaves' | 'grievances'>('reimbursements');

  // Reimbursements state
  const [claims, setClaims] = useState<any[]>([]);
  const [showClaimModal, setShowClaimModal] = useState(false);
  const [claimCategory, setClaimCategory] = useState('TRAVEL');
  const [claimAmount, setClaimAmount] = useState('');
  const [claimDesc, setClaimDesc] = useState('');

  // Leaves state
  const [leaves, setLeaves] = useState<any[]>([]);
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [leaveType, setLeaveType] = useState('CASUAL_LEAVE');
  const [leaveStart, setLeaveStart] = useState('');
  const [leaveEnd, setLeaveEnd] = useState('');
  const [leaveReason, setLeaveReason] = useState('');

  // Grievance state
  const [tickets, setTickets] = useState<any[]>([]);
  const [activeTicket, setActiveTicket] = useState<any>(null);
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [ticketCategory, setTicketCategory] = useState('SALARY_MISMATCH');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketDesc, setTicketDesc] = useState('');
  const [chatMessage, setChatMessage] = useState('');

  useEffect(() => {
    if (subTab === 'reimbursements') fetchReimbursements();
    if (subTab === 'leaves') fetchLeaves();
    if (subTab === 'grievances') fetchGrievances();
  }, [subTab]);

  const fetchReimbursements = async () => {
    const res = await api.getJson('/worker/reimbursements');
    if (res.success) setClaims(res.reimbursements || []);
  };

  const fetchLeaves = async () => {
    const res = await api.getJson('/worker/leaves');
    if (res.success) setLeaves(res.leaves || []);
  };

  const fetchGrievances = async () => {
    const res = await api.getJson('/worker/grievances');
    if (res.success) setTickets(res.tickets || []);
  };

  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimAmount || !claimDesc) return;
    const res = await api.postJson('/worker/reimbursements', {
      category: claimCategory,
      amount: Number(claimAmount),
      description: claimDesc,
    });
    if (res.success) {
      setShowClaimModal(false);
      setClaimAmount('');
      setClaimDesc('');
      fetchReimbursements();
    }
  };

  const handleSubmitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveStart || !leaveEnd || !leaveReason) return;
    const res = await api.postJson('/worker/leaves', {
      leaveType,
      startDate: leaveStart,
      endDate: leaveEnd,
      daysCount: 1,
      reason: leaveReason,
    });
    if (res.success) {
      setShowLeaveModal(false);
      setLeaveReason('');
      fetchLeaves();
    }
  };

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketSubject || !ticketDesc) return;
    const res = await api.postJson('/worker/grievances', {
      category: ticketCategory,
      subject: ticketSubject,
      description: ticketDesc,
    });
    if (res.success) {
      setShowTicketModal(false);
      setTicketSubject('');
      setTicketDesc('');
      fetchGrievances();
    }
  };

  const handleSendMessage = async (ticketId: string) => {
    if (!chatMessage.trim()) return;
    const res = await api.postJson(`/worker/grievances/${ticketId}/message`, {
      message: chatMessage,
    });
    if (res.success) {
      setChatMessage('');
      fetchGrievances();
      if (activeTicket && activeTicket.id === ticketId) {
        setActiveTicket({
          ...activeTicket,
          messages: [...(activeTicket.messages || []), res.message],
        });
      }
    }
  };

  const handleEscalateTicket = async (ticketId: string) => {
    const res = await api.postJson(`/worker/grievances/${ticketId}/escalate`, {});
    if (res.success) {
      alert(res.message);
      fetchGrievances();
      if (activeTicket && activeTicket.id === ticketId) {
        setActiveTicket({ ...activeTicket, status: 'ESCALATED', isEscalated: true });
      }
    }
  };

  return (
    <div className="p-4 space-y-4 pb-20">
      <div>
        <h2 className="text-base font-extrabold text-slate-900">{t.services}</h2>
        <p className="text-xs text-slate-500">Claims, Leave Applications & 48-Hour Escalation Desk</p>
      </div>

      {/* Sub Navigation Tabs */}
      <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
        <button
          onClick={() => { setSubTab('reimbursements'); setActiveTicket(null); }}
          className={`py-2 text-xs font-bold rounded-lg transition-all ${
            subTab === 'reimbursements' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
          }`}
        >
          {t.reimbursements}
        </button>
        <button
          onClick={() => { setSubTab('leaves'); setActiveTicket(null); }}
          className={`py-2 text-xs font-bold rounded-lg transition-all ${
            subTab === 'leaves' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
          }`}
        >
          {t.leaves}
        </button>
        <button
          onClick={() => { setSubTab('grievances'); }}
          className={`py-2 text-xs font-bold rounded-lg transition-all ${
            subTab === 'grievances' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
          }`}
        >
          {t.grievances}
        </button>
      </div>

      {/* REIMBURSEMENTS CONTENT */}
      {subTab === 'reimbursements' && (
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-slate-700">Submitted Expense Claims</span>
            <button
              onClick={() => setShowClaimModal(true)}
              className="bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-bold py-1.5 px-3 rounded-lg flex items-center space-x-1 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.submitClaim}</span>
            </button>
          </div>

          <div className="space-y-2">
            {claims.map((c) => (
              <div key={c.id} className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm space-y-1.5">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {c.category}
                    </span>
                    <h4 className="text-xs font-bold text-slate-900">{c.description}</h4>
                  </div>
                  <span className="text-sm font-extrabold text-slate-900">₹{c.amount?.toFixed(2)}</span>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[11px]">
                  <span className="text-slate-400">{new Date(c.createdAt).toLocaleDateString()}</span>
                  <span
                    className={`font-semibold px-2 py-0.5 rounded text-[10px] ${
                      c.status === 'PAID'
                        ? 'bg-emerald-100 text-emerald-800'
                        : c.status === 'APPROVED'
                        ? 'bg-blue-100 text-blue-800'
                        : c.status === 'PENDING_ADMIN'
                        ? 'bg-indigo-100 text-indigo-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {c.status.replace('_', ' ')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* LEAVES CONTENT */}
      {subTab === 'leaves' && (
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-slate-700">Leave Applications</span>
            <button
              onClick={() => setShowLeaveModal(true)}
              className="bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs font-bold py-1.5 px-3 rounded-lg flex items-center space-x-1 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.applyLeave}</span>
            </button>
          </div>

          <div className="space-y-2">
            {leaves.map((l) => (
              <div key={l.id} className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm space-y-1.5">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400">{l.leaveType.replace('_', ' ')}</span>
                    <h4 className="text-xs font-bold text-slate-900">{l.reason}</h4>
                  </div>
                  <span
                    className={`font-semibold px-2 py-0.5 rounded text-[10px] ${
                      l.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {l.status}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-100 flex justify-between">
                  <span>
                    {new Date(l.startDate).toLocaleDateString()} to {new Date(l.endDate).toLocaleDateString()}
                  </span>
                  <span className="font-semibold">{l.daysCount} Day(s)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* GRIEVANCES & THREADED CHAT CONTENT */}
      {subTab === 'grievances' && (
        <div className="space-y-3">
          {!activeTicket ? (
            <>
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-700">Active Support Tickets</span>
                <button
                  onClick={() => setShowTicketModal(true)}
                  className="bg-slate-900 hover:bg-slate-800 active:scale-95 text-white text-xs font-bold py-1.5 px-3 rounded-lg flex items-center space-x-1 transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.raiseTicket}</span>
                </button>
              </div>

              <div className="space-y-2.5">
                {tickets.map((tk) => (
                  <div
                    key={tk.id}
                    onClick={() => setActiveTicket(tk)}
                    className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm hover:border-emerald-500 cursor-pointer transition-all space-y-1.5"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {tk.category.replace('_', ' ')}
                        </span>
                        <h4 className="text-xs font-bold text-slate-900">{tk.subject}</h4>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          tk.status === 'ESCALATED'
                            ? 'bg-rose-100 text-rose-800 border border-rose-200'
                            : tk.status === 'RESOLVED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {tk.status}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 line-clamp-1">{tk.description}</p>
                    <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-100 flex justify-between items-center">
                      <span>{tk.messages?.length || 1} message(s)</span>
                      <span className="text-emerald-700 font-semibold flex items-center">
                        View Chat <ChevronRight className="w-3 h-3 ml-0.5" />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            /* Threaded Chat View with 48h Escalation Button */
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-3.5 space-y-3">
              <div className="flex items-start justify-between border-b border-slate-100 pb-2">
                <div>
                  <button
                    onClick={() => setActiveTicket(null)}
                    className="text-xs text-slate-500 hover:text-slate-800 font-semibold mb-1"
                  >
                    ← Back to tickets
                  </button>
                  <h3 className="text-xs font-bold text-slate-900">{activeTicket.subject}</h3>
                  <span className="text-[10px] text-slate-400">{activeTicket.category}</span>
                </div>

                {/* 48-Hour Escalation Button */}
                {activeTicket.status !== 'RESOLVED' && (
                  <button
                    onClick={() => handleEscalateTicket(activeTicket.id)}
                    disabled={activeTicket.status === 'ESCALATED'}
                    className={`text-[10px] font-bold px-2.5 py-1.5 rounded-lg border flex items-center space-x-1 ${
                      activeTicket.status === 'ESCALATED'
                        ? 'bg-rose-50 text-rose-700 border-rose-300 opacity-80 cursor-default'
                        : 'bg-rose-600 hover:bg-rose-700 text-white border-rose-700 shadow-sm active:scale-95'
                    }`}
                  >
                    <AlertTriangle className="w-3 h-3" />
                    <span>
                      {activeTicket.status === 'ESCALATED' ? t.escalatedToAdmin : t.escalateAdmin}
                    </span>
                  </button>
                )}
              </div>

              {/* Chat Messages */}
              <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                {activeTicket.messages?.map((m: any) => {
                  const isWorker = m.senderRole === 'WORKER';
                  const isAdmin = m.senderRole === 'SUPER_ADMIN';

                  return (
                    <div
                      key={m.id}
                      className={`p-2.5 rounded-xl text-xs max-w-[85%] ${
                        isWorker
                          ? 'bg-emerald-50 text-emerald-950 ml-auto border border-emerald-100'
                          : isAdmin
                          ? 'bg-rose-50 text-rose-950 mr-auto border border-rose-200'
                          : 'bg-slate-100 text-slate-900 mr-auto border border-slate-200'
                      }`}
                    >
                      <div className="flex justify-between items-center text-[10px] font-bold mb-1 opacity-70">
                        <span>{isAdmin ? 'Super Admin Ops' : isWorker ? 'You (Worker)' : 'Contractor'}</span>
                        <span>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <p className="leading-relaxed">{m.message}</p>
                    </div>
                  );
                })}
              </div>

              {/* Input */}
              <div className="flex items-center space-x-2 pt-2 border-t border-slate-100">
                <input
                  type="text"
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendMessage(activeTicket.id)}
                  placeholder="Type message to contractor / admin..."
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-emerald-500"
                />
                <button
                  onClick={() => handleSendMessage(activeTicket.id)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white p-2 rounded-xl active:scale-95"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* CLAIM SUBMIT MODAL */}
      {showClaimModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-sm w-full space-y-3.5 shadow-2xl">
            <h3 className="text-sm font-bold text-slate-900">{t.submitClaim}</h3>
            <form onSubmit={handleSubmitClaim} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">{t.selectCategory}</label>
                <select
                  value={claimCategory}
                  onChange={(e) => setClaimCategory(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                >
                  <option value="TRAVEL">{t.travelExpense}</option>
                  <option value="SITE_TOOLS">{t.toolsConsumables}</option>
                  <option value="FOOD_OVERTIME">{t.foodAllowance}</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">{t.amountInr}</label>
                <input
                  type="number"
                  value={claimAmount}
                  onChange={(e) => setClaimAmount(e.target.value)}
                  placeholder="e.g. 450"
                  required
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">{t.description}</label>
                <textarea
                  value={claimDesc}
                  onChange={(e) => setClaimDesc(e.target.value)}
                  placeholder="Reason for expense / materials purchased..."
                  required
                  rows={2}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                />
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowClaimModal(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-2.5 rounded-xl"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2.5 rounded-xl"
                >
                  {t.submit}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LEAVE APPLY MODAL */}
      {showLeaveModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-sm w-full space-y-3.5 shadow-2xl">
            <h3 className="text-sm font-bold text-slate-900">{t.applyLeave}</h3>
            <form onSubmit={handleSubmitLeave} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Leave Type</label>
                <select
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                >
                  <option value="SICK_LEAVE">{t.sickLeave}</option>
                  <option value="CASUAL_LEAVE">{t.casualLeave}</option>
                  <option value="RAIN_SITE_OFF">{t.rainSiteOff}</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">{t.startDate}</label>
                  <input
                    type="date"
                    value={leaveStart}
                    onChange={(e) => setLeaveStart(e.target.value)}
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">{t.endDate}</label>
                  <input
                    type="date"
                    value={leaveEnd}
                    onChange={(e) => setLeaveEnd(e.target.value)}
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">{t.reason}</label>
                <textarea
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                  placeholder="Reason for taking leave..."
                  required
                  rows={2}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                />
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLeaveModal(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-2.5 rounded-xl"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2.5 rounded-xl"
                >
                  {t.submit}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TICKET CREATE MODAL */}
      {showTicketModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-sm w-full space-y-3.5 shadow-2xl">
            <h3 className="text-sm font-bold text-slate-900">{t.raiseTicket}</h3>
            <form onSubmit={handleSubmitTicket} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Issue Category</label>
                <select
                  value={ticketCategory}
                  onChange={(e) => setTicketCategory(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                >
                  <option value="SALARY_MISMATCH">Salary / Daily Wage Mismatch</option>
                  <option value="PF_ESIC_NOT_CREDITED">EPFO UAN / ESIC Passbook Credit</option>
                  <option value="SITE_SAFETY">Site Safety & Height Gear Equipment</option>
                  <option value="LOAN_DOC_HELP">Bank Loan Document Assistance</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Subject</label>
                <input
                  type="text"
                  value={ticketSubject}
                  onChange={(e) => setTicketSubject(e.target.value)}
                  placeholder="Brief summary of the issue"
                  required
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Detailed Explanation</label>
                <textarea
                  value={ticketDesc}
                  onChange={(e) => setTicketDesc(e.target.value)}
                  placeholder="Explain the problem in detail..."
                  required
                  rows={3}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                />
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowTicketModal(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-2.5 rounded-xl"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-2.5 rounded-xl"
                >
                  {t.submit}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
