import React, { useState } from 'react';
import { WorkLog } from '../types';

interface WorkLogPageProps {
    workLogs: WorkLog[];
    onAddWorkLog: (log: WorkLog) => void;
    onBack: () => void;
}

const WorkLogPage: React.FC<WorkLogPageProps> = ({ workLogs, onAddWorkLog, onBack }) => {
    const [newWorkLog, setNewWorkLog] = useState<{ description: string; file: File | null; type: 'image' | 'video' | null }>({
        description: '',
        file: null,
        type: null,
    });

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            const type = file.type.startsWith('video') ? 'video' : 'image';
            setNewWorkLog({ ...newWorkLog, file, type });
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newWorkLog.file || !newWorkLog.description) return;

        const reader = new FileReader();
        reader.onloadend = () => {
            const log: WorkLog = {
                id: crypto.randomUUID(),
                timestamp: Date.now(),
                description: newWorkLog.description,
                uploadedBy: 'CONTRACTOR',
                imageUrl: newWorkLog.type === 'image' ? (reader.result as string) : undefined,
                videoUrl: newWorkLog.type === 'video' ? (reader.result as string) : undefined,
            };
            onAddWorkLog(log);
            setNewWorkLog({ description: '', file: null, type: null });
        };
        reader.readAsDataURL(newWorkLog.file);
    };

    return (
        <div className="flex flex-col h-full bg-gradient-dark">
            <header className="p-4 glass-panel border-b border-slate-700/50 flex items-center shadow-lg sticky top-0 z-10">
                <button
                    onClick={onBack}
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
                    <form onSubmit={handleSubmit} className="space-y-4">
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
                        workLogs.map(log => (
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
};

export default WorkLogPage;
