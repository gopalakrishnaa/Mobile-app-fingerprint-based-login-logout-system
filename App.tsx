import React, { useState, useEffect, useCallback } from 'react';
import { Worker, WorkerRole, SiteLocation, AttendanceLog, AppView, WorkLog } from './types';
import { getCurrentPosition, calculateDistance } from './utils/geo';
import { generateSiteReport } from './services/geminiService';
import {
  loadWorkers, saveWorkers,
  loadAttendanceLogs, saveAttendanceLogs,
  loadWorkLogs, saveWorkLogs,
} from './utils/storage';
import { AdminAuth } from './components/AdminAuth';
import HomePage from './pages/HomePage';
import ScannerPage from './pages/ScannerPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import RegisterWorkerPage from './pages/RegisterWorkerPage';
import WorkLogPage from './pages/WorkLogPage';

// --- DEFAULT DATA (used only on first-ever load) ---
const DEFAULT_WORKERS: Worker[] = [
  { id: 'W001', name: 'Rajesh Kumar', role: WorkerRole.SUPERVISOR, avatarSeed: 'Felix', govtId: 'xxxx-xxxx-1234', phone: '9876543210', dailyWage: 1200, isVerified: true, joinedDate: Date.now() },
  { id: 'W002', name: 'Amit Singh', role: WorkerRole.MASON, avatarSeed: 'Aneka', govtId: 'xxxx-xxxx-5678', phone: '9876543211', dailyWage: 900, isVerified: true, joinedDate: Date.now() },
  { id: 'W003', name: 'Sunil Verma', role: WorkerRole.GENERAL, avatarSeed: 'Jocelyn', govtId: 'xxxx-xxxx-9012', phone: '9876543212', dailyWage: 600, isVerified: false, joinedDate: Date.now() },
];

const SITE_CONFIG: SiteLocation = {
  latitude: 28.6139,
  longitude: 77.2090,
  radiusMeters: 500,
  name: 'Skyline Towers Site A',
};

