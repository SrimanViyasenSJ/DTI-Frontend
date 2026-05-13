import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useGeoLocation } from '../hooks/useGeoLocation';
import QRScanner from '../components/QRScanner';
import {
    BookOpen,
    Clock3,
    Loader2,
    MapPin,
    Navigation,
    Scan,
    ShieldAlert
} from 'lucide-react';
import { API_BASE_URL } from '../utils/api';

const tabs = [
    { id: 'scan', label: 'Scan Attendance', icon: Scan },
    { id: 'records', label: 'Attendance Records', icon: BookOpen }
];
const formatSessionDate = (timestamp) => new Date(timestamp).toLocaleString([], {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
});

const StudentDashboard = () => {
    const { location, error: geoError } = useGeoLocation();
    const [tab, setTab] = useState('scan');
    const [scanReadiness, setScanReadiness] = useState({
        sessions: [],
        closestSession: null,
        scanEnabled: false,
        reason: 'Detecting your precise location...'
    });
    const [filters, setFilters] = useState([]);
    const [selectedFilter, setSelectedFilter] = useState({ semester: '', section: '' });
    const [subjects, setSubjects] = useState([]);
    const [selectedSubjectId, setSelectedSubjectId] = useState('');
    const [subjectDetail, setSubjectDetail] = useState(null);
    const [scanning, setScanning] = useState(false);
    const [status, setStatus] = useState({ type: '', msg: '' });

    useEffect(() => {
        fetchFilters();
    }, []);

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
    }, [location?.lat, location?.lng, location?.accuracy, geoError]);

    useEffect(() => {
        if (!filters.length) {
            setSelectedFilter({ semester: '', section: '' });
            return;
        }

        if (!selectedFilter.semester || !selectedFilter.section) {
            setSelectedFilter(filters[0]);
            return;
        }

        const matchingSection = filters.find(
            (item) =>
                item.semester === selectedFilter.semester &&
                item.section === selectedFilter.section
        );

        if (!matchingSection) {
            const fallback = filters.find(
                (item) => item.semester === selectedFilter.semester
            ) || filters[0];
            setSelectedFilter(fallback);
        }
    }, [filters, selectedFilter.semester, selectedFilter.section]);

    useEffect(() => {
        if (!selectedFilter.semester || !selectedFilter.section) return;
        fetchSubjects(selectedFilter);
    }, [selectedFilter]);

    useEffect(() => {
        if (!subjects.length) {
            setSelectedSubjectId('');
            setSubjectDetail(null);
            return;
        }

        if (!selectedSubjectId || !subjects.some((subject) => subject._id === selectedSubjectId)) {
            setSelectedSubjectId(subjects[0]._id);
        }
    }, [subjects, selectedSubjectId]);

    useEffect(() => {
        if (!selectedSubjectId) return;
        fetchSubjectDetail(selectedSubjectId);
    }, [selectedSubjectId]);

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

    const fetchFilters = async () => {
        try {
            const res = await axios.get(`${API_BASE_URL}/api/attendance/student/filters`, {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });
            setFilters(res.data.semesters || []);
        } catch (err) {
            console.error('Filter fetch error:', err);
        }
    };

    const fetchSubjects = async (filter) => {
        try {
            const res = await axios.get(`${API_BASE_URL}/api/attendance/student/subjects`, {
                headers: { 'x-auth-token': localStorage.getItem('token') },
                params: filter
            });
            setSubjects(res.data);
        } catch (err) {
            console.error('Subject summary fetch error:', err);
            setSubjects([]);
        }
    };

    const fetchSubjectDetail = async (subjectId) => {
        try {
            const res = await axios.get(`${API_BASE_URL}/api/attendance/student/subjects/${subjectId}`, {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });
            setSubjectDetail(res.data);
        } catch (err) {
            console.error('Subject detail fetch error:', err);
            setSubjectDetail(null);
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
            fetchFilters();
            if (selectedFilter.semester && selectedFilter.section) {
                fetchSubjects(selectedFilter);
            }
            if (selectedSubjectId) {
                fetchSubjectDetail(selectedSubjectId);
            }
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
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
            <section className="mobile-panel p-5 sm:p-6">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-start gap-4">
                        <div className={`rounded-2xl p-3 ${!location ? 'bg-amber-500/10 text-amber-400' : 'bg-primary-500/10 text-primary-300'}`}>
                            <Navigation size={24} className={!location ? 'animate-pulse' : ''} />
                        </div>
                        <div className="space-y-2">
                            <div>
                                <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-primary-300/80">
                                    Student workspace
                                </p>
                                <h2 className="screen-title">Scan classes and track every subject</h2>
                            </div>
                            <div className="flex flex-wrap gap-4 text-sm text-slate-400">
                                {location ? (
                                    <>
                                        <span>Lat: <b className="text-slate-200">{location.lat.toFixed(4)}</b></span>
                                        <span>Lng: <b className="text-slate-200">{location.lng.toFixed(4)}</b></span>
                                        <span>
                                            Floor: <b className="text-amber-400">Unavailable</b>
                                        </span>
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

                    <div className="flex flex-wrap gap-3">
                        {tabs.map(({ id, label, icon: Icon }) => (
                            <button
                                key={id}
                                onClick={() => setTab(id)}
                                className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold transition-all ${tab === id ? 'border-primary-400 bg-primary-500/15 text-white shadow-[0_14px_35px_rgba(14,165,233,0.16)]' : 'border-slate-700 bg-slate-900/60 text-slate-300'}`}
                            >
                                <Icon size={16} />
                                {label}
                            </button>
                        ))}
                    </div>
                </div>
            </section>

            {status.msg && !scanning && (
                <div className={`rounded-2xl border px-4 py-3 text-sm font-medium ${status.type === 'success' ? 'border-green-500/20 bg-green-500/10 text-green-300' : 'border-red-500/20 bg-red-500/10 text-red-300'}`}>
                    {status.msg}
                </div>
            )}

            {tab === 'scan' && (
                <div className="space-y-5">
                    <section className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
                        <div className="glass p-5 sm:p-6">
                            <div className="mb-5 space-y-2">
                                <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-primary-300">Scan attendance</p>
                                <h3 className="text-2xl font-black text-white">Live subject sessions near you</h3>
                                <p className="text-sm text-slate-400">
                                    You can scan when you are inside the active subject geofence and the teacher session is still live.
                                </p>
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

                            <div className="mt-5 rounded-2xl border border-slate-800 bg-slate-950/45 px-4 py-3 text-xs text-slate-400">
                                {scanReadiness.reason}
                            </div>
                        </div>

                        <div className="glass p-5 sm:p-6">
                            <div className="mb-5">
                                <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-primary-300">Nearby sessions</p>
                                <h3 className="mt-2 text-xl font-black text-white">Eligible classes right now</h3>
                            </div>

                            <div className="space-y-3">
                                {scanReadiness.sessions.map((session) => (
                                    <article key={session._id} className="rounded-2xl border border-slate-800 bg-slate-950/45 p-4">
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <p className="font-bold text-white">{session.subjectName}</p>
                                                <p className="text-xs text-slate-400">
                                                    {session.subjectCode || 'No code'} • {session.semester} • {session.section}
                                                </p>
                                            </div>
                                            <span className="rounded-full bg-green-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-green-300">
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
                                    <div className="rounded-2xl border border-slate-800 bg-slate-950/45 px-5 py-10 text-center text-sm text-slate-500">
                                        No nearby sessions available yet.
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
            )}

            {tab === 'records' && (
                <div className="space-y-5">
                    <section className="glass p-5 sm:p-6">
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                            <div>
                                <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-primary-300">Attendance records</p>
                                <h3 className="mt-2 text-2xl font-black text-white">Your subject attendance by semester and section</h3>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                                <select
                                    className="field-input appearance-none"
                                    value={selectedFilter.semester}
                                    onChange={(e) => setSelectedFilter((current) => ({ ...current, semester: e.target.value }))}
                                >
                                    {Array.from(new Set(filters.map((item) => item.semester))).map((semester) => (
                                        <option key={semester} value={semester}>{semester}</option>
                                    ))}
                                </select>
                                <select
                                    className="field-input appearance-none"
                                    value={selectedFilter.section}
                                    onChange={(e) => setSelectedFilter((current) => ({ ...current, section: e.target.value }))}
                                >
                                    {filters
                                        .filter((item) => item.semester === selectedFilter.semester)
                                        .map((item) => (
                                            <option key={`${item.semester}-${item.section}`} value={item.section}>
                                                {item.section}
                                            </option>
                                        ))}
                                </select>
                            </div>
                        </div>
                    </section>

                    <section className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
                        <div className="space-y-4">
                            {subjects.map((subject) => (
                                <button
                                    key={subject._id}
                                    onClick={() => setSelectedSubjectId(subject._id)}
                                    className={`glass w-full p-5 text-left transition-colors ${selectedSubjectId === subject._id ? 'border-primary-400/50 bg-primary-500/10' : ''}`}
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <p className="text-lg font-bold text-white">{subject.subjectName}</p>
                                            <p className="text-xs text-slate-400">
                                                {subject.subjectCode || 'No code'} • {subject.semester} • {subject.section}
                                            </p>
                                        </div>
                                        <span className="rounded-full bg-primary-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-primary-200">
                                            {subject.percentage}%
                                        </span>
                                    </div>

                                    <div className="mt-4 grid gap-3 sm:grid-cols-3 text-sm">
                                        <div className="rounded-2xl border border-slate-800 bg-slate-950/45 px-4 py-3">
                                            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Present</p>
                                            <p className="mt-2 font-bold text-green-300">{subject.presentCount}</p>
                                        </div>
                                        <div className="rounded-2xl border border-slate-800 bg-slate-950/45 px-4 py-3">
                                            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Late</p>
                                            <p className="mt-2 font-bold text-amber-300">{subject.lateCount}</p>
                                        </div>
                                        <div className="rounded-2xl border border-slate-800 bg-slate-950/45 px-4 py-3">
                                            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Total</p>
                                            <p className="mt-2 font-bold text-white">{subject.totalConducted}</p>
                                        </div>
                                    </div>
                                </button>
                            ))}

                            {!subjects.length && (
                                <div className="glass px-5 py-10 text-center text-sm text-slate-500">
                                    No subjects are visible for this semester and section yet.
                                </div>
                            )}
                        </div>

                        <div className="glass p-5 sm:p-6">
                            <div className="mb-5">
                                <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-primary-300">Subject detail</p>
                                <h3 className="mt-2 text-2xl font-black text-white">
                                    {subjectDetail?.subject?.subjectName || 'Select a subject'}
                                </h3>
                                <p className="mt-2 text-sm text-slate-400">
                                    Each conducted class date is recorded as present, late, or absent once the session closes.
                                </p>
                            </div>

                            <div className="space-y-3">
                                {subjectDetail?.records?.map((record) => (
                                    <div key={record.sessionId} className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-950/45 px-4 py-4">
                                        <div>
                                            <p className="font-semibold text-white">{formatSessionDate(record.sessionDate)}</p>
                                            <p className="text-xs text-slate-400">{record.startTime}-{record.endTime} • {record.roomName || 'Subject session'}</p>
                                        </div>
                                        <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] ${record.status === 'present' ? 'bg-green-500/10 text-green-300' : record.status === 'late' ? 'bg-amber-500/10 text-amber-300' : 'bg-red-500/10 text-red-300'}`}>
                                            {record.status}
                                        </span>
                                    </div>
                                ))}

                                {!subjectDetail?.records?.length && (
                                    <div className="rounded-2xl border border-slate-800 bg-slate-950/45 px-5 py-10 text-center text-sm text-slate-500">
                                        No completed attendance dates for this subject yet.
                                    </div>
                                )}
                            </div>
                        </div>
                    </section>
                </div>
            )}
        </div>
    );
};

export default StudentDashboard;
