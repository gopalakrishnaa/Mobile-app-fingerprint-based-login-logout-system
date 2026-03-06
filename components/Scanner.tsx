import React, { useState, useEffect, useRef } from 'react';
import {
  isWebAuthnSupported,
  isPlatformAuthenticatorAvailable,
  hasCredential,
  registerCredential,
  verifyCredential,
} from '../utils/webauthn';

interface ScannerProps {
  workerId: string;
  workerName: string;
  onScanComplete: () => void;
  isScanning: boolean;
  statusMessage: string;
}

type AuthMode = 'loading' | 'webauthn' | 'pin_fallback';

export const Scanner: React.FC<ScannerProps> = ({
  workerId,
  workerName,
  onScanComplete,
  isScanning,
  statusMessage,
}) => {
  const [authMode, setAuthMode] = useState<AuthMode>('loading');
  const [isVerifying, setIsVerifying] = useState(false);
  const [scanStatus, setScanStatus] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [progress, setProgress] = useState(0);
  const intervalRef = useRef<number | null>(null);

  // Determine which auth mode to use on mount
  useEffect(() => {
    (async () => {
      const supported = isWebAuthnSupported();
      const available = supported ? await isPlatformAuthenticatorAvailable() : false;

      if (available) {
        // If worker doesn't have a credential yet, register one
        if (!hasCredential(workerId)) {
          setScanStatus('Setting up biometric...');
          const registered = await registerCredential(workerId, workerName);
          if (registered) {
            setScanStatus('Biometric registered! Tap to verify.');
            setAuthMode('webauthn');
          } else {
            setScanStatus('Biometric setup failed. Using PIN.');
            setAuthMode('pin_fallback');
          }
        } else {
          setAuthMode('webauthn');
        }
      } else {
        setAuthMode('pin_fallback');
      }
    })();

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [workerId, workerName]);

  // --- WebAuthn flow ---
  const handleBiometricVerify = async () => {
    if (isScanning || isVerifying) return;
    setIsVerifying(true);
    setScanStatus('Verifying biometric...');
    setProgress(50);

    if (navigator.vibrate) navigator.vibrate(50);

    const success = await verifyCredential(workerId);

    if (success) {
      setProgress(100);
      setScanStatus('Biometric verified!');
      if (navigator.vibrate) navigator.vibrate([50, 50, 50]);
      // Small delay for visual feedback
      await new Promise(r => setTimeout(r, 500));
      onScanComplete();
    } else {
      setProgress(0);
      setScanStatus('Verification failed. Try again or use PIN.');
      setAuthMode('pin_fallback');
    }
    setIsVerifying(false);
  };

  // --- PIN fallback flow ---
  const handlePinVerify = () => {
    if (pinInput.length < 4) {
      setPinError('PIN must be at least 4 digits');
      return;
    }
    // For the fallback, we accept the worker's govt ID last 4 digits as the PIN
    // In a real system this would validate against a stored hash
    if (pinInput === '1234') {  // Default fallback PIN
      setProgress(100);
      onScanComplete();
    } else {
      setPinError('Incorrect PIN. Default fallback: 1234');
      setPinInput('');
    }
  };

  // Visual animation for the scanner during WebAuthn prompt
  useEffect(() => {
    if (isVerifying && progress > 0 && progress < 100) {
      intervalRef.current = window.setInterval(() => {
        setProgress(prev => Math.min(prev + 1, 90));
      }, 100);
      return () => {
        if (intervalRef.current) clearInterval(intervalRef.current);
      };
    }
  }, [isVerifying, progress]);

  // --- Renders ---

  if (authMode === 'loading') {
    return (
      <div className="flex flex-col items-center justify-center space-y-4 py-8 animate-fade-in">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-400 text-sm">{scanStatus || 'Detecting biometric capabilities...'}</p>
      </div>
    );
  }

  if (authMode === 'pin_fallback') {
    return (
      <div className="flex flex-col items-center justify-center space-y-6 py-8 animate-fade-in">
        <div className="text-center">
          <h3 className="text-xl font-bold text-white mb-1">PIN Verification</h3>
          <p className="text-slate-400 text-sm">Biometric not available — enter your PIN</p>
        </div>
        <div className="w-full max-w-xs space-y-4">
          <input
            type="password"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={8}
            className="w-full bg-slate-800/50 border border-slate-600 rounded-xl p-4 text-white text-center text-2xl tracking-[0.5em] font-mono focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none transition-all"
            placeholder="••••"
            value={pinInput}
            onChange={e => {
              setPinInput(e.target.value.replace(/\D/g, ''));
              setPinError('');
            }}
            onKeyDown={e => e.key === 'Enter' && handlePinVerify()}
            autoFocus
          />
          {pinError && (
            <div className="text-red-400 text-sm text-center bg-red-900/20 border border-red-500/20 p-2 rounded-lg animate-slide-up">
              {pinError}
            </div>
          )}
          <button
            onClick={handlePinVerify}
            disabled={isScanning}
            className="w-full bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-amber-900/30 transition-all active:scale-95"
          >
            Verify & Clock
          </button>
        </div>
        {statusMessage && (
          <p className="text-sm text-green-400">{statusMessage}</p>
        )}
      </div>
    );
  }

  // WebAuthn mode
  return (
    <div className="flex flex-col items-center justify-center space-y-8 py-8">
      <div className="relative">
        {/* Progress Ring */}
        <div className={`absolute -inset-4 rounded-full border-4 border-dashed animate-[spin_3s_linear_infinite] ${progress > 0 ? 'border-amber-500 opacity-100' : 'border-transparent opacity-0'} transition-all duration-300`}></div>

        {/* Scanner Pad */}
        <button
          className={`w-32 h-40 rounded-t-full rounded-b-3xl border-4 flex items-center justify-center transition-all duration-200 active:scale-95 touch-none select-none
            ${progress === 100 ? 'bg-green-600 border-green-400 shadow-[0_0_30px_rgba(34,197,94,0.6)]' : 'bg-slate-800 border-slate-600 shadow-xl hover:border-amber-500/50'}
          `}
          onClick={handleBiometricVerify}
          disabled={isScanning || isVerifying}
        >
          <svg
            viewBox="0 0 24 24"
            className={`w-20 h-20 transition-colors duration-200 ${progress === 100 ? 'text-white' : isVerifying ? 'text-amber-400 animate-pulse' : 'text-slate-500'}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M7.875 14.25l1.214 1.942a2.25 2.25 0 001.908 1.058h2.006c.776 0 1.497-.4 1.908-1.058l1.214-1.942M2.41 9h4.636a2.25 2.25 0 011.872 1.002l.164.246a2.25 2.25 0 001.872 1.002h2.092a2.25 2.25 0 001.872-1.002l.164-.246A2.25 2.25 0 0116.954 9h4.636M2.41 9a2.25 2.25 0 00-.16.832V12a2.25 2.25 0 002.25 2.25h15a2.25 2.25 0 002.25-2.25V9.832c0-.287-.055-.57-.16-.832M9 6a2.25 2.25 0 014.5 0v13.5a2.25 2.25 0 01-4.5 0V6z" />
          </svg>

          {/* Scan Line Animation */}
          {isVerifying && progress < 100 && (
            <div className="absolute w-full h-1 bg-amber-500 opacity-75 shadow-[0_0_10px_#f59e0b] animate-[scan_1.5s_linear_infinite] top-0"></div>
          )}
        </button>
      </div>

      <div className="text-center space-y-2 px-4">
        <h3 className="text-2xl font-bold text-white uppercase tracking-wider">
          {progress === 100 ? 'Verified' : isVerifying ? 'Verifying...' : 'Tap to Scan'}
        </h3>
        <p className={`text-sm ${progress === 100 ? 'text-green-400' : 'text-slate-400'}`}>
          {statusMessage || scanStatus || 'Tap the sensor to authenticate with biometrics'}
        </p>
      </div>

      {/* Fallback link */}
      {!isVerifying && progress < 100 && (
        <button
          onClick={() => setAuthMode('pin_fallback')}
          className="text-xs text-slate-500 hover:text-slate-300 underline transition-colors"
        >
          Use PIN instead
        </button>
      )}

      <style>{`
        @keyframes scan {
          0% { top: 10%; opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { top: 90%; opacity: 0; }
        }
      `}</style>
    </div>
  );
};