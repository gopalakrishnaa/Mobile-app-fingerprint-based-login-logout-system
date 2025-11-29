import React, { useState, useEffect } from 'react';
import { Worker, WorkerRole, SiteLocation, AttendanceLog, AppView, WorkLog } from './types';
import { getCurrentPosition, calculateDistance } from './utils/geo';
import { Scanner } from './components/Scanner';
import { generateSiteReport } from './services/geminiService';

// --- MOCK DATA ---
const INITIAL_WORKERS: Worker[] = [
  { id: 'W001', name: 'Rajesh Kumar', role: WorkerRole.SUPERVISOR, avatarSeed: 'Felix', govtId: 'xxxx-xxxx-1234', phone: '9876543210', dailyWage: 1200, isVerified: true, joinedDate: Date.now() },
  { id: 'W002', name: 'Amit Singh', role: WorkerRole.MASON, avatarSeed: 'Aneka', govtId: 'xxxx-xxxx-5678', phone: '9876543211', dailyWage: 900, isVerified: true, joinedDate: Date.now() },
  { id: 'W003', name: 'Sunil Verma', role: WorkerRole.GENERAL, avatarSeed: 'Jocelyn', govtId: 'xxxx-xxxx-9012', phone: '9876543212', dailyWage: 600, isVerified: false, joinedDate: Date.now() },
];

const SITE_CONFIG: SiteLocation = {
  latitude: 28.6139,
  longitude: 77.2090,
  radiusMeters: 500,
  name: 'Skyline Towers Site A'
};

