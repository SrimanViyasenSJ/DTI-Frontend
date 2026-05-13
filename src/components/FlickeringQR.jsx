import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { QRCodeSVG } from 'qrcode.react';
import { API_BASE_URL } from '../utils/api';

const QR_RENDER_SIZE = 420;

const FlickeringQR = ({ sessionId, refreshIntervalSeconds = 5 }) => {
    const [frames, setFrames] = useState([]);
    const [activeFrameIndex, setActiveFrameIndex] = useState(0);
    const [expiresInMs, setExpiresInMs] = useState(15000);
    const [flickerIntervalMs, setFlickerIntervalMs] = useState(200);
    const [error, setError] = useState('');
    const [cycle, setCycle] = useState(0);

    useEffect(() => {
        let timeoutId;
        let mounted = true;

        const fetchToken = async () => {
            try {
                const res = await axios.get(`${API_BASE_URL}/api/sessions/${sessionId}/qr-token`, {
                    headers: { 'x-auth-token': localStorage.getItem('token') }
                });

                if (!mounted) return;

                const nextFrames = res.data.frames?.length
                    ? res.data.frames
                    : [{ label: 'A', token: res.data.token }];

                setFrames(nextFrames);
                setActiveFrameIndex((current) => current % nextFrames.length);
                setExpiresInMs(res.data.expiresInMs || 15000);
                setFlickerIntervalMs(Math.max(res.data.flickerIntervalMs || 200, 200));
                setCycle((value) => value + 1);
                setError('');
            } catch (err) {
                if (!mounted) return;
                setError(err.response?.data?.msg || 'Unable to refresh QR token');
            }
        };

        const scheduleNextFetch = async () => {
            await fetchToken();

            if (!mounted) return;

            timeoutId = window.setTimeout(
                scheduleNextFetch,
                Math.max(refreshIntervalSeconds * 1000, 5000)
            );
        };

        scheduleNextFetch();

        return () => {
            mounted = false;
            window.clearTimeout(timeoutId);
        };
    }, [sessionId, refreshIntervalSeconds]);

    useEffect(() => {
        if (frames.length <= 1) {
            setActiveFrameIndex(0);
            return undefined;
        }

        const intervalId = window.setInterval(() => {
            setActiveFrameIndex((current) => (current + 1) % frames.length);
        }, flickerIntervalMs);

        return () => window.clearInterval(intervalId);
    }, [frames, flickerIntervalMs]);

    const activeFrame = frames[activeFrameIndex] || null;
    const qrPayload = activeFrame?.token ? `SA.${activeFrame.token}` : '';

    return (
        <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-5 text-center">
            <div className="flex w-full max-w-[460px] flex-wrap items-center justify-center gap-3 text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
                <span className="rounded-full border border-slate-700 bg-slate-950/70 px-4 py-2">
                    Frame {activeFrame?.label || '-'}
                </span>
                <span className="rounded-full border border-slate-700 bg-slate-950/70 px-4 py-2">
                    Flicker {Math.round(flickerIntervalMs)}ms
                </span>
                <span className="rounded-full border border-slate-700 bg-slate-950/70 px-4 py-2">
                    Cycle {cycle}
                </span>
            </div>

            <div className="w-[84vw] max-w-[460px] rounded-[2rem] bg-white p-6 shadow-[0_30px_80px_rgba(15,23,42,0.55)] sm:p-7">
                <div className="aspect-square w-full">
                    {activeFrame?.token ? (
                        <QRCodeSVG
                            value={qrPayload}
                            size={QR_RENDER_SIZE}
                            level="L"
                            includeMargin
                            boostLevel={false}
                            bgColor="#FFFFFF"
                            fgColor="#111827"
                            style={{
                                display: 'block',
                                width: '100%',
                                height: '100%',
                                shapeRendering: 'crispEdges'
                            }}
                        />
                    ) : (
                        <div className="flex h-full items-center justify-center text-slate-800">
                            Preparing secure QR
                        </div>
                    )}
                </div>
            </div>

            <div className="space-y-2">
                <p className="text-sm font-semibold text-slate-200">
                    Hold this screen steady for student scanning
                </p>
                <p className="text-xs text-slate-500">
                    New token every {Math.round(refreshIntervalSeconds)}s, current cycle expires in {Math.round(expiresInMs / 1000)}s
                </p>
                {error && <p className="text-xs text-red-400">{error}</p>}
            </div>
        </div>
    );
};

export default FlickeringQR;
