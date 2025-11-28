import React, { useState, useEffect, useRef } from 'react';

interface ScannerProps {
  onScanComplete: () => void;
  isScanning: boolean;
  statusMessage: string;
}

export const Scanner: React.FC<ScannerProps> = ({ onScanComplete, isScanning, statusMessage }) => {
  const [progress, setProgress] = useState(0);
  const intervalRef = useRef<number | null>(null);

  const startScan = () => {
    if (isScanning) return;
    
    // Haptic feedback if available
    if (navigator.vibrate) navigator.vibrate(50);

    setProgress(0);
    intervalRef.current = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          if (intervalRef.current) clearInterval(intervalRef.current);
          onScanComplete();
          if (navigator.vibrate) navigator.vibrate([50, 50, 50]);
          return 100;
        }
        return prev + 2; // Speed of scan
      });
    }, 20);
  };

  const stopScan = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (progress < 100) {
      setProgress(0);
    }
  };

  useEffect(() => {
    return () => stopScan();
  }, []);

  return (
    <div className="flex flex-col items-center justify-center space-y-8 py-8">
      <div className="relative">
        {/* Progress Ring */}
        <div className={`absolute -inset-4 rounded-full border-4 border-dashed animate-[spin_3s_linear_infinite] ${progress > 0 ? 'border-amber-500 opacity-100' : 'border-transparent opacity-0'} transition-all duration-300`}></div>
        
        {/* Scanner Pad */}
        <button
          className={`w-32 h-40 rounded-t-full rounded-b-3xl border-4 flex items-center justify-center transition-all duration-200 active:scale-95 touch-none select-none
            ${progress === 100 ? 'bg-green-600 border-green-400 shadow-[0_0_30px_rgba(34,197,94,0.6)]' : 'bg-slate-800 border-slate-600 shadow-xl'}
          `}
          onTouchStart={startScan}
          onTouchEnd={stopScan}
          onMouseDown={startScan}
          onMouseUp={stopScan}
          onMouseLeave={stopScan}
          disabled={isScanning}
        >
          <svg 
            viewBox="0 0 24 24" 
            className={`w-20 h-20 transition-colors duration-200 ${progress === 100 ? 'text-white' : 'text-slate-500'}`}
            fill="none" 
            stroke="currentColor" 
            strokeWidth="1.5"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M7.875 14.25l1.214 1.942a2.25 2.25 0 001.908 1.058h2.006c.776 0 1.497-.4 1.908-1.058l1.214-1.942M2.41 9h4.636a2.25 2.25 0 011.872 1.002l.164.246a2.25 2.25 0 001.872 1.002h2.092a2.25 2.25 0 001.872-1.002l.164-.246A2.25 2.25 0 0116.954 9h4.636M2.41 9a2.25 2.25 0 00-.16.832V12a2.25 2.25 0 002.25 2.25h15a2.25 2.25 0 002.25-2.25V9.832c0-.287-.055-.57-.16-.832M9 6a2.25 2.25 0 014.5 0v13.5a2.25 2.25 0 01-4.5 0V6z" />
          </svg>
          
          {/* Scan Line Animation */}
          {progress > 0 && progress < 100 && (
             <div className="absolute w-full h-1 bg-amber-500 opacity-75 shadow-[0_0_10px_#f59e0b] animate-[scan_1.5s_linear_infinite] top-0"></div>
          )}
        </button>
      </div>

      <div className="text-center space-y-2 px-4">
        <h3 className="text-2xl font-bold text-white uppercase tracking-wider">
          {progress === 100 ? "Scan Complete" : "Press & Hold"}
        </h3>
        <p className={`text-sm ${progress === 100 ? 'text-green-400' : 'text-slate-400'}`}>
          {statusMessage || "Keep finger on sensor until full"}
        </p>
      </div>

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