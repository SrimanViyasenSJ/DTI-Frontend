import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, Loader2, RefreshCcw, ShieldAlert, ShieldCheck } from 'lucide-react';

const SCAN_INTERVAL_MS = 125;

const QRScanner = ({ onScanSuccess }) => {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const streamRef = useRef(null);
    const timeoutRef = useRef(null);
    const onScanSuccessRef = useRef(onScanSuccess);
    const scanningRef = useRef(false);
    const restartScannerRef = useRef(() => {});
    const [scanState, setScanState] = useState('starting');
    const [error, setError] = useState('');
    const [debugStatus, setDebugStatus] = useState('Starting camera...');

    useEffect(() => {
        onScanSuccessRef.current = onScanSuccess;
    }, [onScanSuccess]);

    useEffect(() => {
        let cancelled = false;
        let barcodeDetector = null;
        let detectionInFlight = false;

        const clearScheduledScan = () => {
            if (timeoutRef.current) {
                window.clearTimeout(timeoutRef.current);
                timeoutRef.current = null;
            }
        };

        const stopCamera = () => {
            clearScheduledScan();
            if (streamRef.current) {
                streamRef.current.getTracks().forEach((track) => track.stop());
                streamRef.current = null;
            }
            if (videoRef.current) {
                videoRef.current.srcObject = null;
            }
        };

        const scheduleNextScan = (delay = SCAN_INTERVAL_MS) => {
            if (cancelled || !scanningRef.current) return;

            clearScheduledScan();
            timeoutRef.current = window.setTimeout(scanTick, delay);
        };

        const parseAttendanceQr = (text) => {
            if (!text) return null;

            try {
                const compactMatch = text.match(/^SA\.(.+)$/);
                const parsed = compactMatch
                    ? { t: 'sa', q: compactMatch[1] }
                    : JSON.parse(text);
                const token = parsed.q || parsed.token;
                const isAttendance =
                    parsed.t === 'sa' || parsed.type === 'smart-attendance';

                if (!isAttendance || !token) return null;

                return { token, label: parsed.f || '' };
            } catch {
                return null;
            }
        };

        const decodeWithJsQr = (canvas, video, sourceRect) => {
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (!ctx) {
                return null;
            }

            const { sx, sy, sw, sh, dw, dh } = sourceRect;
            if (canvas.width !== dw) canvas.width = dw;
            if (canvas.height !== dh) canvas.height = dh;

            ctx.drawImage(video, sx, sy, sw, sh, 0, 0, dw, dh);

            const imageData = ctx.getImageData(0, 0, dw, dh);
            const code = jsQR(imageData.data, dw, dh, {
                inversionAttempts: 'attemptBoth',
            });

            return code?.data || null;
        };

        const handleDecodedToken = async (decoded) => {
            scanningRef.current = false;
            stopCamera();
            setScanState('submitting');
            setError('');
            setDebugStatus(`Attendance QR ${decoded.label} found. Recording attendance...`);

            try {
                const result = await onScanSuccessRef.current(decoded.token);
                if (result?.ok === false) {
                    setScanState('failed');
                    setError(result.message || 'Attendance could not be recorded.');
                    setDebugStatus('QR detected, but attendance was not recorded.');
                    return;
                }

                setScanState('verified');
                setDebugStatus('QR verified. Attendance recorded.');
            } catch (err) {
                setScanState('failed');
                setError(err?.message || 'Attendance could not be recorded.');
                setDebugStatus('QR detected, but attendance was not recorded.');
            }
        };

        const scanTick = async () => {
            if (
                cancelled ||
                !scanningRef.current ||
                detectionInFlight
            ) {
                scheduleNextScan();
                return;
            }

            const video = videoRef.current;
            const canvas = canvasRef.current;
            if (
                !video ||
                !canvas ||
                video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA
            ) {
                scheduleNextScan();
                return;
            }

            detectionInFlight = true;

            try {
                const vw = video.videoWidth || 640;
                const vh = video.videoHeight || 480;
                const maxDim = 960;
                const scale = Math.min(1, maxDim / vw, maxDim / vh);
                const fullWidth = Math.max(320, Math.round(vw * scale));
                const fullHeight = Math.max(320, Math.round(vh * scale));
                const cropWidth = Math.round(fullWidth * 0.72);
                const cropHeight = Math.round(fullHeight * 0.72);
                const cropX = Math.round((vw - vw * 0.72) / 2);
                const cropY = Math.round((vh - vh * 0.72) / 2);

                let decodedText = null;

                if (barcodeDetector) {
                    const detections = await barcodeDetector.detect(video);
                    decodedText = detections.find((item) => item.rawValue)?.rawValue || null;
                }

                if (!decodedText) {
                    decodedText = decodeWithJsQr(canvas, video, {
                        sx: 0,
                        sy: 0,
                        sw: vw,
                        sh: vh,
                        dw: fullWidth,
                        dh: fullHeight
                    });
                }

                if (!decodedText) {
                    decodedText = decodeWithJsQr(canvas, video, {
                        sx: cropX,
                        sy: cropY,
                        sw: Math.round(vw * 0.72),
                        sh: Math.round(vh * 0.72),
                        dw: cropWidth,
                        dh: cropHeight
                    });
                }

                const parsed = parseAttendanceQr(decodedText);
                if (parsed) {
                    await handleDecodedToken(parsed);
                    return;
                }
            } catch {
                // Ignore decode failures and continue the controlled scan loop.
            } finally {
                detectionInFlight = false;
            }

            scheduleNextScan();
        };

        const startCamera = async () => {
            try {
                if ('BarcodeDetector' in window) {
                    const supportedFormats = await window.BarcodeDetector.getSupportedFormats();
                    if (supportedFormats.includes('qr_code')) {
                        barcodeDetector = new window.BarcodeDetector({ formats: ['qr_code'] });
                    }
                }

                setScanState('starting');
                setError('');
                setDebugStatus('Requesting camera access...');

                const stream = await navigator.mediaDevices.getUserMedia({
                    video: {
                        facingMode: { ideal: 'environment' },
                        width: { ideal: 1280 },
                        height: { ideal: 720 },
                    },
                    audio: false,
                });

                if (cancelled) {
                    stream.getTracks().forEach((track) => track.stop());
                    return;
                }

                const [track] = stream.getVideoTracks();
                const capabilities = track?.getCapabilities?.();
                if (capabilities?.focusMode?.includes('continuous')) {
                    try {
                        await track.applyConstraints({
                            advanced: [{ focusMode: 'continuous' }]
                        });
                    } catch {
                        // Best effort only.
                    }
                }

                streamRef.current = stream;
                const video = videoRef.current;
                if (!video) {
                    stream.getTracks().forEach((trackItem) => trackItem.stop());
                    return;
                }

                video.srcObject = stream;
                video.muted = true;
                video.setAttribute('playsinline', 'true');
                await video.play();

                scanningRef.current = true;
                setScanState('scanning');
                setDebugStatus('Scanner active. Hold the teacher phone steady inside the frame.');
                scheduleNextScan(0);
            } catch (err) {
                scanningRef.current = false;
                setScanState('failed');
                setError(err?.message || 'Camera access denied or unavailable');
                setDebugStatus('Camera failed.');
            }
        };

        restartScannerRef.current = () => {
            if (cancelled) return;
            scanningRef.current = false;
            stopCamera();
            void startCamera();
        };

        void startCamera();

        return () => {
            cancelled = true;
            scanningRef.current = false;
            clearScheduledScan();
            stopCamera();
        };
    }, []);

    const showVideo = scanState === 'starting' || scanState === 'scanning';
    const showRetry = scanState === 'failed';

    return (
        <div className="flex flex-col items-center space-y-6">
            <div className="relative h-80 w-80 max-h-[84vw] max-w-[84vw] overflow-hidden rounded-lg border-2 border-primary-500/30 bg-black shadow-2xl shadow-black/40">
                {showVideo ? (
                    <>
                        <video
                            ref={videoRef}
                            className="absolute inset-0 h-full w-full object-cover"
                            muted
                            playsInline
                            autoPlay
                        />
                        <canvas ref={canvasRef} className="hidden" />
                        <div className="pointer-events-none absolute inset-8 rounded-lg border border-white/70" />
                        <div className="pointer-events-none absolute inset-x-8 top-1/2 h-0.5 -translate-y-1/2 bg-primary-400 shadow-[0_0_18px_rgba(34,197,94,0.9)]" />
                    </>
                ) : (
                    <div className={`absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center ${scanState === 'verified' ? 'bg-green-500/20' : 'bg-slate-950/90'}`}>
                        {scanState === 'verified' ? (
                            <>
                                <ShieldCheck size={64} className="text-green-500" />
                                <span className="font-bold text-green-400">Attendance recorded</span>
                            </>
                        ) : (
                            <>
                                <ShieldAlert size={60} className="text-amber-400" />
                                <span className="font-bold text-white">Scan detected</span>
                                <p className="text-sm text-slate-300">
                                    {error || 'Attendance was not recorded. Fix the issue and scan again.'}
                                </p>
                                {showRetry && (
                                    <button
                                        onClick={() => restartScannerRef.current()}
                                        className="mt-2 flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:border-primary-500/50"
                                    >
                                        <RefreshCcw size={16} />
                                        Scan Again
                                    </button>
                                )}
                            </>
                        )}
                    </div>
                )}

                {showVideo && (
                    <div className="absolute bottom-3 left-3 right-3 rounded bg-black/60 px-3 py-2 text-center text-xs text-white">
                        Point the camera at the teacher QR
                    </div>
                )}
            </div>

            <div className="space-y-3 px-4 text-center">
                <div className="flex items-center justify-center gap-2 text-slate-300">
                    {scanState === 'starting' || scanState === 'scanning' || scanState === 'submitting' ? (
                        <Loader2 size={16} className="animate-spin text-primary-500" />
                    ) : scanState === 'verified' ? (
                        <ShieldCheck size={16} className="text-green-500" />
                    ) : (
                        <ShieldAlert size={16} className="text-amber-400" />
                    )}
                    <p className="font-medium">
                        {scanState === 'starting' && 'Starting scanner...'}
                        {scanState === 'scanning' && 'Scanner active...'}
                        {scanState === 'submitting' && 'QR found, recording attendance...'}
                        {scanState === 'verified' && 'Attendance recorded'}
                        {scanState === 'failed' && 'QR recognized, retry attendance if needed'}
                    </p>
                </div>
                <p className="text-xs text-slate-500">{debugStatus}</p>
            </div>

            {scanState === 'failed' && error && (
                <div className="flex max-w-xs items-start gap-2 border border-amber-500/20 bg-amber-500/10 p-4 text-amber-300">
                    <ShieldAlert size={20} className="shrink-0" />
                    <p className="text-sm">{error}</p>
                </div>
            )}

            {(scanState === 'starting' || scanState === 'scanning') && (
                <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Camera size={14} />
                    <span>Camera is active</span>
                </div>
            )}
        </div>
    );
};

export default QRScanner;
