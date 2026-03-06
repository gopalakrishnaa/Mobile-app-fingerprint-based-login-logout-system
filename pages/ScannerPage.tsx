import React from 'react';
import { Worker } from '../types';
import { Scanner } from '../components/Scanner';

interface ScannerPageProps {
    selectedWorker: Worker | null;
    isWorkerCheckedIn: (workerId: string) => boolean;
    onScanComplete: () => void;
    isProcessing: boolean;
    statusMessage: string;
    geoError: string | null;
    onClearGeoError: () => void;
    onBack: () => void;
}

const ScannerPage: React.FC<ScannerPageProps> = ({
    selectedWorker,
    isWorkerCheckedIn,
    onScanComplete,
    isProcessing,
    statusMessage,
    geoError,
    onClearGeoError,
    onBack,
}) => {
    const isCheckedIn = selectedWorker ? isWorkerCheckedIn(selectedWorker.id) : false;

    return (
        <div className="flex flex-col h-full bg-gradient-dark relative">
            <button
                onClick={onBack}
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
                        {isCheckedIn ? "Verify to Logout" : "Verify to Login"}
                    </div>
                </div>

                <div className="relative z-10">
                    <Scanner
                        workerId={selectedWorker?.id || ''}
                        workerName={selectedWorker?.name || ''}
                        onScanComplete={onScanComplete}
                        isScanning={isProcessing}
                        statusMessage={statusMessage}
                    />
                </div>

                {geoError && (
                    <div className="mt-6 p-4 bg-red-900/80 border border-red-500/50 backdrop-blur-md rounded-xl text-red-100 text-sm max-w-xs text-center shadow-xl animate-slide-up">
                        <p className="font-bold mb-2">Location Error</p>
                        {geoError}
                        <button
                            onClick={onClearGeoError}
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

export default ScannerPage;
