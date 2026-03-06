import React, { useState } from 'react';
import { Worker, WorkerRole } from '../types';

interface RegisterWorkerPageProps {
    onRegister: (worker: Worker) => void;
    onBack: () => void;
}

const RegisterWorkerPage: React.FC<RegisterWorkerPageProps> = ({ onRegister, onBack }) => {
    const [newWorker, setNewWorker] = useState<Partial<Worker>>({ role: WorkerRole.GENERAL, dailyWage: 500 });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newWorker.name || !newWorker.govtId) return;

        const worker: Worker = {
            id: crypto.randomUUID(),
            name: newWorker.name,
            role: newWorker.role as WorkerRole,
            govtId: newWorker.govtId,
            phone: newWorker.phone || '',
            dailyWage: Number(newWorker.dailyWage) || 500,
            isVerified: true,
            avatarSeed: newWorker.name,
            joinedDate: Date.now(),
        };

        onRegister(worker);
        setNewWorker({ role: WorkerRole.GENERAL, dailyWage: 500 });
    };

    return (
        <div className="flex flex-col h-full bg-gradient-dark">
            <header className="p-4 glass-panel border-b border-slate-700/50 flex items-center shadow-lg">
                <button
                    onClick={onBack}
                    className="mr-4 text-slate-400 hover:text-white transition-colors"
                >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                </button>
                <h1 className="text-xl font-bold text-white">New Worker KYC</h1>
            </header>

            <main className="p-6 overflow-y-auto animate-fade-in">
                <form onSubmit={handleSubmit} className="space-y-6 max-w-md mx-auto">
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
};

export default RegisterWorkerPage;
