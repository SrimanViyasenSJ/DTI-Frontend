import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Clock, Loader2, MapPin, Navigation, Play, Radio, ShieldAlert } from 'lucide-react';
import { useGeoLocation } from '../hooks/useGeoLocation';
import { API_BASE_URL } from '../utils/api';
import { CLASSROOM_DATABASE } from '../utils/classroomData';

const formatTimeInput = (date) =>
    `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;

const getDefaultTimes = () => {
    const start = new Date();
    const end = new Date(start.getTime() + 50 * 60000);
    return {
        startTime: formatTimeInput(start),
        endTime: formatTimeInput(end)
    };
};

const formatSessionDate = (value) =>
    new Date(value).toLocaleDateString([], {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });

const getRequestErrorMessage = (err, fallbackMessage) => {
    if (err.response?.data?.msg) {
        return err.response.data.msg;
    }

    if (err.code === 'ERR_NETWORK') {
        return 'Cannot reach the backend. Make sure the backend server is running on port 5000.';
    }

    return fallbackMessage;
};

const FacultySessionsPage = () => {
    const navigate = useNavigate();
    const defaults = useMemo(() => getDefaultTimes(), []);
    const { location: teacherLocation, error: teacherGeoError } = useGeoLocation(true);
    const [subjects, setSubjects] = useState([]);
    const [sessions, setSessions] = useState([]);
    const [status, setStatus] = useState({ type: '', msg: '' });
    const [sessionForm, setSessionForm] = useState({
        subjectId: '',
        roomName: '',
        startTime: defaults.startTime,
        endTime: defaults.endTime,
        radius: 100,
        refreshIntervalSeconds: 5,
        lateAfterMinutes: 10
    });

    useEffect(() => {
        fetchSubjects();
        fetchSessions();
    }, []);

    useEffect(() => {
        if (!subjects.length) {
            setSessionForm((current) => ({ ...current, subjectId: '' }));
            return;
        }

        if (!sessionForm.subjectId || !subjects.some((subject) => subject._id === sessionForm.subjectId)) {
            setSessionForm((current) => ({ ...current, subjectId: subjects[0]._id }));
        }
    }, [subjects, sessionForm.subjectId]);

    useEffect(() => {
        if (!sessionForm.roomName && CLASSROOM_DATABASE.length) {
            setSessionForm((current) => ({ ...current, roomName: CLASSROOM_DATABASE[0].name }));
        }
    }, [sessionForm.roomName]);

    const fetchSubjects = async () => {
        try {
            const res = await axios.get(`${API_BASE_URL}/api/subjects`, {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });
            setSubjects(res.data);
        } catch (err) {
            setStatus({ type: 'error', msg: getRequestErrorMessage(err, 'Unable to load subjects') });
        }
    };

    const fetchSessions = async () => {
        try {
            const res = await axios.get(`${API_BASE_URL}/api/sessions/active/teacher`, {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });
            setSessions(res.data);
        } catch (err) {
            setStatus({ type: 'error', msg: getRequestErrorMessage(err, 'Unable to load sessions') });
        }
    };

    const handleStartSession = async (event) => {
        event.preventDefault();

        if (!teacherLocation) {
            setStatus({ type: 'error', msg: teacherGeoError || 'Allow GPS access first so the session can use your current location.' });
            return;
        }

        try {
            const res = await axios.post(`${API_BASE_URL}/api/sessions`, {
                subjectId: sessionForm.subjectId,
                roomName: sessionForm.roomName.trim(),
                startTime: sessionForm.startTime,
                endTime: sessionForm.endTime,
                location: {
                    lat: teacherLocation.lat,
                    lng: teacherLocation.lng,
                    radius: Number(sessionForm.radius),
                    floor: 0
                },
                refreshIntervalSeconds: Number(sessionForm.refreshIntervalSeconds),
                lateAfterMinutes: Number(sessionForm.lateAfterMinutes)
            }, {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });

            setStatus({ type: 'success', msg: 'Session started successfully' });
            await fetchSessions();
            navigate(`/faculty/sessions/live/${res.data._id}`);
        } catch (err) {
            setStatus({ type: 'error', msg: getRequestErrorMessage(err, 'Unable to start session') });
        }
    };

    const liveSessions = sessions.filter((session) => session.isActive);

    return (
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
            <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[radial-gradient(circle_at_top_left,_rgba(168,85,247,0.16),_transparent_32%),linear-gradient(135deg,_rgba(15,23,42,0.94),_rgba(2,6,23,0.98))] p-6 shadow-[0_30px_90px_rgba(2,6,23,0.5)] sm:p-8">
                <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-fuchsia-400/10 blur-3xl" />
                <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                    <div className="max-w-3xl space-y-3">
                        <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-fuchsia-300">Faculty • Sessions</p>
                        <h2 className="text-4xl font-black leading-tight text-white">Choose the classroom and launch the live session.</h2>
                        <p className="text-sm leading-7 text-slate-300 sm:text-base">
                            This page now works like the older versions again: pick the classroom from the dropdown, and the session geofence uses your current faculty GPS location.
                        </p>
                    </div>
                    <div className="rounded-[1.6rem] border border-white/10 bg-white/5 px-5 py-4">
                        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Live sessions</p>
                        <p className="mt-3 text-4xl font-black text-white">{liveSessions.length}</p>
                    </div>
                </div>
            </section>

            {status.msg && (
                <div className={`rounded-2xl border px-4 py-3 text-sm font-medium ${status.type === 'success' ? 'border-green-500/20 bg-green-500/10 text-green-300' : 'border-red-500/20 bg-red-500/10 text-red-300'}`}>
                    {status.msg}
                </div>
            )}

            <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
                <div className="space-y-6">
                    <div className="glass p-5 sm:p-6">
                        <div className="mb-5 flex items-start gap-4">
                            <div className={`rounded-2xl p-3 ${teacherLocation ? 'bg-primary-500/12 text-primary-300' : 'bg-amber-500/12 text-amber-300'}`}>
                                <Navigation size={20} className={!teacherLocation ? 'animate-pulse' : ''} />
                            </div>
                            <div>
                                <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-primary-300">GPS location</p>
                                <h3 className="mt-1 text-2xl font-black text-white">Session uses your current location</h3>
                                <p className="mt-2 text-sm text-slate-400">
                                    {teacherLocation
                                        ? `Lat ${teacherLocation.lat.toFixed(5)}, Lng ${teacherLocation.lng.toFixed(5)}`
                                        : teacherGeoError || 'Waiting for GPS permission and a current position.'}
                                </p>
                            </div>
                        </div>

                        <form onSubmit={handleStartSession} className="space-y-5">
                            <select
                                className="field-input appearance-none"
                                value={sessionForm.subjectId}
                                onChange={(e) => setSessionForm((current) => ({ ...current, subjectId: e.target.value }))}
                                required
                            >
                                <option value="">Select subject</option>
                                {subjects.map((subject) => (
                                    <option key={subject._id} value={subject._id}>
                                        {subject.subjectName} • {subject.semester} • {subject.section}
                                    </option>
                                ))}
                            </select>

                            <select
                                className="field-input appearance-none"
                                value={sessionForm.roomName}
                                onChange={(e) => setSessionForm((current) => ({ ...current, roomName: e.target.value }))}
                                required
                            >
                                <option value="">Select classroom</option>
                                {CLASSROOM_DATABASE.map((room) => (
                                    <option key={room.name} value={room.name}>
                                        {room.name}
                                    </option>
                                ))}
                            </select>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Start time</label>
                                    <input
                                        type="time"
                                        className="field-input"
                                        value={sessionForm.startTime}
                                        onChange={(e) => setSessionForm((current) => ({ ...current, startTime: e.target.value }))}
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">End time</label>
                                    <input
                                        type="time"
                                        className="field-input"
                                        value={sessionForm.endTime}
                                        onChange={(e) => setSessionForm((current) => ({ ...current, endTime: e.target.value }))}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-3">
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Radius (m)</label>
                                    <input
                                        type="number"
                                        min="10"
                                        max="5000"
                                        className="field-input"
                                        value={sessionForm.radius}
                                        onChange={(e) => setSessionForm((current) => ({ ...current, radius: e.target.value }))}
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Refresh (sec)</label>
                                    <input
                                        type="number"
                                        min="2"
                                        max="15"
                                        className="field-input"
                                        value={sessionForm.refreshIntervalSeconds}
                                        onChange={(e) => setSessionForm((current) => ({ ...current, refreshIntervalSeconds: e.target.value }))}
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Late after (min)</label>
                                    <input
                                        type="number"
                                        min="1"
                                        max="60"
                                        className="field-input"
                                        value={sessionForm.lateAfterMinutes}
                                        onChange={(e) => setSessionForm((current) => ({ ...current, lateAfterMinutes: e.target.value }))}
                                        required
                                    />
                                </div>
                            </div>

                            <button type="submit" className="btn-primary flex w-full items-center justify-center gap-2" disabled={!teacherLocation}>
                                <Play size={16} />
                                Start Session
                            </button>
                        </form>
                    </div>
                </div>

                <div className="space-y-6">
                    <div className="glass p-5 sm:p-6">
                        <div className="mb-5 flex items-center gap-3">
                            <div className="rounded-2xl bg-primary-500/12 p-3 text-primary-300">
                                <Radio size={18} />
                            </div>
                            <div>
                                <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-primary-300">Session list</p>
                                <h3 className="mt-1 text-2xl font-black text-white">Live and recent sessions</h3>
                            </div>
                        </div>

                        <div className="space-y-3">
                            {sessions.map((session) => (
                                <article key={session._id} className="rounded-[1.6rem] border border-slate-800 bg-slate-950/45 p-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <p className="font-bold text-white">{session.subjectName}</p>
                                            <p className="text-xs text-slate-400">{session.subjectCode || 'No code'} • {session.semester} • {session.section}</p>
                                        </div>
                                        <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] ${session.isActive ? 'bg-green-500/10 text-green-300' : 'bg-slate-800 text-slate-300'}`}>
                                            {session.isActive ? 'Live' : 'Closed'}
                                        </span>
                                    </div>
                                    <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-400">
                                        <span className="flex items-center gap-1"><MapPin size={12} /> {session.roomName || 'Classroom'}</span>
                                        <span className="flex items-center gap-1"><Clock size={12} /> {session.startTime}-{session.endTime}</span>
                                        <span className="flex items-center gap-1"><Navigation size={12} /> {formatSessionDate(session.sessionDate)}</span>
                                    </div>
                                    <button
                                        onClick={() => navigate(`/faculty/sessions/live/${session._id}`)}
                                        className="mt-4 inline-flex items-center gap-2 rounded-full border border-primary-400/25 bg-primary-500/10 px-4 py-2 text-xs font-semibold text-primary-200 transition-colors hover:text-white"
                                    >
                                        Open QR Page
                                    </button>
                                </article>
                            ))}

                            {!sessions.length && (
                                <div className="rounded-[1.6rem] border border-slate-800 bg-slate-950/45 px-5 py-10 text-center text-sm text-slate-500">
                                    No sessions created yet.
                                </div>
                            )}
                        </div>
                    </div>

                    {!teacherLocation && (
                        <div className="rounded-[1.6rem] border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-200">
                            <div className="flex items-center gap-2">
                                {teacherGeoError ? <ShieldAlert size={16} /> : <Loader2 size={16} className="animate-spin" />}
                                <span>{teacherGeoError || 'Waiting for faculty GPS so the session geofence can be created.'}</span>
                            </div>
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
};

export default FacultySessionsPage;
