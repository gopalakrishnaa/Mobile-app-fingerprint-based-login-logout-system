import React, { useState, useEffect } from 'react';
import { Worker, WorkerRole, SiteLocation, AttendanceLog, AppView } from './types';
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
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [geoError, setGeoError] = useState<string | null>(null);
  
  // Registration State
  const [newWorker, setNewWorker] = useState<Partial<Worker>>({ role: WorkerRole.GENERAL, dailyWage: 500 });

  // Admin State
  const [adminReport, setAdminReport] = useState<string | null>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [dashboardTab, setDashboardTab] = useState<'OVERVIEW' | 'PAYROLL'>('OVERVIEW');

  // --- HELPERS ---
  
  // improved status check: returns true if the worker is currently checked in (last action was LOGIN)
  const isWorkerCheckedIn = (workerId: string) => {
    const todayLogs = attendanceLogs.filter(l => 
      l.workerId === workerId && 
      new Date(l.timestamp).toDateString() === new Date().toDateString()
    );
    // Logs are prepended, so index 0 is the latest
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
      isVerified: true, // Simulating instant KYC verification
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
      // const distance = calculateDistance(userLat, userLng, SITE_CONFIG.latitude, SITE_CONFIG.longitude);
      const isWithinSite = true; // Forced true for demo usability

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

  // --- RENDERERS ---

  const renderHome = () => (
    <div className="flex flex-col h-full bg-slate-900">
      <header className="p-6 bg-slate-800 border-b border-slate-700 shadow-lg z-10 sticky top-0">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-amber-500">SiteSafe</h1>
            <p className="text-xs text-slate-400">{SITE_CONFIG.name}</p>
          </div>
          <button 
            onClick={() => setCurrentView(AppView.ADMIN_DASHBOARD)}
            className="text-xs bg-slate-700 hover:bg-slate-600 px-3 py-2 rounded text-slate-200 font-medium"
          >
            Contractor Login
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto p-4 space-y-4">
        <div className="text-center mb-6 mt-4">
          <h2 className="text-xl text-white font-medium">Worker Attendance</h2>
          <p className="text-slate-400 text-sm">Select your profile to clock in/out</p>
        </div>

        <div className="grid grid-cols-2 gap-4 pb-20">
          {workers.map(worker => {
             const isPresent = isWorkerCheckedIn(worker.id);

             return (
              <button
                key={worker.id}
                onClick={() => handleWorkerSelect(worker)}
                className={`flex flex-col items-center p-4 rounded-xl border-2 transition-all active:scale-95 relative
                  ${isPresent 
                    ? 'bg-green-900/20 border-green-600/50' 
                    : 'bg-slate-800 border-slate-700 hover:border-amber-500/50'
                  }`}
              >
                {worker.isVerified && (
                  <div className="absolute top-2 right-2 text-green-500 bg-green-900/50 rounded-full p-1" title="KYC Verified">
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                  </div>
                )}
                <img 
                  src={`https://api.dicebear.com/7.x/micah/svg?seed=${worker.avatarSeed}&backgroundColor=b6e3f4`} 
                  alt={worker.name} 
                  className="w-16 h-16 rounded-full mb-3 bg-slate-700 object-cover"
                />
                <span className="font-bold text-base text-white leading-tight">{worker.name}</span>
                <span className="text-xs text-slate-400 uppercase mt-1">{worker.role}</span>
                {isPresent && (
                  <span className="mt-2 px-2 py-0.5 bg-green-600 text-white text-[10px] rounded-full animate-pulse">
                    On Duty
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
    <div className="flex flex-col h-full bg-slate-900">
       <header className="p-4 bg-slate-800 border-b border-slate-700 flex items-center shadow-lg">
        <button 
          onClick={() => setCurrentView(AppView.ADMIN_DASHBOARD)}
          className="mr-4 text-slate-400 hover:text-white"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
        </button>
        <h1 className="text-lg font-bold text-white">New Worker KYC</h1>
      </header>

      <main className="p-6 overflow-y-auto">
        <form onSubmit={handleRegisterWorker} className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm text-slate-400 font-bold uppercase">Full Name</label>
            <input 
              type="text" 
              required
              className="w-full bg-slate-800 border border-slate-600 rounded-lg p-3 text-white focus:border-amber-500 outline-none"
              placeholder="e.g. Rahul Sharma"
              value={newWorker.name || ''}
              onChange={e => setNewWorker({...newWorker, name: e.target.value})}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm text-slate-400 font-bold uppercase">Role</label>
            <select 
              className="w-full bg-slate-800 border border-slate-600 rounded-lg p-3 text-white focus:border-amber-500 outline-none"
              value={newWorker.role}
              onChange={e => setNewWorker({...newWorker, role: e.target.value as WorkerRole})}
            >
              {Object.values(WorkerRole).map(role => (
                <option key={role} value={role}>{role}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm text-slate-400 font-bold uppercase">Govt ID (Aadhaar/PAN)</label>
            <input 
              type="text" 
              required
              className="w-full bg-slate-800 border border-slate-600 rounded-lg p-3 text-white focus:border-amber-500 outline-none"
              placeholder="XXXX-XXXX-XXXX"
              value={newWorker.govtId || ''}
              onChange={e => setNewWorker({...newWorker, govtId: e.target.value})}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm text-slate-400 font-bold uppercase">Daily Wage (₹)</label>
            <input 
              type="number" 
              required
              className="w-full bg-slate-800 border border-slate-600 rounded-lg p-3 text-white focus:border-amber-500 outline-none"
              value={newWorker.dailyWage || ''}
              onChange={e => setNewWorker({...newWorker, dailyWage: parseInt(e.target.value)})}
            />
          </div>

          <button 
            type="submit"
            className="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-green-900/50 mt-8"
          >
            Verify & Register
          </button>
        </form>
      </main>
    </div>
  );

  const renderAdmin = () => {
    // Calculate Payouts
    const activeWorkersToday = workers.filter(w => isWorkerCheckedIn(w.id));

    const totalPayout = activeWorkersToday.reduce((sum, w) => sum + w.dailyWage, 0);

    return (
      <div className="flex flex-col h-full bg-slate-900">
        <header className="p-4 bg-slate-800 border-b border-slate-700 flex items-center justify-between shadow-lg">
          <div className="flex items-center">
            <button 
              onClick={() => setCurrentView(AppView.HOME)}
              className="mr-3 text-slate-400 hover:text-white"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            </button>
            <h1 className="text-lg font-bold text-white">Contractor Board</h1>
          </div>
          <button 
            onClick={() => setCurrentView(AppView.REGISTER_WORKER)}
            className="bg-amber-600 text-white px-3 py-1.5 rounded text-sm font-bold flex items-center gap-1"
          >
            <span>+</span> KYC
          </button>
        </header>

        <div className="flex p-2 gap-2 bg-slate-800 border-b border-slate-700">
          <button 
            onClick={() => setDashboardTab('OVERVIEW')}
            className={`flex-1 py-2 text-sm font-bold rounded ${dashboardTab === 'OVERVIEW' ? 'bg-slate-700 text-white' : 'text-slate-400'}`}
          >
            Overview & AI
          </button>
          <button 
            onClick={() => setDashboardTab('PAYROLL')}
            className={`flex-1 py-2 text-sm font-bold rounded ${dashboardTab === 'PAYROLL' ? 'bg-slate-700 text-white' : 'text-slate-400'}`}
          >
            Payroll & KYC
          </button>
        </div>

        <main className="flex-1 overflow-y-auto p-4 space-y-6">
          
          {dashboardTab === 'OVERVIEW' && (
            <>
              {/* Gemini Report Card */}
              <div className="bg-slate-800 rounded-xl p-5 border border-slate-700 shadow-sm">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">✨</span>
                    <h3 className="font-bold text-lg text-white">Daily Site Report</h3>
                  </div>
                  <button 
                    onClick={handleGenerateReport}
                    disabled={isGeneratingReport}
                    className={`text-xs px-3 py-2 rounded font-bold uppercase tracking-wider transition-colors
                      ${isGeneratingReport ? 'bg-slate-600 text-slate-400' : 'bg-amber-600 hover:bg-amber-500 text-white'}
                    `}
                  >
                    {isGeneratingReport ? 'Analyzing...' : 'Generate Report'}
                  </button>
                </div>
                
                <div className="bg-slate-900/50 rounded-lg p-4 min-h-[100px] text-sm text-slate-300 leading-relaxed whitespace-pre-line border border-slate-700/50">
                  {adminReport ? adminReport : "Tap 'Generate Report' to get an AI summary of attendance, compliance gaps, and estimated payroll."}
                </div>
              </div>

              {/* Activity Feed */}
              <div>
                <h3 className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-3 px-1">Live Feed</h3>
                {attendanceLogs.length === 0 ? (
                  <div className="text-center py-8 text-slate-600">No activity recorded today.</div>
                ) : (
                  <div className="space-y-2">
                    {attendanceLogs.map((log) => (
                      <div key={log.id} className="flex items-center justify-between bg-slate-800 p-3 rounded-lg border-l-4" style={{ borderLeftColor: log.type === 'LOGIN' ? '#16a34a' : '#ea580c' }}>
                        <div>
                          <div className="font-bold text-white text-sm">{log.workerName}</div>
                          <div className="text-xs text-slate-400">{new Date(log.timestamp).toLocaleTimeString()}</div>
                        </div>
                        <div className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${log.type === 'LOGIN' ? 'bg-green-900/40 text-green-400' : 'bg-orange-900/40 text-orange-400'}`}>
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
                  <div className="bg-slate-800 p-4 rounded-lg border border-slate-700">
                    <div className="text-slate-400 text-xs font-bold uppercase">Workers Present</div>
                    <div className="text-2xl font-bold text-white">{activeWorkersToday.length}</div>
                  </div>
                  <div className="bg-slate-800 p-4 rounded-lg border border-slate-700">
                    <div className="text-slate-400 text-xs font-bold uppercase">Est. Payout</div>
                    <div className="text-2xl font-bold text-green-400">₹{totalPayout}</div>
                  </div>
               </div>

               <div className="bg-slate-800 rounded-lg border border-slate-700 overflow-hidden">
                 <table className="w-full text-left text-sm">
                    <thead className="bg-slate-700 text-slate-300 uppercase text-xs font-bold">
                      <tr>
                        <th className="p-3">Worker</th>
                        <th className="p-3">KYC</th>
                        <th className="p-3 text-right">Wage</th>
                        <th className="p-3 text-center">PF Ready</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700">
                      {workers.map(worker => {
                        const isActive = isWorkerCheckedIn(worker.id);
                        return (
                          <tr key={worker.id} className={isActive ? 'bg-slate-800' : 'bg-slate-800/50 opacity-50'}>
                            <td className="p-3">
                              <div className="font-bold text-white">{worker.name}</div>
                              <div className="text-xs text-slate-400">{worker.role}</div>
                            </td>
                            <td className="p-3">
                              {worker.isVerified ? (
                                <span className="text-green-500 text-xs border border-green-500/30 bg-green-900/20 px-1 rounded">✓ Verified</span>
                              ) : (
                                <span className="text-red-400 text-xs border border-red-500/30 bg-red-900/20 px-1 rounded">! Missing</span>
                              )}
                            </td>
                            <td className="p-3 text-right font-mono text-slate-300">₹{worker.dailyWage}</td>
                            <td className="p-3 text-center">
                              <div className={`w-3 h-3 rounded-full mx-auto ${worker.isVerified ? 'bg-green-500' : 'bg-slate-600'}`}></div>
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

  const renderScanner = () => {
    const isCheckedIn = selectedWorker ? isWorkerCheckedIn(selectedWorker.id) : false;

    return (
      <div className="flex flex-col h-full bg-slate-900 relative">
        <button 
          onClick={() => {
              setCurrentView(AppView.HOME);
              setStatusMessage("");
              setIsProcessing(false);
          }}
          className="absolute top-4 left-4 p-2 text-slate-400 hover:text-white z-20"
        >
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
        </button>

        <div className="flex-1 flex flex-col items-center justify-center p-6">
          <div className="text-center mb-8">
            <img 
              src={`https://api.dicebear.com/7.x/micah/svg?seed=${selectedWorker?.avatarSeed}&backgroundColor=b6e3f4`} 
              alt="Avatar" 
              className="w-24 h-24 rounded-full mx-auto mb-4 border-4 border-slate-700"
            />
            <h2 className="text-2xl font-bold text-white">{selectedWorker?.name}</h2>
            <div className="flex items-center justify-center gap-2 mt-2 mb-4">
              <span className="text-amber-500 font-mono text-sm">{selectedWorker?.id}</span>
              {selectedWorker?.isVerified && (
                <span className="bg-green-600 text-white text-[10px] px-1.5 py-0.5 rounded font-bold uppercase">KYC Verified</span>
              )}
            </div>

            {/* ACTION INDICATOR */}
            <div className={`px-6 py-2 rounded-full font-bold text-lg uppercase tracking-widest shadow-lg ${isCheckedIn ? 'bg-orange-600 text-white shadow-orange-900/40' : 'bg-green-600 text-white shadow-green-900/40'}`}>
              {isCheckedIn ? "Scan to Logout" : "Scan to Login"}
            </div>
          </div>

          <Scanner 
            onScanComplete={handleScanComplete} 
            isScanning={isProcessing} 
            statusMessage={statusMessage} 
          />

          {geoError && (
            <div className="mt-4 p-3 bg-red-900/50 border border-red-500 rounded text-red-200 text-sm max-w-xs text-center">
              {geoError}
              <button 
                onClick={() => setGeoError(null)} 
                className="block w-full mt-2 py-1 bg-red-800 rounded uppercase font-bold text-xs"
              >
                Retry
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="h-full w-full bg-slate-900 text-white font-sans selection:bg-amber-500/30">
      {currentView === AppView.HOME && renderHome()}
      {currentView === AppView.SCANNER && renderScanner()}
      {currentView === AppView.ADMIN_DASHBOARD && renderAdmin()}
      {currentView === AppView.REGISTER_WORKER && renderRegister()}
    </div>
  );
}