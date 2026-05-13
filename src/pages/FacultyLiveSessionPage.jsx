import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, Download, Radio, Square, Trash2 } from 'lucide-react';
import FlickeringQR from '../components/FlickeringQR';
import { API_BASE_URL } from '../utils/api';

const getRequestErrorMessage = (err, fallbackMessage) => {
    if (err.response?.data?.msg) {
        return err.response.data.msg;
    }

    if (err.code === 'ERR_NETWORK') {
        return 'Cannot reach the backend. Make sure the backend server is running on port 5000.';
    }

    return fallbackMessage;
};

const FacultyLiveSessionPage = () => {
    const navigate = useNavigate();
    const { sessionId } = useParams();
    const [session, setSession] = useState(null);
    const [attendees, setAttendees] = useState([]);
    const [timeLeft, setTimeLeft] = useState('');
    const [status, setStatus] = useState({ type: '', msg: '' });

    useEffect(() => {
        fetchSession();
        const id = setInterval(fetchSession, 5000);
        return () => clearInterval(id);
    }, [sessionId]);

    useEffect(() => {
        if (!sessionId) {
            return undefined;
        }

        fetchAttendees();
        const id = setInterval(fetchAttendees, 3000);
        return () => clearInterval(id);
    }, [sessionId]);

    useEffect(() => {
        if (!session) {
            setTimeLeft('');
            return undefined;
        }

        const updateTimer = () => {
            const diff = new Date(session.expiresAt).getTime() - Date.now();
            if (diff <= 0) {
                setTimeLeft('0:00');
                return;
            }

            const mins = Math.floor(diff / 60000);
            const secs = Math.floor((diff % 60000) / 1000);
            setTimeLeft(`${mins}:${secs.toString().padStart(2, '0')}`);
        };

        updateTimer();
        const id = setInterval(updateTimer, 1000);
        return () => clearInterval(id);
    }, [session]);

    const fetchSession = async () => {
        try {
            const res = await axios.get(`${API_BASE_URL}/api/sessions/active/teacher`, {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });
            const matchedSession = res.data.find((entry) => entry._id === sessionId) || null;
            setSession(matchedSession);
        } catch (err) {
            setStatus({ type: 'error', msg: getRequestErrorMessage(err, 'Unable to load session') });
        }
    };

    const fetchAttendees = async () => {
        try {
            const res = await axios.get(`${API_BASE_URL}/api/sessions/${sessionId}/attendees`, {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });
            setAttendees(res.data);
        } catch (err) {
            if (err.response?.status !== 400) {
                setStatus({ type: 'error', msg: getRequestErrorMessage(err, 'Unable to load attendees') });
            }
        }
    };

    const handleEndSession = async () => {
        try {
            await axios.delete(`${API_BASE_URL}/api/sessions/${sessionId}/end`, {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });
            setStatus({ type: 'success', msg: 'Session ended successfully' });
            await fetchSession();
        } catch (err) {
            setStatus({ type: 'error', msg: getRequestErrorMessage(err, 'Unable to end session') });
        }
    };

    const handleRemoveSession = async () => {
        const ok = window.confirm('Remove this session and its attendance records?');
        if (!ok) return;

        try {
            await axios.delete(`${API_BASE_URL}/api/sessions/${sessionId}`, {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });
            navigate('/faculty/sessions');
        } catch (err) {
            setStatus({ type: 'error', msg: getRequestErrorMessage(err, 'Unable to remove session') });
        }
    };

    const exportCsv = () => {
        window.open(`${API_BASE_URL}/api/sessions/${sessionId}/export.csv?token=${localStorage.getItem('token')}`, '_blank');
    };

    return (
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
            <button
                onClick={() => navigate('/faculty/sessions')}
                className="inline-flex w-fit items-center gap-2 rounded-full border border-slate-700 bg-slate-900/70 px-4 py-2 text-sm font-semibold text-slate-200 transition-colors hover:border-primary-500/40 hover:text-white"
            >
                <ArrowLeft size={16} />
                Back to Sessions
            </button>

            {status.msg && (
                <div className={`rounded-2xl border px-4 py-3 text-sm font-medium ${status.type === 'success' ? 'border-green-500/20 bg-green-500/10 text-green-300' : 'border-red-500/20 bg-red-500/10 text-red-300'}`}>
                    {status.msg}
                </div>
            )}

            <div className="glass p-5 sm:p-6">
                <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-primary-300">Live QR</p>
                        <h2 className="mt-2 text-3xl font-black text-white">{session ? session.subjectName : 'Loading session...'}</h2>
                        <p className="mt-2 text-sm text-slate-400">
                            {session
                                ? `${session.semester} • ${session.section} • ${session.startTime}-${session.endTime} • ${session.roomName}`
                                : 'Loading session details.'}
                        </p>
                    </div>

                    {session && (
                        <div className="flex flex-wrap gap-2 text-xs">
                            <span className="rounded-full border border-slate-700 bg-slate-950/70 px-3 py-2 font-semibold text-slate-300">
                                {session.isActive ? `Ends in ${timeLeft || '--'}` : 'Session closed'}
                            </span>
                            <span className={`rounded-full px-3 py-2 font-semibold ${session.isActive ? 'bg-green-500/10 text-green-300' : 'bg-slate-800 text-slate-300'}`}>
                                {session.isActive ? 'Live' : 'Closed'}
                            </span>
                        </div>
                    )}
                </div>

                {session ? (
                    <div className="space-y-5">
                        {session.isActive ? (
                            <FlickeringQR sessionId={session._id} refreshIntervalSeconds={session.refreshIntervalSeconds || 5} />
                        ) : (
                            <div className="rounded-[1.6rem] border border-slate-800 bg-slate-950/45 px-5 py-10 text-center text-sm text-slate-500">
                                This session is closed. The QR is no longer active.
                            </div>
                        )}

                        <div className="flex flex-col gap-3 sm:flex-row">
                            <button
                                onClick={handleEndSession}
                                disabled={!session.isActive}
                                className={`flex flex-1 items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold text-white transition-colors ${session.isActive ? 'bg-red-600 hover:bg-red-700' : 'cursor-not-allowed bg-slate-800 text-slate-400'}`}
                            >
                                <Square size={16} fill="currentColor" />
                                End Session
                            </button>
                            <button onClick={exportCsv} className="btn-primary flex flex-1 items-center justify-center gap-2">
                                <Download size={16} />
                                Export CSV
                            </button>
                            <button
                                onClick={handleRemoveSession}
                                className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-red-900/40 bg-slate-950/45 px-4 py-3 text-sm font-bold text-red-300 transition-colors hover:bg-red-950/40"
                            >
                                <Trash2 size={16} />
                                Remove
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="rounded-[1.6rem] border border-slate-800 bg-slate-950/45 px-5 py-10 text-center text-sm text-slate-500">
                        Session not found.
                    </div>
                )}
            </div>

            <div className="glass overflow-hidden">
                <div className="border-b border-slate-800 px-5 py-4">
                    <div className="flex items-center gap-3">
                        <div className="rounded-2xl bg-emerald-500/12 p-3 text-emerald-300">
                            <Radio size={18} />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-white">Live attendees</h3>
                            <p className="mt-1 text-sm text-slate-400">{attendees.length} students recorded so far.</p>
                        </div>
                    </div>
                </div>

                <div className="divide-y divide-slate-800">
                    {attendees.map((student) => (
                        <div key={student._id} className="flex items-center justify-between gap-3 px-5 py-4 text-sm">
                            <div>
                                <p className="font-semibold text-white">{student.studentName || student.student?.name}</p>
                                <p className="text-slate-500">{student.rollNumber || student.student?.rollNumber}</p>
                            </div>
                            <span className={student.status === 'late' ? 'text-amber-300' : 'text-green-300'}>
                                {student.status}
                            </span>
                        </div>
                    ))}

                    {!attendees.length && (
                        <p className="px-5 py-8 text-center text-sm text-slate-500">Waiting for student scans.</p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default FacultyLiveSessionPage;
