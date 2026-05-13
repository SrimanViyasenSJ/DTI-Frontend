import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
    BookOpen,
    CalendarDays,
    Clock,
    Download,
    FileSpreadsheet,
    GraduationCap,
    MapPin,
    Play,
    Radio,
    Square,
    Trash2,
    Upload,
    Users
} from 'lucide-react';
import FlickeringQR from '../components/FlickeringQR';
import { CLASSROOM_DATABASE, getRoomData } from '../utils/classroomData';
import { useGeoLocation } from '../hooks/useGeoLocation';
import { API_BASE_URL } from '../utils/api';

const tabs = [
    { id: 'subjects', label: 'Subjects', icon: BookOpen },
    { id: 'records', label: 'Attendance Records', icon: GraduationCap },
    { id: 'sessions', label: 'Sessions', icon: Radio }
];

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

const FacultyDashboard = () => {
    const defaults = useMemo(() => getDefaultTimes(), []);
    const [tab, setTab] = useState('subjects');
    const [subjects, setSubjects] = useState([]);
    const [roster, setRoster] = useState([]);
    const [recordsSummary, setRecordsSummary] = useState(null);
    const [recordsDetail, setRecordsDetail] = useState(null);
    const [activeSessions, setActiveSessions] = useState([]);
    const [activeSessionId, setActiveSessionId] = useState('');
    const [attendees, setAttendees] = useState([]);
    const [timeLeft, setTimeLeft] = useState('');
    const [status, setStatus] = useState({ type: '', msg: '' });
    const [selectedRoom, setSelectedRoom] = useState('');
    const [subjectForm, setSubjectForm] = useState({
        subjectName: '',
        subjectCode: '',
        semester: 'Semester 1',
        section: 'CSE-A',
        startTime: defaults.startTime,
        endTime: defaults.endTime,
        radius: 100
    });
    const [sessionForm, setSessionForm] = useState({
        subjectId: '',
        startTime: defaults.startTime,
        endTime: defaults.endTime,
        refreshIntervalSeconds: 5,
        lateAfterMinutes: 10
    });
    const [selectedSubjectId, setSelectedSubjectId] = useState('');
    const [selectedRecordsSubjectId, setSelectedRecordsSubjectId] = useState('');
    const [useCurrentLocation, setUseCurrentLocation] = useState(false);
    const [rosterFile, setRosterFile] = useState(null);
    const {
        location: teacherLocation,
        error: teacherGeoError
    } = useGeoLocation(useCurrentLocation);

    const activeSession =
        activeSessions.find((session) => session._id === activeSessionId) ||
        activeSessions.find((session) => session.isActive) ||
        null;

    useEffect(() => {
        fetchSubjects();
        fetchActiveSessions();
    }, []);

    useEffect(() => {
        if (!subjects.length) {
            setSelectedSubjectId('');
            setSelectedRecordsSubjectId('');
            setSessionForm((current) => ({ ...current, subjectId: '' }));
            return;
        }

        if (!selectedSubjectId || !subjects.some((item) => item._id === selectedSubjectId)) {
            setSelectedSubjectId(subjects[0]._id);
        }

        if (!selectedRecordsSubjectId || !subjects.some((item) => item._id === selectedRecordsSubjectId)) {
            setSelectedRecordsSubjectId(subjects[0]._id);
        }

        if (!sessionForm.subjectId || !subjects.some((item) => item._id === sessionForm.subjectId)) {
            const first = subjects[0];
            setSessionForm((current) => ({
                ...current,
                subjectId: first._id,
                startTime: first.startTime || current.startTime,
                endTime: first.endTime || current.endTime
            }));
        }
    }, [subjects, selectedSubjectId, selectedRecordsSubjectId, sessionForm.subjectId]);

    useEffect(() => {
        if (!selectedSubjectId) return;
        fetchRoster(selectedSubjectId);
    }, [selectedSubjectId]);

    useEffect(() => {
        if (!selectedRecordsSubjectId) return;
        fetchAttendanceRecords(selectedRecordsSubjectId);
    }, [selectedRecordsSubjectId]);

    useEffect(() => {
        if (!activeSession?._id) {
            setAttendees([]);
            return undefined;
        }

        const fetchSessionAttendees = async () => {
            try {
                const res = await axios.get(`${API_BASE_URL}/api/sessions/${activeSession._id}/attendees`, {
                    headers: { 'x-auth-token': localStorage.getItem('token') }
                });
                setAttendees(res.data);
            } catch (err) {
                console.error('Attendee fetch error:', err);
            }
        };

        fetchSessionAttendees();
        const id = setInterval(fetchSessionAttendees, 3000);
        return () => clearInterval(id);
    }, [activeSession?._id]);

    useEffect(() => {
        if (!activeSession) {
            setTimeLeft('');
            return undefined;
        }

        const updateTimer = () => {
            const diff = new Date(activeSession.expiresAt).getTime() - Date.now();
            if (diff <= 0) {
                setTimeLeft('0:00');
                fetchActiveSessions();
                return;
            }

            const mins = Math.floor(diff / 60000);
            const secs = Math.floor((diff % 60000) / 1000);
            setTimeLeft(`${mins}:${secs.toString().padStart(2, '0')}`);
        };

        updateTimer();
        const id = setInterval(updateTimer, 1000);
        return () => clearInterval(id);
    }, [activeSession]);

    const fetchSubjects = async () => {
        try {
            const res = await axios.get(`${API_BASE_URL}/api/subjects`, {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });
            setSubjects(res.data);
        } catch (err) {
            console.error('Subject fetch error:', err);
            setStatus({ type: 'error', msg: err.response?.data?.msg || 'Unable to load subjects' });
        }
    };

    const fetchRoster = async (subjectId) => {
        try {
            const res = await axios.get(`${API_BASE_URL}/api/subjects/${subjectId}/roster`, {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });
            setRoster(res.data);
        } catch (err) {
            console.error('Roster fetch error:', err);
            setRoster([]);
        }
    };

    const fetchAttendanceRecords = async (subjectId) => {
        try {
            const [summaryRes, detailRes] = await Promise.all([
                axios.get(`${API_BASE_URL}/api/subjects/${subjectId}/attendance-summary`, {
                    headers: { 'x-auth-token': localStorage.getItem('token') }
                }),
                axios.get(`${API_BASE_URL}/api/subjects/${subjectId}/attendance-records`, {
                    headers: { 'x-auth-token': localStorage.getItem('token') }
                })
            ]);
            setRecordsSummary(summaryRes.data);
            setRecordsDetail(detailRes.data);
        } catch (err) {
            console.error('Attendance records fetch error:', err);
            setRecordsSummary(null);
            setRecordsDetail(null);
        }
    };

    const fetchActiveSessions = async () => {
        try {
            const res = await axios.get(`${API_BASE_URL}/api/sessions/active/teacher`, {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });
            setActiveSessions(res.data);
            const currentActive = res.data.find((session) => session.isActive);
            setActiveSessionId((current) => {
                if (current && res.data.some((session) => session._id === current)) {
                    return current;
                }
                return currentActive?._id || '';
            });
        } catch (err) {
            console.error('Active sessions fetch error:', err);
        }
    };

    const handleCreateSubject = async (event) => {
        event.preventDefault();
        const roomData = getRoomData(selectedRoom);

        if (!roomData && !useCurrentLocation) {
            setStatus({ type: 'error', msg: 'Select a classroom or use your current location' });
            return;
        }

        if (useCurrentLocation && !teacherLocation) {
            setStatus({ type: 'error', msg: 'Allow location access first or turn off current-location mode' });
            return;
        }

        try {
            const location = useCurrentLocation
                ? {
                    lat: teacherLocation.lat,
                    lng: teacherLocation.lng,
                    floor: roomData?.floor ?? 0,
                    radius: Number(subjectForm.radius)
                }
                : {
                    lat: roomData.lat,
                    lng: roomData.lng,
                    floor: roomData.floor,
                    radius: Number(subjectForm.radius)
                };

            const subjectRes = await axios.post(`${API_BASE_URL}/api/subjects`, {
                subjectName: subjectForm.subjectName,
                subjectCode: subjectForm.subjectCode,
                semester: subjectForm.semester,
                section: subjectForm.section,
                roomName: selectedRoom || roomData?.name || 'Custom location',
                startTime: subjectForm.startTime,
                endTime: subjectForm.endTime,
                location
            }, {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });

            if (rosterFile) {
                const csvText = await rosterFile.text();
                await axios.post(`${API_BASE_URL}/api/subjects/${subjectRes.data._id}/roster`, {
                    csvText
                }, {
                    headers: { 'x-auth-token': localStorage.getItem('token') }
                });
            }

            setStatus({ type: 'success', msg: 'Subject created successfully' });
            setRosterFile(null);
            setSelectedRoom('');
            setUseCurrentLocation(false);
            setSubjectForm({
                subjectName: '',
                subjectCode: '',
                semester: 'Semester 1',
                section: 'CSE-A',
                startTime: defaults.startTime,
                endTime: defaults.endTime,
                radius: 100
            });
            await fetchSubjects();
        } catch (err) {
            setStatus({ type: 'error', msg: err.response?.data?.msg || 'Unable to create subject' });
        }
    };

    const handleStartSession = async (event) => {
        event.preventDefault();
        try {
            const res = await axios.post(`${API_BASE_URL}/api/sessions`, {
                subjectId: sessionForm.subjectId,
                startTime: sessionForm.startTime,
                endTime: sessionForm.endTime,
                refreshIntervalSeconds: Number(sessionForm.refreshIntervalSeconds),
                lateAfterMinutes: Number(sessionForm.lateAfterMinutes)
            }, {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });

            setStatus({ type: 'success', msg: 'Session started successfully' });
            setTab('sessions');
            setActiveSessionId(res.data._id);
            await fetchActiveSessions();
        } catch (err) {
            setStatus({ type: 'error', msg: err.response?.data?.msg || 'Unable to start session' });
        }
    };

    const handleEndSession = async () => {
        if (!activeSession?._id) return;

        try {
            await axios.delete(`${API_BASE_URL}/api/sessions/${activeSession._id}/end`, {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });
            setStatus({ type: 'success', msg: 'Session ended successfully' });
            await fetchActiveSessions();
        } catch (err) {
            setStatus({ type: 'error', msg: err.response?.data?.msg || 'Unable to end session' });
        }
    };

    const handleRemoveSession = async () => {
        if (!activeSession?._id) return;
        const ok = window.confirm('Remove this session and its attendance records?');
        if (!ok) return;

        try {
            await axios.delete(`${API_BASE_URL}/api/sessions/${activeSession._id}`, {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });
            setStatus({ type: 'success', msg: 'Session removed successfully' });
            await fetchActiveSessions();
        } catch (err) {
            setStatus({ type: 'error', msg: err.response?.data?.msg || 'Unable to remove session' });
        }
    };

    const handleDeleteSubject = async (subject) => {
        const ok = window.confirm(`Remove ${subject.subjectName}? This deletes all related rosters, sessions, and attendance records.`);
        if (!ok) return;

        try {
            await axios.delete(`${API_BASE_URL}/api/subjects/${subject._id}`, {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });
            setStatus({ type: 'success', msg: 'Subject removed successfully' });
            await fetchSubjects();
        } catch (err) {
            setStatus({ type: 'error', msg: err.response?.data?.msg || 'Unable to remove subject' });
        }
    };

    const exportCsv = () => {
        if (!activeSession?._id) return;
        window.open(`${API_BASE_URL}/api/sessions/${activeSession._id}/export.csv?token=${localStorage.getItem('token')}`, '_blank');
    };

    const handleSessionSubjectChange = (subjectId) => {
        const subject = subjects.find((item) => item._id === subjectId);
        setSessionForm((current) => ({
            ...current,
            subjectId,
            startTime: subject?.startTime || current.startTime,
            endTime: subject?.endTime || current.endTime
        }));
    };

    return (
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
            <section className="mobile-panel p-5 sm:p-6">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="space-y-2">
                        <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-primary-300">
                            Faculty workspace
                        </p>
                        <h2 className="screen-title">Manage subjects, rosters, and live sessions</h2>
                        <p className="screen-copy max-w-3xl">
                            Create semester-section subjects, upload student rosters, review subject-wise attendance, and launch QR sessions without retyping subject details.
                        </p>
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

            {status.msg && (
                <div className={`rounded-2xl border px-4 py-3 text-sm font-medium ${status.type === 'success' ? 'border-green-500/20 bg-green-500/10 text-green-300' : 'border-red-500/20 bg-red-500/10 text-red-300'}`}>
                    {status.msg}
                </div>
            )}

            {tab === 'subjects' && (
                <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
                    <section className="glass p-5 sm:p-6">
                        <div className="mb-6 space-y-2">
                            <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-primary-300">Create subject</p>
                            <h3 className="text-2xl font-black text-white">Semester, section, and roster setup</h3>
                        </div>

                        <form onSubmit={handleCreateSubject} className="space-y-5">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <input
                                    className="field-input"
                                    placeholder="Subject name"
                                    value={subjectForm.subjectName}
                                    onChange={(e) => setSubjectForm((current) => ({ ...current, subjectName: e.target.value }))}
                                    required
                                />
                                <input
                                    className="field-input"
                                    placeholder="Subject code (optional)"
                                    value={subjectForm.subjectCode}
                                    onChange={(e) => setSubjectForm((current) => ({ ...current, subjectCode: e.target.value }))}
                                />
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <input
                                    className="field-input"
                                    placeholder="Semester"
                                    value={subjectForm.semester}
                                    onChange={(e) => setSubjectForm((current) => ({ ...current, semester: e.target.value }))}
                                    required
                                />
                                <input
                                    className="field-input"
                                    placeholder="Section"
                                    value={subjectForm.section}
                                    onChange={(e) => setSubjectForm((current) => ({ ...current, section: e.target.value }))}
                                    required
                                />
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Start time</label>
                                    <input
                                        type="time"
                                        className="field-input"
                                        value={subjectForm.startTime}
                                        onChange={(e) => setSubjectForm((current) => ({ ...current, startTime: e.target.value }))}
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">End time</label>
                                    <input
                                        type="time"
                                        className="field-input"
                                        value={subjectForm.endTime}
                                        onChange={(e) => setSubjectForm((current) => ({ ...current, endTime: e.target.value }))}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Classroom</label>
                                <select
                                    className="field-input appearance-none"
                                    value={selectedRoom}
                                    onChange={(e) => setSelectedRoom(e.target.value)}
                                    disabled={useCurrentLocation}
                                >
                                    <option value="">Select classroom</option>
                                    {CLASSROOM_DATABASE.map((room) => (
                                        <option key={room.name} value={room.name}>
                                            {room.name} (Floor {room.floor})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="rounded-2xl border border-slate-800 bg-slate-950/45 p-4">
                                <label className="flex items-start gap-3 text-sm text-slate-300">
                                    <input
                                        type="checkbox"
                                        className="mt-1"
                                        checked={useCurrentLocation}
                                        onChange={(e) => setUseCurrentLocation(e.target.checked)}
                                    />
                                    <span>
                                        Use my current location for this subject geofence
                                        <span className="mt-1 block text-xs text-slate-500">
                                            Best for live phone testing. {teacherGeoError ? `GPS status: ${teacherGeoError}` : 'Allow GPS if you want to use the current phone position.'}
                                        </span>
                                    </span>
                                </label>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-[0.8fr_1.2fr]">
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Radius</label>
                                    <input
                                        type="number"
                                        min="10"
                                        max="5000"
                                        className="field-input"
                                        value={subjectForm.radius}
                                        onChange={(e) => setSubjectForm((current) => ({ ...current, radius: e.target.value }))}
                                        required
                                    />
                                </div>
                                <div className="rounded-2xl border border-slate-800 bg-slate-950/45 px-4 py-3 text-xs text-slate-400">
                                    {useCurrentLocation
                                        ? (teacherLocation
                                            ? `Using ${teacherLocation.lat.toFixed(5)}, ${teacherLocation.lng.toFixed(5)}`
                                            : 'Waiting for GPS coordinates...')
                                        : (selectedRoom
                                            ? `Using mock room coordinates for ${selectedRoom}`
                                            : 'Select a classroom or enable current location')}
                                </div>
                            </div>

                            <div className="rounded-2xl border border-primary-500/15 bg-primary-500/5 p-4">
                                <div className="flex items-start gap-3">
                                    <Upload size={18} className="mt-0.5 text-primary-300" />
                                    <div className="space-y-2">
                                        <p className="text-sm font-semibold text-white">Upload roster CSV</p>
                                        <p className="text-xs text-slate-400">Use a CSV with two columns: `name,rollNumber`.</p>
                                        <input
                                            type="file"
                                            accept=".csv,text/csv"
                                            onChange={(e) => setRosterFile(e.target.files?.[0] || null)}
                                            className="block text-xs text-slate-300"
                                        />
                                    </div>
                                </div>
                            </div>

                            <button type="submit" className="btn-primary w-full">
                                Create Subject
                            </button>
                        </form>
                    </section>

                    <section className="space-y-5">
                        <div className="glass p-5 sm:p-6">
                            <div className="mb-4 flex items-center justify-between">
                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-primary-300">Subjects</p>
                                    <h3 className="mt-2 text-xl font-black text-white">Your teaching catalog</h3>
                                </div>
                            </div>

                            <div className="space-y-3">
                                {subjects.map((subject) => (
                                    <article
                                        key={subject._id}
                                        className={`rounded-2xl border p-4 transition-colors ${selectedSubjectId === subject._id ? 'border-primary-400/50 bg-primary-500/10' : 'border-slate-800 bg-slate-950/40'}`}
                                    >
                                        <button
                                            onClick={() => setSelectedSubjectId(subject._id)}
                                            className="w-full text-left"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div>
                                                    <p className="text-lg font-bold text-white">{subject.subjectName}</p>
                                                    <p className="text-xs text-slate-400">
                                                        {subject.subjectCode || 'No code'} • {subject.semester} • {subject.section}
                                                    </p>
                                                </div>
                                                <span className="rounded-full border border-slate-700 bg-slate-950/60 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.24em] text-slate-300">
                                                    {subject.rosterCount} students
                                                </span>
                                            </div>
                                            <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-400">
                                                <span>{subject.roomName}</span>
                                                <span>{subject.startTime}-{subject.endTime}</span>
                                            </div>
                                        </button>
                                        <button
                                            onClick={() => handleDeleteSubject(subject)}
                                            className="mt-4 flex items-center gap-2 rounded-full border border-red-900/40 px-3 py-2 text-xs font-semibold text-red-300 transition-colors hover:bg-red-950/30"
                                        >
                                            <Trash2 size={14} />
                                            Remove
                                        </button>
                                    </article>
                                ))}

                                {subjects.length === 0 && (
                                    <div className="rounded-2xl border border-slate-800 bg-slate-950/40 px-5 py-10 text-center text-sm text-slate-500">
                                        No subjects created yet.
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="glass p-5 sm:p-6">
                            <div className="mb-4">
                                <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-primary-300">Roster</p>
                                <h3 className="mt-2 text-xl font-black text-white">Enrolled students</h3>
                            </div>

                            <div className="space-y-3">
                                {roster.map((student) => (
                                    <div key={`${student.subject}-${student.rollNumber}`} className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-950/45 px-4 py-3">
                                        <div>
                                            <p className="font-semibold text-white">{student.studentName}</p>
                                            <p className="text-xs text-slate-400">{student.rollNumber}</p>
                                        </div>
                                        <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] ${student.student ? 'bg-green-500/10 text-green-300' : 'bg-amber-500/10 text-amber-300'}`}>
                                            {student.student ? 'Linked' : 'Pending'}
                                        </span>
                                    </div>
                                ))}

                                {!roster.length && (
                                    <div className="rounded-2xl border border-slate-800 bg-slate-950/45 px-5 py-10 text-center text-sm text-slate-500">
                                        No roster uploaded for this subject yet.
                                    </div>
                                )}
                            </div>
                        </div>
                    </section>
                </div>
            )}

            {tab === 'records' && (
                <div className="space-y-5">
                    <section className="glass p-5 sm:p-6">
                        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                            <div>
                                <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-primary-300">Attendance records</p>
                                <h3 className="mt-2 text-2xl font-black text-white">Subject-wise student performance</h3>
                            </div>
                            <select
                                className="field-input md:max-w-sm"
                                value={selectedRecordsSubjectId}
                                onChange={(e) => setSelectedRecordsSubjectId(e.target.value)}
                            >
                                {subjects.map((subject) => (
                                    <option key={subject._id} value={subject._id}>
                                        {subject.subjectName} • {subject.semester} • {subject.section}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </section>

                    <section className="grid gap-4 md:grid-cols-4">
                        <div className="glass p-5">
                            <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Conducted classes</p>
                            <p className="mt-3 text-3xl font-black text-white">{recordsSummary?.totalConducted || 0}</p>
                        </div>
                        <div className="glass p-5">
                            <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Roster size</p>
                            <p className="mt-3 text-3xl font-black text-white">{recordsSummary?.summary?.length || 0}</p>
                        </div>
                        <div className="glass p-5">
                            <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Linked students</p>
                            <p className="mt-3 text-3xl font-black text-white">{recordsSummary?.summary?.filter((item) => item.linked).length || 0}</p>
                        </div>
                        <div className="glass p-5">
                            <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Pending links</p>
                            <p className="mt-3 text-3xl font-black text-white">{recordsSummary?.summary?.filter((item) => !item.linked).length || 0}</p>
                        </div>
                    </section>

                    <section className="glass overflow-hidden">
                        <div className="border-b border-slate-800 px-5 py-4">
                            <h3 className="text-lg font-bold text-white">Student summary</h3>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead>
                                    <tr className="border-b border-slate-800 bg-slate-900 text-xs uppercase tracking-widest text-slate-400">
                                        <th className="px-5 py-4">Student</th>
                                        <th className="px-5 py-4">Roll Number</th>
                                        <th className="px-5 py-4">Present</th>
                                        <th className="px-5 py-4">Late</th>
                                        <th className="px-5 py-4">Absent</th>
                                        <th className="px-5 py-4">Percentage</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800">
                                    {recordsSummary?.summary?.map((item) => (
                                        <tr key={item.rollNumber}>
                                            <td className="px-5 py-4 font-medium text-white">{item.studentName}</td>
                                            <td className="px-5 py-4 text-slate-400">{item.rollNumber}</td>
                                            <td className="px-5 py-4 text-green-300">{item.presentCount}</td>
                                            <td className="px-5 py-4 text-amber-300">{item.lateCount}</td>
                                            <td className="px-5 py-4 text-red-300">{item.absentCount}</td>
                                            <td className="px-5 py-4 font-semibold text-white">{item.percentage}%</td>
                                        </tr>
                                    ))}
                                    {!recordsSummary?.summary?.length && (
                                        <tr>
                                            <td colSpan="6" className="px-5 py-10 text-center text-sm text-slate-500">No attendance records for this subject yet.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    <section className="space-y-4">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-primary-300">Per-date ledger</p>
                            <h3 className="mt-2 text-xl font-black text-white">Each conducted class date</h3>
                        </div>

                        {recordsDetail?.sessions?.map((session) => {
                            const present = recordsDetail.students.filter((student) =>
                                student.records.find((record) => record.sessionId === session.sessionId)?.status === 'present'
                            ).length;
                            const late = recordsDetail.students.filter((student) =>
                                student.records.find((record) => record.sessionId === session.sessionId)?.status === 'late'
                            ).length;
                            const absent = recordsDetail.students.filter((student) =>
                                student.records.find((record) => record.sessionId === session.sessionId)?.status === 'absent'
                            ).length;

                            return (
                                <article key={session.sessionId} className="glass p-5">
                                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                                        <div>
                                            <p className="text-lg font-bold text-white">{formatSessionDate(session.sessionDate)}</p>
                                            <p className="text-sm text-slate-400">{session.startTime}-{session.endTime} • {session.roomName || 'Subject session'}</p>
                                        </div>
                                        <div className="flex flex-wrap gap-2 text-xs">
                                            <span className="rounded-full bg-green-500/10 px-3 py-1 font-semibold text-green-300">Present {present}</span>
                                            <span className="rounded-full bg-amber-500/10 px-3 py-1 font-semibold text-amber-300">Late {late}</span>
                                            <span className="rounded-full bg-red-500/10 px-3 py-1 font-semibold text-red-300">Absent {absent}</span>
                                        </div>
                                    </div>

                                    <div className="mt-4 grid gap-3 md:grid-cols-2">
                                        {recordsDetail.students.map((student) => {
                                            const record = student.records.find((item) => item.sessionId === session.sessionId);
                                            return (
                                                <div key={`${session.sessionId}-${student.rollNumber}`} className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-950/45 px-4 py-3">
                                                    <div>
                                                        <p className="font-semibold text-white">{student.studentName}</p>
                                                        <p className="text-xs text-slate-400">{student.rollNumber}</p>
                                                    </div>
                                                    <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] ${record?.status === 'present' ? 'bg-green-500/10 text-green-300' : record?.status === 'late' ? 'bg-amber-500/10 text-amber-300' : 'bg-red-500/10 text-red-300'}`}>
                                                        {record?.status || 'absent'}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </article>
                            );
                        })}

                        {!recordsDetail?.sessions?.length && (
                            <div className="glass px-5 py-10 text-center text-sm text-slate-500">
                                No completed sessions for this subject yet.
                            </div>
                        )}
                    </section>
                </div>
            )}

            {tab === 'sessions' && (
                <div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
                    <section className="space-y-5">
                        <div className="glass p-5 sm:p-6">
                            <div className="mb-5">
                                <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-primary-300">Create session</p>
                                <h3 className="mt-2 text-2xl font-black text-white">Launch a subject class</h3>
                            </div>

                            <form onSubmit={handleStartSession} className="space-y-5">
                                <select
                                    className="field-input appearance-none"
                                    value={sessionForm.subjectId}
                                    onChange={(e) => handleSessionSubjectChange(e.target.value)}
                                    required
                                >
                                    <option value="">Select subject</option>
                                    {subjects.map((subject) => (
                                        <option key={subject._id} value={subject._id}>
                                            {subject.subjectName} • {subject.semester} • {subject.section}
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

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Refresh interval (sec)</label>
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

                                <button type="submit" className="btn-primary flex w-full items-center justify-center gap-2">
                                    <Play size={16} />
                                    Start Session
                                </button>
                            </form>
                        </div>

                        <div className="glass p-5 sm:p-6">
                            <div className="mb-4 flex items-center justify-between">
                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-primary-300">Live sessions</p>
                                    <h3 className="mt-2 text-xl font-black text-white">Current teacher sessions</h3>
                                </div>
                            </div>
                            <div className="space-y-3">
                                {activeSessions.map((session) => (
                                    <button
                                        key={session._id}
                                        onClick={() => setActiveSessionId(session._id)}
                                        className={`w-full rounded-2xl border p-4 text-left transition-colors ${activeSession?._id === session._id ? 'border-primary-400/50 bg-primary-500/10' : 'border-slate-800 bg-slate-950/45'}`}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <p className="font-bold text-white">{session.subjectName}</p>
                                                <p className="text-xs text-slate-400">{session.subjectCode || 'No code'} • {session.semester} • {session.section}</p>
                                            </div>
                                            <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] ${session.isActive ? 'bg-green-500/10 text-green-300' : 'bg-slate-800 text-slate-300'}`}>
                                                {session.isActive ? 'Live' : 'Closed'}
                                            </span>
                                        </div>
                                        <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-400">
                                            <span>{session.roomName}</span>
                                            <span>{session.startTime}-{session.endTime}</span>
                                            <span>{formatSessionDate(session.sessionDate)}</span>
                                        </div>
                                    </button>
                                ))}

                                {!activeSessions.length && (
                                    <div className="rounded-2xl border border-slate-800 bg-slate-950/45 px-5 py-10 text-center text-sm text-slate-500">
                                        No sessions created yet.
                                    </div>
                                )}
                            </div>
                        </div>
                    </section>

                    <section className="space-y-5">
                        <div className="glass p-5 sm:p-6">
                            <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-primary-300">QR presentation</p>
                                    <h3 className="mt-2 text-2xl font-black text-white">{activeSession ? activeSession.subjectName : 'Select a session'}</h3>
                                    <p className="mt-2 text-sm text-slate-400">
                                        {activeSession
                                            ? `${activeSession.semester} • ${activeSession.section} • ${activeSession.startTime}-${activeSession.endTime}`
                                            : 'Pick a live session to show the teacher QR and watch student scans.'}
                                    </p>
                                </div>

                                {activeSession && (
                                    <div className="flex flex-wrap gap-2 text-xs">
                                        <span className="rounded-full border border-slate-700 bg-slate-950/70 px-3 py-2 font-semibold text-slate-300">
                                            Ends in {timeLeft || '--'}
                                        </span>
                                        <span className="rounded-full border border-slate-700 bg-slate-950/70 px-3 py-2 font-semibold text-slate-300">
                                            {activeSession.roomName}
                                        </span>
                                    </div>
                                )}
                            </div>

                            {activeSession ? (
                                <div className="space-y-5">
                                    <FlickeringQR sessionId={activeSession._id} refreshIntervalSeconds={activeSession.refreshIntervalSeconds || 5} />

                                    <div className="flex flex-col gap-3 sm:flex-row">
                                        <button
                                            onClick={handleEndSession}
                                            className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-red-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-red-700"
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
                                <div className="rounded-2xl border border-slate-800 bg-slate-950/45 px-5 py-10 text-center text-sm text-slate-500">
                                    No active session selected.
                                </div>
                            )}
                        </div>

                        <div className="glass overflow-hidden">
                            <div className="border-b border-slate-800 px-5 py-4">
                                <h3 className="text-lg font-bold text-white">Live attendees</h3>
                                <p className="mt-1 text-sm text-slate-400">{attendees.length} students recorded so far.</p>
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
                    </section>
                </div>
            )}
        </div>
    );
};

export default FacultyDashboard;
