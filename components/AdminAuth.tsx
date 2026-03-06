import React, { useState } from 'react';
import { hashPin, getAdminPinHash, saveAdminPinHash } from '../utils/storage';

interface AdminAuthProps {
    onAuthenticated: () => void;
    onBack: () => void;
}

export const AdminAuth: React.FC<AdminAuthProps> = ({ onAuthenticated, onBack }) => {
    const [pin, setPin] = useState('');
    const [confirmPin, setConfirmPin] = useState('');
    const [error, setError] = useState('');
    const [isSettingUp, setIsSettingUp] = useState(!getAdminPinHash());

    const handleVerify = async () => {
        if (pin.length < 4) {
            setError('PIN must be at least 4 digits');
            return;
        }

        const storedHash = getAdminPinHash();
        if (!storedHash) return;

        const inputHash = await hashPin(pin);
        if (inputHash === storedHash) {
            onAuthenticated();
        } else {
            setError('Incorrect PIN');
            setPin('');
        }
    };

    const handleSetup = async () => {
        if (pin.length < 4) {
            setError('PIN must be at least 4 digits');
            return;
        }
        if (pin !== confirmPin) {
            setError('PINs do not match');
            return;
        }

        const hash = await hashPin(pin);
        saveAdminPinHash(hash);
        onAuthenticated();
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            isSettingUp ? handleSetup() : handleVerify();
        }
    };

    return (
        <div className="flex flex-col h-full bg-gradient-dark">
            <header className="p-4 glass-panel border-b border-slate-700/50 flex items-center shadow-lg">
                <button
                    onClick={onBack}
                    className="mr-4 text-slate-400 hover:text-white transition-colors"
                >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                    </svg>
                </button>
                <h1 className="text-xl font-bold text-white">
                    {isSettingUp ? 'Set Admin PIN' : 'Admin Login'}
                </h1>
            </header>

            <main className="flex-1 flex flex-col items-center justify-center p-6 animate-fade-in">
                <div className="glass-card p-8 rounded-2xl border border-slate-700/50 w-full max-w-sm">
                    <div className="text-center mb-8">
                        <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-amber-600/20 border-2 border-amber-500/40 flex items-center justify-center">
                            <svg className="w-10 h-10 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                            </svg>
                        </div>
                        <h2 className="text-lg font-bold text-white">
                            {isSettingUp ? 'Create Your PIN' : 'Enter Admin PIN'}
                        </h2>
                        <p className="text-slate-400 text-sm mt-1">
                            {isSettingUp ? 'Set a PIN to protect contractor access' : 'Verify identity to access the dashboard'}
                        </p>
                    </div>

                    <div className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-xs text-slate-400 font-bold uppercase tracking-wider">
                                {isSettingUp ? 'New PIN' : 'PIN'}
                            </label>
                            <input
                                type="password"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                maxLength={8}
                                className="w-full bg-slate-800/50 border border-slate-600 rounded-xl p-4 text-white text-center text-2xl tracking-[0.5em] font-mono focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none transition-all"
                                placeholder="••••"
                                value={pin}
                                onChange={e => {
                                    setPin(e.target.value.replace(/\D/g, ''));
                                    setError('');
                                }}
                                onKeyDown={handleKeyDown}
                                autoFocus
                            />
                        </div>

                        {isSettingUp && (
                            <div className="space-y-2">
                                <label className="text-xs text-slate-400 font-bold uppercase tracking-wider">Confirm PIN</label>
                                <input
                                    type="password"
                                    inputMode="numeric"
                                    pattern="[0-9]*"
                                    maxLength={8}
                                    className="w-full bg-slate-800/50 border border-slate-600 rounded-xl p-4 text-white text-center text-2xl tracking-[0.5em] font-mono focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none transition-all"
                                    placeholder="••••"
                                    value={confirmPin}
                                    onChange={e => {
                                        setConfirmPin(e.target.value.replace(/\D/g, ''));
                                        setError('');
                                    }}
                                    onKeyDown={handleKeyDown}
                                />
                            </div>
                        )}

                        {error && (
                            <div className="text-red-400 text-sm text-center bg-red-900/20 border border-red-500/20 p-2 rounded-lg animate-slide-up">
                                {error}
                            </div>
                        )}

                        <button
                            onClick={isSettingUp ? handleSetup : handleVerify}
                            className="w-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-amber-900/30 mt-4 transform transition-all active:scale-95"
                        >
                            {isSettingUp ? 'Set PIN & Enter' : 'Unlock'}
                        </button>
                    </div>
                </div>
            </main>
        </div>
    );
};