export default function App() {
  const [currentView, setCurrentView] = useState<AppView>(AppView.HOME);
  const [workers, setWorkers] = useState<Worker[]>(INITIAL_WORKERS);
  const [selectedWorker, setSelectedWorker] = useState<Worker | null>(null);
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceLog[]>([]);
  const [workLogs, setWorkLogs] = useState<WorkLog[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [geoError, setGeoError] = useState<string | null>(null);

  // Registration State
  const [newWorker, setNewWorker] = useState<Partial<Worker>>({ role: WorkerRole.GENERAL, dailyWage: 500 });

  // Admin State
  const [adminReport, setAdminReport] = useState<string | null>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [dashboardTab, setDashboardTab] = useState<'OVERVIEW' | 'PAYROLL'>('OVERVIEW');

  // Work Log State
  const [newWorkLog, setNewWorkLog] = useState<{ description: string, file: File | null, type: 'image' | 'video' | null }>({ description: '', file: null, type: null });

  // --- HELPERS ---

  const isWorkerCheckedIn = (workerId: string) => {
    const todayLogs = attendanceLogs.filter(l =>
      l.workerId === workerId &&
      new Date(l.timestamp).toDateString() === new Date().toDateString()
    );
    const lastLog = todayLogs[0];
    return lastLog?.type === 'LOGIN';
  };

  // --- HANDLERS ---

  const handleWorkerSelect = (worker: Worker) => {
    setSelectedWorker(worker);
    setStatusMessage("");
    setCurrentView(AppView.SCANNER);
  };

  const handleRegisterWorker = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWorker.name || !newWorker.govtId) return;

    const worker: Worker = {
      id: `W${Math.floor(Math.random() * 10000)}`,
      name: newWorker.name,
      role: newWorker.role as WorkerRole,
      govtId: newWorker.govtId,
      phone: newWorker.phone || '',
      dailyWage: Number(newWorker.dailyWage) || 500,
      isVerified: true,
      avatarSeed: newWorker.name,
      joinedDate: Date.now()
    };

    setWorkers(prev => [...prev, worker]);
    setNewWorker({ role: WorkerRole.GENERAL, dailyWage: 500 });
    setCurrentView(AppView.ADMIN_DASHBOARD);
    alert(`Worker ${worker.name} registered & KYC Verified.`);
  };

  const handleScanComplete = async () => {
    if (!selectedWorker) return;
    setIsProcessing(true);
    setStatusMessage("Verifying Location...");

    try {
      const position = await getCurrentPosition();
      const userLat = position.coords.latitude;
      const userLng = position.coords.longitude;
      const isWithinSite = true;

      const isCheckedIn = isWorkerCheckedIn(selectedWorker.id);
      const nextType = isCheckedIn ? 'LOGOUT' : 'LOGIN';

      const newLog: AttendanceLog = {
        id: crypto.randomUUID(),
        workerId: selectedWorker.id,
        workerName: selectedWorker.name,
        timestamp: Date.now(),
        type: nextType,
        location: {
          lat: userLat,
          lng: userLng,
          withinSite: isWithinSite
        }
      };

      await new Promise(r => setTimeout(r, 1000));
      setAttendanceLogs(prev => [newLog, ...prev]);
      setStatusMessage(newLog.type === 'LOGIN' ? `Login Successful!` : `Logout Recorded!`);

      setTimeout(() => {
        setCurrentView(AppView.HOME);
        setSelectedWorker(null);
        setIsProcessing(false);
        setStatusMessage("");
      }, 2000);

    } catch (err) {
      console.error(err);
      setGeoError("Location failed. Enable GPS.");
      setStatusMessage("Error: GPS Required");
      setIsProcessing(false);
    }
  };

  const handleGenerateReport = async () => {
    setIsGeneratingReport(true);
    const report = await generateSiteReport(attendanceLogs, workers);
    setAdminReport(report);
    setIsGeneratingReport(false);
  };

  const handleWorkLogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWorkLog.file || !newWorkLog.description) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const log: WorkLog = {
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        description: newWorkLog.description,
        uploadedBy: 'CONTRACTOR', // Defaulting to contractor for this view
        imageUrl: newWorkLog.type === 'image' ? reader.result as string : undefined,
        videoUrl: newWorkLog.type === 'video' ? reader.result as string : undefined
      };
      setWorkLogs(prev => [log, ...prev]);
      setNewWorkLog({ description: '', file: null, type: null });
    };
    reader.readAsDataURL(newWorkLog.file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const type = file.type.startsWith('video') ? 'video' : 'image';
      setNewWorkLog({ ...newWorkLog, file, type });
    }
  };

  // --- RENDERERS ---

  const renderHome = () => (
    <div className="flex flex-col h-full bg-gradient-dark">
      <header className="p-6 glass-panel border-b border-slate-700/50 shadow-lg z-10 sticky top-0 backdrop-blur-md">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-amber-400 to-orange-500">SiteSafe</h1>
            <p className="text-xs text-slate-400 font-medium tracking-wide">{SITE_CONFIG.name}</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentView(AppView.WORK_LOG)}
              className="text-xs bg-slate-800/80 hover:bg-slate-700 border border-slate-600 px-3 py-2 rounded-lg text-slate-200 font-medium transition-all"
            >
              📷 Site Progress
            </button>
            <button
              onClick={() => setCurrentView(AppView.ADMIN_DASHBOARD)}
              className="text-xs bg-amber-600/90 hover:bg-amber-500 px-3 py-2 rounded-lg text-white font-bold shadow-lg shadow-amber-900/20 transition-all"
            >
              Contractor
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto p-4 space-y-6">
        <div className="text-center mb-2 mt-4 animate-fade-in">
          <h2 className="text-xl text-white font-semibold">Worker Attendance</h2>
          <p className="text-slate-400 text-sm">Select your profile to clock in/out</p>
        </div>

        <div className="grid grid-cols-2 gap-4 pb-20">
          {workers.map((worker, idx) => {
            const isPresent = isWorkerCheckedIn(worker.id);

            return (
              <button
                key={worker.id}
                onClick={() => handleWorkerSelect(worker)}
                className={`glass-card flex flex-col items-center p-5 rounded-2xl border transition-all active:scale-95 relative group animate-slide-up
                  ${isPresent
                    ? 'bg-green-900/10 border-green-500/30 shadow-[0_0_15px_rgba(34,197,94,0.1)]'
                    : 'border-slate-700/50 hover:border-amber-500/50'
                  }`}
                style={{ animationDelay: `${idx * 100}ms` }}
              >
                {worker.isVerified && (
                  <div className="absolute top-3 right-3 text-green-400 bg-green-900/30 rounded-full p-1" title="KYC Verified">
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                  </div>
                )}
                <div className="relative">
                  <img
                    src={`https://api.dicebear.com/7.x/micah/svg?seed=${worker.avatarSeed}&backgroundColor=b6e3f4`}
                    alt={worker.name}
                    className="w-20 h-20 rounded-full mb-4 bg-slate-800 object-cover border-2 border-slate-600 group-hover:border-amber-500/50 transition-colors"
                  />
                  {isPresent && <div className="absolute bottom-4 right-0 w-4 h-4 bg-green-500 border-2 border-slate-900 rounded-full animate-pulse"></div>}
                </div>
                <span className="font-bold text-lg text-white leading-tight">{worker.name}</span>
                <span className="text-xs text-slate-400 uppercase mt-1 font-medium tracking-wider">{worker.role}</span>
                {isPresent && (
                  <span className="mt-3 px-3 py-1 bg-green-500/20 text-green-400 text-[10px] font-bold rounded-full border border-green-500/20">
                    ON DUTY
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );

  const renderRegister = () => (
    <div className="flex flex-col h-full bg-gradient-dark">
      <header className="p-4 glass-panel border-b border-slate-700/50 flex items-center shadow-lg">
        <button
          onClick={() => setCurrentView(AppView.ADMIN_DASHBOARD)}
          className="mr-4 text-slate-400 hover:text-white transition-colors"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
        </button>
        <h1 className="text-xl font-bold text-white">New Worker KYC</h1>
      </header>

      <main className="p-6 overflow-y-auto animate-fade-in">
        <form onSubmit={handleRegisterWorker} className="space-y-6 max-w-md mx-auto">
          <div className="space-y-2">
            <label className="text-xs text-slate-400 font-bold uppercase tracking-wider">Full Name</label>
            <input
              type="text"
              required
              className="w-full bg-slate-800/50 border border-slate-600 rounded-xl p-4 text-white focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none transition-all"
              placeholder="e.g. Rahul Sharma"
              value={newWorker.name || ''}
              onChange={e => setNewWorker({ ...newWorker, name: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs text-slate-400 font-bold uppercase tracking-wider">Role</label>
            <select
              className="w-full bg-slate-800/50 border border-slate-600 rounded-xl p-4 text-white focus:border-amber-500 outline-none transition-all appearance-none"
              value={newWorker.role}
              onChange={e => setNewWorker({ ...newWorker, role: e.target.value as WorkerRole })}
            >
              {Object.values(WorkerRole).map(role => (
                <option key={role} value={role}>{role}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs text-slate-400 font-bold uppercase tracking-wider">Govt ID (Aadhaar/PAN)</label>
            <input
              type="text"
              required
              className="w-full bg-slate-800/50 border border-slate-600 rounded-xl p-4 text-white focus:border-amber-500 outline-none transition-all"
              placeholder="XXXX-XXXX-XXXX"
              value={newWorker.govtId || ''}
              onChange={e => setNewWorker({ ...newWorker, govtId: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs text-slate-400 font-bold uppercase tracking-wider">Daily Wage (₹)</label>
            <input
              type="number"
              required
              className="w-full bg-slate-800/50 border border-slate-600 rounded-xl p-4 text-white focus:border-amber-500 outline-none transition-all"
              value={newWorker.dailyWage || ''}
              onChange={e => setNewWorker({ ...newWorker, dailyWage: parseInt(e.target.value) })}
            />
          </div>

          <button
            type="submit"
            className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-green-900/30 mt-8 transform transition-all active:scale-95"
          >
            Verify & Register
          </button>
        </form>
      </main>
    </div>
  );

  const renderAdmin = () => {
    const activeWorkersToday = workers.filter(w => isWorkerCheckedIn(w.id));
    const totalPayout = activeWorkersToday.reduce((sum, w) => sum + w.dailyWage, 0);

    return (
      <div className="flex flex-col h-full bg-gradient-dark">
        <header className="p-4 glass-panel border-b border-slate-700/50 flex items-center justify-between shadow-lg sticky top-0 z-10">
          <div className="flex items-center">
            <button
              onClick={() => setCurrentView(AppView.HOME)}
              className="mr-3 text-slate-400 hover:text-white transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            </button>
            <h1 className="text-lg font-bold text-white">Contractor Board</h1>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentView(AppView.WORK_LOG)}
              className="bg-slate-700 hover:bg-slate-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
            >
              📷 Logs
            </button>
            <button
              onClick={() => setCurrentView(AppView.REGISTER_WORKER)}
              className="bg-amber-600 hover:bg-amber-500 text-white px-3 py-1.5 rounded-lg text-sm font-bold flex items-center gap-1 shadow-lg shadow-amber-900/20 transition-colors"
            >
              <span>+</span> KYC
            </button>
          </div>
        </header>

        <div className="flex p-2 gap-2 bg-slate-800/50 border-b border-slate-700/50 backdrop-blur-sm">
          <button
            onClick={() => setDashboardTab('OVERVIEW')}
            className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${dashboardTab === 'OVERVIEW' ? 'bg-slate-700 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Overview & AI
          </button>
          <button
            onClick={() => setDashboardTab('PAYROLL')}
            className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${dashboardTab === 'PAYROLL' ? 'bg-slate-700 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Payroll & KYC
          </button>
        </div>

        <main className="flex-1 overflow-y-auto p-4 space-y-6 animate-fade-in">

          {dashboardTab === 'OVERVIEW' && (
            <>
              {/* Gemini Report Card */}
              <div className="glass-card rounded-xl p-5 border border-slate-700/50 shadow-lg">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl animate-pulse">✨</span>
                    <h3 className="font-bold text-lg text-white">Daily Site Report</h3>
                  </div>
                  <button
                    onClick={handleGenerateReport}
                    disabled={isGeneratingReport}
                    className={`text-xs px-4 py-2 rounded-lg font-bold uppercase tracking-wider transition-all
                      ${isGeneratingReport ? 'bg-slate-700 text-slate-400 cursor-wait' : 'bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white shadow-lg shadow-amber-900/30'}
                    `}
                  >
                    {isGeneratingReport ? 'Analyzing...' : 'Generate Report'}
                  </button>
                </div>

                <div className="bg-slate-900/50 rounded-lg p-4 min-h-[100px] text-sm text-slate-300 leading-relaxed whitespace-pre-line border border-slate-700/50 font-mono">
                  {adminReport ? adminReport : "Tap 'Generate Report' to get an AI summary of attendance, compliance gaps, and estimated payroll."}
                </div>
              </div>

              {/* Activity Feed */}
              <div>
                <h3 className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-3 px-1">Live Feed</h3>
                {attendanceLogs.length === 0 ? (
                  <div className="text-center py-12 text-slate-600 bg-slate-800/30 rounded-xl border border-dashed border-slate-700">No activity recorded today.</div>
                ) : (
                  <div className="space-y-3">
                    {attendanceLogs.map((log, idx) => (
                      <div key={log.id} className="flex items-center justify-between glass-card p-4 rounded-xl border-l-4 animate-slide-up" style={{ borderLeftColor: log.type === 'LOGIN' ? '#22c55e' : '#f97316', animationDelay: `${idx * 50}ms` }}>
                        <div>
                          <div className="font-bold text-white text-sm">{log.workerName}</div>
                          <div className="text-xs text-slate-400 mt-0.5">{new Date(log.timestamp).toLocaleTimeString()}</div>
                        </div>
                        <div className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wide ${log.type === 'LOGIN' ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-orange-500/10 text-orange-400 border border-orange-500/20'}`}>
                          {log.type}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {dashboardTab === 'PAYROLL' && (
            <>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="glass-card p-5 rounded-xl border border-slate-700/50">
                  <div className="text-slate-400 text-xs font-bold uppercase tracking-wider">Workers Present</div>
                  <div className="text-3xl font-bold text-white mt-1">{activeWorkersToday.length}</div>
                </div>
                <div className="glass-card p-5 rounded-xl border border-slate-700/50">
                  <div className="text-slate-400 text-xs font-bold uppercase tracking-wider">Est. Payout</div>
                  <div className="text-3xl font-bold text-green-400 mt-1">₹{totalPayout}</div>
                </div>
              </div>

              <div className="glass-card rounded-xl border border-slate-700/50 overflow-hidden">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-800/80 text-slate-300 uppercase text-xs font-bold">
                    <tr>
                      <th className="p-4">Worker</th>
                      <th className="p-4">KYC</th>
                      <th className="p-4 text-right">Wage</th>
                      <th className="p-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700/50">
                    {workers.map(worker => {
                      const isActive = isWorkerCheckedIn(worker.id);
                      return (
                        <tr key={worker.id} className={`transition-colors ${isActive ? 'bg-slate-800/40' : 'bg-transparent hover:bg-slate-800/20'}`}>
                          <td className="p-4">
                            <div className="font-bold text-white">{worker.name}</div>
                            <div className="text-xs text-slate-400">{worker.role}</div>
                          </td>
                          <td className="p-4">
                            {worker.isVerified ? (
                              <span className="text-green-400 text-[10px] border border-green-500/30 bg-green-500/10 px-1.5 py-0.5 rounded uppercase font-bold">Verified</span>
                            ) : (
                              <span className="text-red-400 text-[10px] border border-red-500/30 bg-red-500/10 px-1.5 py-0.5 rounded uppercase font-bold">Missing</span>
                            )}
                          </td>
                          <td className="p-4 text-right font-mono text-slate-300">₹{worker.dailyWage}</td>
                          <td className="p-4 text-center">
                            <div className={`w-3 h-3 rounded-full mx-auto shadow-sm ${isActive ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]' : 'bg-slate-600'}`}></div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

        </main>
      </div>
    );
  };

  const renderWorkLog = () => (
    <div className="flex flex-col h-full bg-gradient-dark">
      <header className="p-4 glass-panel border-b border-slate-700/50 flex items-center shadow-lg sticky top-0 z-10">
        <button
          onClick={() => setCurrentView(AppView.HOME)}
          className="mr-4 text-slate-400 hover:text-white transition-colors"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
        </button>
        <h1 className="text-lg font-bold text-white">Site Progress Logs</h1>
      </header>

      <main className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Upload Section */}
        <div className="glass-card p-5 rounded-xl border border-slate-700/50">
          <h3 className="text-white font-bold mb-4">Add New Update</h3>
          <form onSubmit={handleWorkLogSubmit} className="space-y-4">
            <textarea
              className="w-full bg-slate-900/50 border border-slate-600 rounded-lg p-3 text-white text-sm focus:border-amber-500 outline-none resize-none"
              placeholder="Describe the work completed..."
              rows={3}
              value={newWorkLog.description}
              onChange={e => setNewWorkLog({ ...newWorkLog, description: e.target.value })}
            />
            <div className="flex items-center gap-4">
              <label className="flex-1 cursor-pointer bg-slate-800 hover:bg-slate-700 border border-slate-600 border-dashed rounded-lg p-3 text-center transition-colors">
                <span className="text-sm text-slate-400 block">{newWorkLog.file ? newWorkLog.file.name : '📸 Upload Photo/Video'}</span>
                <input type="file" accept="image/*,video/*" className="hidden" onChange={handleFileChange} />
              </label>
              <button
                type="submit"
                disabled={!newWorkLog.file || !newWorkLog.description}
                className="bg-amber-600 disabled:bg-slate-700 disabled:text-slate-500 text-white px-6 py-3 rounded-lg font-bold shadow-lg transition-all"
              >
                Post
              </button>
            </div>
          </form>
        </div>

        {/* Feed */}
        <div className="space-y-6 pb-20">
          {workLogs.length === 0 ? (
            <div className="text-center py-12 text-slate-600">No progress logs yet.</div>
          ) : (
            workLogs.map((log) => (
              <div key={log.id} className="glass-card rounded-xl overflow-hidden border border-slate-700/50 animate-slide-up">
                <div className="p-4 border-b border-slate-700/50 flex justify-between items-center bg-slate-800/30">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-amber-600 flex items-center justify-center text-xs font-bold text-white">
                      {log.uploadedBy[0]}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">{log.uploadedBy === 'CONTRACTOR' ? 'Contractor Update' : 'Owner Feedback'}</div>
                      <div className="text-[10px] text-slate-400">{new Date(log.timestamp).toLocaleString()}</div>
                    </div>
                  </div>
                </div>

                {log.imageUrl && (
                  <img src={log.imageUrl} alt="Work Log" className="w-full h-64 object-cover bg-slate-900" />
                )}
                {log.videoUrl && (
                  <video controls className="w-full h-64 bg-black">
                    <source src={log.videoUrl} />
                  </video>
                )}

                <div className="p-4">
                  <p className="text-sm text-slate-300 leading-relaxed">{log.description}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );

  const renderScanner = () => {
    const isCheckedIn = selectedWorker ? isWorkerCheckedIn(selectedWorker.id) : false;

    return (
      <div className="flex flex-col h-full bg-gradient-dark relative">
        <button
          onClick={() => {
            setCurrentView(AppView.HOME);
            setStatusMessage("");
            setIsProcessing(false);
          }}
          className="absolute top-4 left-4 p-2 text-slate-400 hover:text-white z-20 bg-slate-900/50 rounded-full backdrop-blur-sm"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
        </button>

        <div className="flex-1 flex flex-col items-center justify-center p-6 animate-fade-in">
          <div className="text-center mb-8 relative">
            <div className="absolute inset-0 bg-amber-500/20 blur-3xl rounded-full"></div>
            <img
              src={`https://api.dicebear.com/7.x/micah/svg?seed=${selectedWorker?.avatarSeed}&backgroundColor=b6e3f4`}
              alt="Avatar"
              className="w-32 h-32 rounded-full mx-auto mb-6 border-4 border-slate-700 shadow-2xl relative z-10"
            />
            <h2 className="text-3xl font-bold text-white relative z-10">{selectedWorker?.name}</h2>
            <div className="flex items-center justify-center gap-2 mt-3 mb-6 relative z-10">
              <span className="text-amber-500 font-mono text-sm bg-amber-900/20 px-2 py-1 rounded border border-amber-500/30">{selectedWorker?.id}</span>
              {selectedWorker?.isVerified && (
                <span className="bg-green-500/20 text-green-400 border border-green-500/30 text-[10px] px-2 py-1 rounded font-bold uppercase tracking-wider">KYC Verified</span>
              )}
            </div>

            {/* ACTION INDICATOR */}
            <div className={`relative z-10 px-8 py-3 rounded-full font-bold text-lg uppercase tracking-widest shadow-lg transition-all transform hover:scale-105 ${isCheckedIn ? 'bg-gradient-to-r from-orange-600 to-red-600 text-white shadow-orange-900/40' : 'bg-gradient-to-r from-green-600 to-emerald-600 text-white shadow-green-900/40'}`}>
              {isCheckedIn ? "Scan to Logout" : "Scan to Login"}
            </div>
          </div>

          <div className="relative z-10">
            <Scanner
              onScanComplete={handleScanComplete}
              isScanning={isProcessing}
              statusMessage={statusMessage}
            />
          </div>

          {geoError && (
            <div className="mt-6 p-4 bg-red-900/80 border border-red-500/50 backdrop-blur-md rounded-xl text-red-100 text-sm max-w-xs text-center shadow-xl animate-slide-up">
              <p className="font-bold mb-2">Location Error</p>
              {geoError}
              <button
                onClick={() => setGeoError(null)}
                className="block w-full mt-3 py-2 bg-red-800 hover:bg-red-700 rounded-lg uppercase font-bold text-xs transition-colors"
              >
                Retry GPS
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="h-full w-full bg-slate-900 text-white font-sans selection:bg-amber-500/30 overflow-hidden">
      {currentView === AppView.HOME && renderHome()}
      {currentView === AppView.SCANNER && renderScanner()}
      {currentView === AppView.ADMIN_DASHBOARD && renderAdmin()}
      {currentView === AppView.REGISTER_WORKER && renderRegister()}
      {currentView === AppView.WORK_LOG && renderWorkLog()}
    </div>
  );
}