import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';

const FlickeringQR = ({ secret, sessionId }) => {
    const [frame, setFrame] = useState(0);

    // Split secret into two halves
    const half1 = secret.slice(0, secret.length / 2);
    const half2 = secret.slice(secret.length / 2);

    // Data for each QR
    const data1 = JSON.stringify({ sid: sessionId, p: 1, v: half1 });
    const data2 = JSON.stringify({ sid: sessionId, p: 2, v: half2 });

    useEffect(() => {
        const timer = setInterval(() => {
            setFrame(f => (f + 1) % 2);
        }, 100); // 10Hz flicker
        return () => clearInterval(timer);
    }, []);

    return (
        <div className="flex flex-col items-center justify-center space-y-4 p-8 glass bg-white/10 backdrop-blur-xl border-white/20">
            <div className="relative w-64 h-64 bg-white p-4 rounded-xl shadow-[0_0_50px_rgba(255,255,255,0.2)]">
                <div className={frame === 0 ? 'block' : 'hidden'}>
                    <QRCodeSVG value={data1} size={224} level="H" />
                </div>
                <div className={frame === 1 ? 'block' : 'hidden'}>
                    <QRCodeSVG value={data2} size={224} level="H" />
                </div>
            </div>
            <p className="text-slate-300 font-medium animate-pulse">
                Flickering QR Active - Scan with App
            </p>
        </div>
    );
};

export default FlickeringQR;
