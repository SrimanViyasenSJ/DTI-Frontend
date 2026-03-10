import React, { useState, useEffect, useRef } from 'react';
import QrScanner from 'react-qr-scanner';
import { Camera, ShieldCheck, ShieldAlert, Loader2 } from 'lucide-react';

const QRScanner = ({ onScanSuccess, expectedSessionId }) => {
    const [frames, setFrames] = useState({ 1: null, 2: null });
    const [isScanning, setIsScanning] = useState(true);
    const [error, setError] = useState(null);

    const handleScan = (data) => {
        if (data && isScanning) {
            try {
                const parsed = JSON.parse(data.text);
                if (parsed.sid !== expectedSessionId) return;

                setFrames(prev => {
                    const newFrames = { ...prev, [parsed.p]: parsed.v };

                    // Check if both parts are collected
                    if (newFrames[1] && newFrames[2]) {
                        setIsScanning(false);
                        onScanSuccess(newFrames[1] + newFrames[2]);
                    }
                    return newFrames;
                });
            } catch (e) {
                console.error("Invalid QR data");
            }
        }
    };

    const handleError = (err) => {
        setError("Camera access denied or error occurred");
        console.error(err);
    };

    return (
        <div className="flex flex-col items-center space-y-6">
            <div className="relative w-80 h-80 rounded-2xl overflow-hidden glass border-2 border-primary-500/30">
                {isScanning ? (
                    <QrScanner
                        delay={100}
                        onError={handleError}
                        onScan={handleScan}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-green-500/20 backdrop-blur-md">
                        <ShieldCheck size={64} className="text-green-500 mb-2" />
                        <span className="font-bold text-green-500">QR Verified</span>
                    </div>
                )}

                {/* Progress Overlay */}
                <div className="absolute bottom-4 left-4 right-4 flex gap-2">
                    <div className={`h-1.5 flex-1 rounded-full transition-all ${frames[1] ? 'bg-primary-500' : 'bg-slate-700'}`} />
                    <div className={`h-1.5 flex-1 rounded-full transition-all ${frames[2] ? 'bg-primary-500' : 'bg-slate-700'}`} />
                </div>
            </div>

            <div className="text-center space-y-2">
                <p className="text-slate-300">
                    {isScanning ? "Keep camera focused on the flickering QR" : "Processing attendance..."}
                </p>
                <div className="flex items-center justify-center gap-4 text-xs font-mono uppercase tracking-widest">
                    <span className={frames[1] ? 'text-primary-400' : 'text-slate-600'}>Part A</span>
                    <span className={frames[2] ? 'text-primary-400' : 'text-slate-600'}>Part B</span>
                </div>
            </div>

            {error && (
                <div className="flex items-center gap-2 text-red-400 glass p-4 border-red-500/20">
                    <ShieldAlert size={20} />
                    <span>{error}</span>
                </div>
            )}
        </div>
    );
};

export default QRScanner;
