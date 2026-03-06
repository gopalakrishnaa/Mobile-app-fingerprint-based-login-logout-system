import React from 'react';
import { Worker, AttendanceLog, WorkerRole } from '../types';

interface AdminDashboardPageProps {
    workers: Worker[];
    attendanceLogs: AttendanceLog[];
    isWorkerCheckedIn: (workerId: string) => boolean;
    adminReport: string | null;
    isGeneratingReport: boolean;
    onGenerateReport: () => void;
    onNavigateRegister: () => void;
    onNavigateWorkLog: () => void;
    onBack: () => void;
}

const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
    workers,
    attendanceLogs,
    isWorkerCheckedIn,
    adminReport,
    isGeneratingReport,
    onGenerateReport,
    onNavigateRegister,
    onNavigateWorkLog,
    onBack,
}) => {
    const [dashboardTab, setDashboardTab] = React.useState<'OVERVIEW' | 'PAYROLL'>('OVERVIEW');

    const activeWorkersToday = workers.filter(w => isWorkerCheckedIn(w.id));
    const totalPayout = activeWorkersToday.reduce((sum, w) => sum + w.dailyWage, 0);

    return (
        <div className="flex flex-col h-full bg-gradient-dark">
            <header className="p-4 glass-panel border-b border-slate-700/50 flex items-center justify-between shadow-lg sticky top-0 z-10">
                <div className="flex items-center">
                    <button
                        onClick={onBack}
                        className="mr-3 text-slate-400 hover:text-white transition-colors"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                    </button>
                    <h1 className="text-lg font-bold text-white">Contractor Board</h1>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={onNavigateWorkLog}
                        className="bg-slate-700 hover:bg-slate-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
                    >
                        📷 Logs
                    </button>
                    <button
                        onClick={onNavigateRegister}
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
                                    onClick={onGenerateReport}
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
                                                <div className="text-xs text-slate-400 mt-0.5">
                                                    {new Date(log.timestamp).toLocaleTimeString()}
                                                    {!log.location.withinSite && (
                                                        <span className="ml-2 text-orange-400 font-bold">⚠ Off-site</span>
                                                    )}
                                                </div>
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

export default AdminDashboardPage;
