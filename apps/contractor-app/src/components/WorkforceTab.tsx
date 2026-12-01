import React, { useState, useEffect } from 'react';
import { Users, Plus, MapPin, Building2, CheckCircle2, AlertCircle, ShieldAlert } from 'lucide-react';
import { api } from '../api';

export const WorkforceTab: React.FC = () => {
  const [workers, setWorkers] = useState<any[]>([]);
  const [sites, setSites] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [showSiteModal, setShowSiteModal] = useState(false);
  const [siteName, setSiteName] = useState('');
  const [clientName, setClientName] = useState('');
  const [location, setLocation] = useState('');
  const [address, setAddress] = useState('');

  const [showEditRateModal, setShowEditRateModal] = useState(false);
  const [selectedMapping, setSelectedMapping] = useState<any>(null);
  const [newWageMode, setNewWageMode] = useState('DAILY_CTC');
  const [newRate, setNewRate] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [wRes, sRes] = await Promise.all([
        api.getJson('/contractor/workers'),
        api.getJson('/contractor/sites'),
      ]);
      if (wRes.success) setWorkers(wRes.workers || []);
      if (sRes.success) setSites(sRes.sites || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteName || !clientName || !location) return;
    const res = await api.postJson('/contractor/sites', {
      name: siteName,
      clientName,
      location,
      address,
    });
    if (res.success) {
      setShowSiteModal(false);
      setSiteName('');
      setClientName('');
      setLocation('');
      setAddress('');
      fetchData();
    }
  };

  const handleUpdateWorkerMapping = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMapping || !newRate) return;
    const res = await api.postJson('/contractor/workers/map', {
      mappingId: selectedMapping.id,
      workerId: selectedMapping.workerId,
      workSiteId: selectedMapping.workSiteId,
      wageMode: newWageMode,
      declaredDailyRate: Number(newRate),
    });
    if (res.success) {
      setShowEditRateModal(false);
      setSelectedMapping(null);
      fetchData();
    }
  };

  return (
    <div className="p-4 space-y-4 pb-20">
      {/* Work Sites Header & Card */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">Work Sites Manager</h2>
          <p className="text-xs text-slate-500">{sites.length} Active Work Sites</p>
        </div>
        <button
          onClick={() => setShowSiteModal(true)}
          className="bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold py-1.5 px-3 rounded-lg flex items-center space-x-1 shadow-sm active:scale-95"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Site</span>
        </button>
      </div>

      <div className="space-y-2">
        {sites.map((s) => (
          <div key={s.id} className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm space-y-1">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] font-bold text-sky-700 uppercase">{s.clientName}</span>
                <h3 className="text-xs font-bold text-slate-900">{s.name}</h3>
              </div>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">
                Active
              </span>
            </div>
            <p className="text-[11px] text-slate-500 flex items-center space-x-1">
              <MapPin className="w-3 h-3 text-slate-400 flex-shrink-0" />
              <span className="truncate">{s.address}</span>
            </p>
          </div>
        ))}
      </div>

      {/* Mapped Employees Directory */}
      <div className="pt-2">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">Mapped Employees ("Map My Team")</h2>
            <p className="text-xs text-slate-500">Wage Modes & Statutory Packaging</p>
          </div>
        </div>

        <div className="space-y-2.5">
          {workers.map((m) => {
            const w = m.worker;
            const u = w?.user;
            const isCtc = m.wageCalculationMode === 'DAILY_CTC';
            // Section 31(3) effective gross
            const effectiveGross = isCtc ? Math.floor(m.declaredDailyRate / 1.0975) : m.declaredDailyRate;
            const isMinWageViolated = effectiveGross < 700; // Kerala minimum daily wage

            return (
              <div
                key={m.id}
                className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm space-y-2"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <div className="flex items-center space-x-1.5">
                      <h4 className="text-xs font-extrabold text-slate-900">{u?.name}</h4>
                      <span className="text-[10px] bg-slate-100 text-slate-600 font-semibold px-1.5 py-0.2 rounded">
                        {w?.tradeRole?.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">Phone: +91 {u?.phone} • Aadhaar: {w?.aadhaarNumber}</p>
                    <p className="text-[11px] text-sky-700 font-medium">Site: {m.workSite?.name || 'Unassigned'}</p>
                  </div>

                  <div className="text-right">
                    <span className="text-sm font-black text-slate-900">₹{m.declaredDailyRate}/day</span>
                    <span
                      className={`block text-[10px] font-bold ${
                        isCtc ? 'text-indigo-600' : 'text-slate-600'
                      }`}
                    >
                      {isCtc ? 'Daily CTC Mode' : 'Standard Gross'}
                    </span>
                  </div>
                </div>

                {/* Section 31(3) Protection Breakdown */}
                <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 flex items-center justify-between text-[11px]">
                  <div>
                    <span className="text-slate-500">Declared Daily Gross: </span>
                    <strong className="text-slate-800">₹{effectiveGross}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">ER Statutory: </span>
                    <strong className="text-emerald-700">+₹{m.declaredDailyRate - effectiveGross}</strong>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedMapping(m);
                      setNewWageMode(m.wageCalculationMode);
                      setNewRate(String(m.declaredDailyRate));
                      setShowEditRateModal(true);
                    }}
                    className="text-[10px] text-sky-700 font-bold hover:underline"
                  >
                    Edit Rate
                  </button>
                </div>

                {isMinWageViolated && (
                  <div className="flex items-center space-x-1 text-[10px] text-rose-600 font-semibold">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Warning: Daily gross is below Kerala notified minimum wage (₹700)</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* CREATE SITE MODAL */}
      {showSiteModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-sm w-full space-y-3.5 shadow-2xl">
            <h3 className="text-sm font-bold text-slate-900">Add New Work Site</h3>
            <form onSubmit={handleCreateSite} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Site Name</label>
                <input
                  type="text"
                  value={siteName}
                  onChange={(e) => setSiteName(e.target.value)}
                  placeholder="e.g. Marine Drive Luxury Villas"
                  required
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Client / Developer Name</label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="e.g. Skyline Builders"
                  required
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Location / City</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Marine Drive, Ernakulam"
                  required
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Detailed Site Address</label>
                <textarea
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Building No, Street, Pincode"
                  rows={2}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                />
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSiteModal(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-2.5 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold py-2.5 rounded-xl"
                >
                  Save Site
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT RATE MODAL */}
      {showEditRateModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-sm w-full space-y-3.5 shadow-2xl">
            <h3 className="text-sm font-bold text-slate-900">Configure Wage Mode & Rate</h3>
            <p className="text-xs text-slate-500">
              Worker: <strong>{selectedMapping?.worker?.user?.name}</strong>
            </p>

            <form onSubmit={handleUpdateWorkerMapping} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Wage Calculation Mode</label>
                <select
                  value={newWageMode}
                  onChange={(e) => setNewWageMode(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-semibold"
                >
                  <option value="DAILY_CTC">Daily CTC Mode (Reverse Packaging)</option>
                  <option value="STANDARD_GROSS">Standard Gross Wage</option>
                </select>
                <span className="text-[10px] text-slate-400 block mt-1">
                  * Daily CTC mode reverse-calculates declared gross so that Gross + Employer PF/ESIC = Daily Budget under Section 31(3).
                </span>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Declared Daily Rate (₹)</label>
                <input
                  type="number"
                  value={newRate}
                  onChange={(e) => setNewRate(e.target.value)}
                  placeholder="e.g. 950"
                  required
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-mono font-bold"
                />
              </div>

              <div className="flex space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditRateModal(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-2.5 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold py-2.5 rounded-xl"
                >
                  Update Rate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
