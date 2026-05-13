import React, { useEffect, useState } from 'react';
import axios from 'axios';
import QRScanner from '../components/QRScanner';
import { useGeoLocation } from '../hooks/useGeoLocation';
import {
    Clock3,
    Loader2,
    MapPin,
    Navigation,
    Radio,
    Scan,
    ShieldAlert
} from 'lucide-react';
import { API_BASE_URL } from '../utils/api';

const StudentScanPage = () => {
    const { location, error: geoError } = useGeoLocation();
    const [scanReadiness, setScanReadiness] = useState({
        sessions: [],
        closestSession: null,
        scanEnabled: false,
        reason: 'Detecting your precise location...'
    });
    const [status, setStatus] = useState({ type: '', msg: '' });
    const [scanning, setScanning] = useState(false);

    useEffect(() => {
        if (!location) {
            setScanReadiness({
                sessions: [],
                closestSession: null,
                scanEnabled: false,
                reason: geoError || 'Detecting your precise location...'
            });
            return undefined;
        }

        fetchScanReadiness(location);
        const id = setInterval(() => fetchScanReadiness(location), 5000);
        return () => clearInterval(id);
    }, [location?.lat, location?.lng, geoError]);

    const fetchScanReadiness = async (currentLocation) => {
        try {
            const res = await axios.post(`${API_BASE_URL}/api/sessions/scan-ready`, {
                location: currentLocation
            }, {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });
            setScanReadiness(res.data);
        } catch (err) {
            const reason =
                err.response?.data?.reason ||
                err.response?.data?.msg ||
                'Unable to determine scan readiness right now';
            setScanReadiness({
                sessions: [],
                closestSession: null,
                scanEnabled: false,
                reason
            });
            console.error('Scan readiness error:', err);
        }
    };

    const handleScanSuccess = async (qrToken) => {
        try {
            setStatus({ type: '', msg: '' });
            const res = await axios.post(`${API_BASE_URL}/api/attendance/mark`, {
                qrToken,
                location
            }, {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });

            setStatus({ type: 'success', msg: res.data.msg });
            setScanning(false);
            if (location) {
                fetchScanReadiness(location);
            }
            return { ok: true, message: res.data.msg };
        } catch (err) {
            const message = err.response?.data?.msg || 'Error marking attendance';
            setStatus({ type: 'error', msg: message });
            return { ok: false, message };
        }
    };

    return (
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
            <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[radial-gradient(circle_at_top_left,_rgba(56,189,248,0.18),_transparent_30%),linear-gradient(135deg,_rgba(15,23,42,0.94),_rgba(2,6,23,0.98))] p-6 shadow-[0_30px_90px_rgba(2,6,23,0.5)] sm:p-8">
                <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-cyan-400/10 blur-3xl" />
                <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                    <div className="max-w-3xl space-y-3">
                        <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-cyan-300">Student • Scan Attendance</p>
                        <h2 className="text-4xl font-black leading-tight text-white">A dedicated live scanner page for active subject sessions.</h2>
                        <p className="text-sm leading-7 text-slate-300 sm:text-base">
                            This page only focuses on what matters during class: your current location, the nearby active sessions, and the scanner flow.
                        </p>
                    </div>
                    <div className="rounded-[1.6rem] border border-white/10 bg-white/5 px-5 py-4">
                        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Active sessions</p>
                        <p className="mt-3 text-4xl font-black text-white">{scanReadiness.sessions.length}</p>
                    </div>
                </div>
            </section>

            {status.msg && !scanning && (
                <div className={`rounded-2xl border px-4 py-3 text-sm font-medium ${status.type === 'success' ? 'border-green-500/20 bg-green-500/10 text-green-300' : 'border-red-500/20 bg-red-500/10 text-red-300'}`}>
                    {status.msg}
                </div>
            )}

            <section className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
                <div className="glass p-5 sm:p-6">
                    <div className="mb-5 flex items-start gap-4">
                        <div className={`rounded-2xl p-3 ${!location ? 'bg-amber-500/10 text-amber-400' : 'bg-primary-500/10 text-primary-300'}`}>
                            <Navigation size={24} className={!location ? 'animate-pulse' : ''} />
                        </div>
                        <div className="space-y-2">
                            <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-primary-300/80">Live location</p>
                            <h3 className="text-2xl font-black text-white">Check your scan readiness</h3>
                            <div className="flex flex-wrap gap-4 text-sm text-slate-400">
                                {location ? (
                                    <>
                                        <span>Lat: <b className="text-slate-200">{location.lat.toFixed(4)}</b></span>
                                        <span>Lng: <b className="text-slate-200">{location.lng.toFixed(4)}</b></span>
                                        <span>Floor: <b className="text-amber-400">Unavailable</b></span>
                                    </>
                                ) : (
                                    <span className="flex items-center gap-2 rounded-full border border-slate-800 bg-slate-950/55 px-3 py-2">
                                        {geoError ? (
                                            <><ShieldAlert size={14} className="text-red-500" /> {geoError}</>
                                        ) : (
                                            <><Loader2 size={14} className="animate-spin" /> Detecting your precise location...</>
                                        )}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={() => {
                            setStatus({ type: '', msg: '' });
                            setScanning(true);
                        }}
                        disabled={!location || !scanReadiness.scanEnabled}
                        className={`flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-4 text-sm font-bold transition-all ${location && scanReadiness.scanEnabled ? 'btn-primary' : 'cursor-not-allowed border border-slate-800 bg-slate-900/70 text-slate-500 shadow-none'}`}
                    >
                        <Scan size={18} />
                        {scanReadiness.scanEnabled ? 'Open Scanner' : 'Move inside the class radius'}
                    </button>

                    <div className="mt-5 rounded-[1.6rem] border border-slate-800 bg-slate-950/45 px-4 py-4 text-sm text-slate-400">
                        {scanReadiness.reason}
                    </div>
                </div>

                <div className="glass p-5 sm:p-6">
                    <div className="mb-5 flex items-center gap-3">
                        <div className="rounded-2xl bg-emerald-500/12 p-3 text-emerald-300">
                            <Radio size={18} />
                        </div>
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-emerald-300">Live sessions</p>
                            <h3 className="mt-1 text-2xl font-black text-white">Active classes right now</h3>
                        </div>
                    </div>

                    <div className="space-y-3">
                        {scanReadiness.sessions.map((session) => (
                            <article key={session._id} className="rounded-[1.6rem] border border-slate-800 bg-slate-950/45 p-4">
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p className="font-bold text-white">{session.subjectName}</p>
                                        <p className="text-xs text-slate-400">
                                            {session.subjectCode || 'No code'} • {session.semester} • {session.section}
                                        </p>
                                    </div>
                                    <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] ${session.inRange ? 'bg-green-500/10 text-green-300' : 'bg-amber-500/10 text-amber-300'}`}>
                                        {session.distanceMeters.toFixed(1)}m
                                    </span>
                                </div>
                                <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-400">
                                    <span className="flex items-center gap-1"><Clock3 size={12} /> {session.startTime}-{session.endTime}</span>
                                    <span className="flex items-center gap-1"><MapPin size={12} /> {session.roomName}</span>
                                    <span>
                                        {session.inRange
                                            ? `Inside ${Number(session.location?.radius || 0)}m radius`
                                            : `Outside ${Number(session.location?.radius || 0)}m radius`}
                                    </span>
                                </div>
                            </article>
                        ))}

                        {!scanReadiness.sessions.length && (
                            <div className="rounded-[1.6rem] border border-slate-800 bg-slate-950/45 px-5 py-10 text-center text-sm text-slate-500">
                                No active subject sessions available yet.
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {scanning && (
                <div className="fixed inset-0 z-[100] flex flex-col overflow-y-auto bg-slate-950/95 p-4 backdrop-blur-xl sm:p-6">
                    <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
                        <button
                            onClick={() => setScanning(false)}
                            className="mb-6 self-end rounded-full border border-slate-800 bg-slate-900/70 px-4 py-2 text-sm font-medium text-slate-300 transition-colors hover:text-white"
                        >
                            Cancel Scanning
                        </button>

                        <div className="flex flex-1 flex-col items-center justify-center space-y-8">
                            <div className="space-y-2 text-center">
                                <h2 className="bg-gradient-to-r from-primary-300 to-primary-500 bg-clip-text text-3xl font-black text-transparent">
                                    Attendance Scanner
                                </h2>
                                <p className="text-sm text-slate-400">Scan the teacher QR for the subject session you are attending.</p>
                            </div>

                            <div className="w-full flex justify-center">
                                <QRScanner onScanSuccess={handleScanSuccess} />
                            </div>

                            {status.type === 'error' && status.msg && (
                                <div className="w-full max-w-sm rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-center text-sm text-red-300">
                                    {status.msg}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StudentScanPage;