export default function App() {
  // --- STATE ---
  const [currentView, setCurrentView] = useState<AppView>(AppView.HOME);
  const [workers, setWorkers] = useState<Worker[]>(() => loadWorkers(DEFAULT_WORKERS));
  const [selectedWorker, setSelectedWorker] = useState<Worker | null>(null);
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceLog[]>(() => loadAttendanceLogs());
  const [workLogs, setWorkLogs] = useState<WorkLog[]>(() => loadWorkLogs());
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [geoError, setGeoError] = useState<string | null>(null);

  // Admin state
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [adminReport, setAdminReport] = useState<string | null>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  // --- PERSIST TO LOCALSTORAGE ---
  useEffect(() => { saveWorkers(workers); }, [workers]);
  useEffect(() => { saveAttendanceLogs(attendanceLogs); }, [attendanceLogs]);
  useEffect(() => { saveWorkLogs(workLogs); }, [workLogs]);

  // --- HELPERS ---
  const isWorkerCheckedIn = useCallback((workerId: string) => {
    const todayLogs = attendanceLogs.filter(l =>
      l.workerId === workerId &&
      new Date(l.timestamp).toDateString() === new Date().toDateString()
    );
    const latestLog = todayLogs[0];
    return latestLog?.type === 'LOGIN';
  }, [attendanceLogs]);

  // --- HANDLERS ---

  const handleWorkerSelect = (worker: Worker) => {
    setSelectedWorker(worker);
    setStatusMessage('');
    setGeoError(null);
    setCurrentView(AppView.SCANNER);
  };

  const handleScanComplete = async () => {
    if (!selectedWorker) return;
    setIsProcessing(true);
    setStatusMessage('Verifying Location...');

    try {
      const position = await getCurrentPosition();
      const userLat = position.coords.latitude;
      const userLng = position.coords.longitude;

      // ✅ FIXED: Actually use geo-fence distance calculation
      const distance = calculateDistance(
        userLat, userLng,
        SITE_CONFIG.latitude, SITE_CONFIG.longitude
      );
      const isWithinSite = distance <= SITE_CONFIG.radiusMeters;

      if (!isWithinSite) {
        setStatusMessage(`⚠ Off-site (${Math.round(distance)}m away). Logging anyway.`);
      }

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
          withinSite: isWithinSite,
        },
      };

      await new Promise(r => setTimeout(r, 500));
      setAttendanceLogs(prev => [newLog, ...prev]);
      setStatusMessage(
        newLog.type === 'LOGIN'
          ? `Login Successful!${!isWithinSite ? ' (off-site)' : ''}`
          : `Logout Recorded!${!isWithinSite ? ' (off-site)' : ''}`
      );

      setTimeout(() => {
        setCurrentView(AppView.HOME);
        setSelectedWorker(null);
        setIsProcessing(false);
        setStatusMessage('');
      }, 2000);
    } catch (err) {
      console.error(err);
      setGeoError('Location failed. Enable GPS.');
      setStatusMessage('Error: GPS Required');
      setIsProcessing(false);
    }
  };

  const handleRegisterWorker = (worker: Worker) => {
    setWorkers(prev => [...prev, worker]);
    setCurrentView(AppView.ADMIN_DASHBOARD);
    showToast(`${worker.name} registered & KYC Verified.`);
  };

  const handleGenerateReport = async () => {
    setIsGeneratingReport(true);
    const report = await generateSiteReport(attendanceLogs, workers);
    setAdminReport(report);
    setIsGeneratingReport(false);
  };

  const handleAddWorkLog = (log: WorkLog) => {
    setWorkLogs(prev => [log, ...prev]);
  };

  const handleNavigateAdmin = () => {
    setIsAdminAuthenticated(false); // require re-auth each time
    setCurrentView(AppView.ADMIN_DASHBOARD);
  };

  // --- RENDER ---
  return (
    <div className="h-full w-full bg-slate-900 text-white font-sans selection:bg-amber-500/30 overflow-hidden">
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 bg-green-700/90 border border-green-500/50 backdrop-blur-md rounded-xl text-white text-sm font-medium shadow-xl animate-slide-up pointer-events-none">
          {toast}
        </div>
      )}
      {currentView === AppView.HOME && (
        <HomePage
          workers={workers}
          isWorkerCheckedIn={isWorkerCheckedIn}
          onWorkerSelect={handleWorkerSelect}
          onNavigateWorkLog={() => setCurrentView(AppView.WORK_LOG)}
          onNavigateAdmin={handleNavigateAdmin}
          siteConfig={SITE_CONFIG}
        />
      )}

      {currentView === AppView.SCANNER && (
        <ScannerPage
          selectedWorker={selectedWorker}
          isWorkerCheckedIn={isWorkerCheckedIn}
          onScanComplete={handleScanComplete}
          isProcessing={isProcessing}
          statusMessage={statusMessage}
          geoError={geoError}
          onClearGeoError={() => setGeoError(null)}
          onBack={() => {
            setCurrentView(AppView.HOME);
            setStatusMessage('');
            setIsProcessing(false);
          }}
        />
      )}

      {currentView === AppView.ADMIN_DASHBOARD && !isAdminAuthenticated && (
        <AdminAuth
          onAuthenticated={() => setIsAdminAuthenticated(true)}
          onBack={() => setCurrentView(AppView.HOME)}
        />
      )}

      {currentView === AppView.ADMIN_DASHBOARD && isAdminAuthenticated && (
        <AdminDashboardPage
          workers={workers}
          attendanceLogs={attendanceLogs}
          isWorkerCheckedIn={isWorkerCheckedIn}
          adminReport={adminReport}
          isGeneratingReport={isGeneratingReport}
          onGenerateReport={handleGenerateReport}
          onNavigateRegister={() => setCurrentView(AppView.REGISTER_WORKER)}
          onNavigateWorkLog={() => setCurrentView(AppView.WORK_LOG)}
          onBack={() => {
            setCurrentView(AppView.HOME);
            setIsAdminAuthenticated(false);
          }}
        />
      )}

      {currentView === AppView.REGISTER_WORKER && (
        <RegisterWorkerPage
          onRegister={handleRegisterWorker}
          onBack={() => setCurrentView(AppView.ADMIN_DASHBOARD)}
        />
      )}

      {currentView === AppView.WORK_LOG && (
        <WorkLogPage
          workLogs={workLogs}
          onAddWorkLog={handleAddWorkLog}
          onBack={() => setCurrentView(AppView.HOME)}
        />
      )}
    </div>
  );
}