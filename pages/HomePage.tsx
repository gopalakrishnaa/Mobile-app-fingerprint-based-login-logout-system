import React from 'react';
import { Worker, SiteLocation } from '../types';

interface HomePageProps {
    workers: Worker[];
    isWorkerCheckedIn: (workerId: string) => boolean;
    onWorkerSelect: (worker: Worker) => void;
    onNavigateWorkLog: () => void;
    onNavigateAdmin: () => void;
    siteConfig: SiteLocation;
}

const HomePage: React.FC<HomePageProps> = ({
    workers,
    isWorkerCheckedIn,
    onWorkerSelect,
    onNavigateWorkLog,
    onNavigateAdmin,
    siteConfig,
}) => (
    <div className="flex flex-col h-full bg-gradient-dark">
        <header className="p-6 glass-panel border-b border-slate-700/50 shadow-lg z-10 sticky top-0 backdrop-blur-md">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-amber-400 to-orange-500">SiteSafe</h1>
                    <p className="text-xs text-slate-400 font-medium tracking-wide">{siteConfig.name}</p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={onNavigateWorkLog}
                        className="text-xs bg-slate-800/80 hover:bg-slate-700 border border-slate-600 px-3 py-2 rounded-lg text-slate-200 font-medium transition-all"
                    >
                        📷 Site Progress
                    </button>
                    <button
                        onClick={onNavigateAdmin}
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
                            onClick={() => onWorkerSelect(worker)}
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

export default HomePage;
