import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { BookOpen, Trash2, Upload, Users } from 'lucide-react';
import { API_BASE_URL } from '../utils/api';

const isCsvFile = (file) => {
    if (!file) {
        return false;
    }

    return file.name.toLowerCase().endsWith('.csv') || file.type === 'text/csv';
};

const getRequestErrorMessage = (err, fallbackMessage) => {
    if (err.response?.data?.msg) {
        return err.response.data.msg;
    }

    if (err.response?.status === 401) {
        return 'Your login session has expired. Please sign in again.';
    }

    if (err.response?.status === 403) {
        return 'This account does not have faculty access for subjects.';
    }

    if (err.code === 'ERR_NETWORK') {
        return 'Cannot reach the backend. Make sure the backend server is running on port 5000.';
    }

    return fallbackMessage;
};

const FacultySubjectsPage = () => {
    const [subjects, setSubjects] = useState([]);
    const [selectedSubjectId, setSelectedSubjectId] = useState('');
    const [roster, setRoster] = useState([]);
    const [rosterFile, setRosterFile] = useState(null);
    const [status, setStatus] = useState({ type: '', msg: '' });
    const [subjectForm, setSubjectForm] = useState({
        subjectName: '',
        subjectCode: '',
        semester: 'Semester 1',
        section: 'CSE-A'
    });

    useEffect(() => {
        fetchSubjects();
    }, []);

    useEffect(() => {
        if (!subjects.length) {
            setSelectedSubjectId('');
            setRoster([]);
            return;
        }

        if (!selectedSubjectId || !subjects.some((subject) => subject._id === selectedSubjectId)) {
            setSelectedSubjectId(subjects[0]._id);
        }
    }, [subjects, selectedSubjectId]);

    useEffect(() => {
        if (!selectedSubjectId) return;
        fetchRoster(selectedSubjectId);
    }, [selectedSubjectId]);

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

    const handleCreateSubject = async (event) => {
        event.preventDefault();

        try {
            const subjectRes = await axios.post(`${API_BASE_URL}/api/subjects`, subjectForm, {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });

            let nextStatus = { type: 'success', msg: 'Subject created successfully' };

            if (rosterFile) {
                if (!isCsvFile(rosterFile)) {
                    nextStatus = {
                        type: 'success',
                        msg: 'Subject created successfully. Roster was not uploaded because only .csv files are supported right now.'
                    };
                } else {
                    try {
                        const csvText = await rosterFile.text();
                        await axios.post(`${API_BASE_URL}/api/subjects/${subjectRes.data._id}/roster`, {
                            csvText
                        }, {
                            headers: { 'x-auth-token': localStorage.getItem('token') }
                        });
                        nextStatus = { type: 'success', msg: 'Subject created and roster uploaded successfully' };
                    } catch (rosterErr) {
                        nextStatus = {
                            type: 'success',
                            msg: `Subject created successfully. Roster upload failed: ${rosterErr.response?.data?.msg || 'Please upload a CSV with name and rollNumber columns.'}`
                        };
                    }
                }
            }

            setStatus(nextStatus);
            setSubjectForm({
                subjectName: '',
                subjectCode: '',
                semester: 'Semester 1',
                section: 'CSE-A'
            });
            setRosterFile(null);
            await fetchSubjects();
            setSelectedSubjectId(subjectRes.data._id);
        } catch (err) {
            setStatus({ type: 'error', msg: getRequestErrorMessage(err, 'Unable to create subject') });
        }
    };

    const handleReplaceRoster = async () => {
        if (!selectedSubjectId || !rosterFile) return;

        try {
            if (!isCsvFile(rosterFile)) {
                setStatus({ type: 'error', msg: 'Only .csv roster files are supported right now. Save the sheet as CSV and upload that file.' });
                return;
            }

            const csvText = await rosterFile.text();
            await axios.post(`${API_BASE_URL}/api/subjects/${selectedSubjectId}/roster`, {
                csvText
            }, {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });
            setStatus({ type: 'success', msg: 'Roster uploaded successfully' });
            setRosterFile(null);
            await fetchRoster(selectedSubjectId);
            await fetchSubjects();
        } catch (err) {
            setStatus({ type: 'error', msg: getRequestErrorMessage(err, 'Unable to upload roster') });
        }
    };

    const handleDeleteSubject = async (subject) => {
        const ok = window.confirm(`Remove ${subject.subjectName}? This deletes its roster, sessions, and attendance records.`);
        if (!ok) return;

        try {
            await axios.delete(`${API_BASE_URL}/api/subjects/${subject._id}`, {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });
            setStatus({ type: 'success', msg: 'Subject removed successfully' });
            await fetchSubjects();
        } catch (err) {
            setStatus({ type: 'error', msg: getRequestErrorMessage(err, 'Unable to remove subject') });
        }
    };

    return (
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
            <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[radial-gradient(circle_at_top_left,_rgba(34,197,94,0.16),_transparent_32%),linear-gradient(135deg,_rgba(15,23,42,0.94),_rgba(2,6,23,0.98))] p-6 shadow-[0_30px_90px_rgba(2,6,23,0.5)] sm:p-8">
                <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-emerald-400/10 blur-3xl" />
                <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                    <div className="max-w-3xl space-y-3">
                        <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-emerald-300">Faculty • Subjects</p>
                        <h2 className="text-4xl font-black leading-tight text-white">Create subjects without the extra setup noise.</h2>
                        <p className="text-sm leading-7 text-slate-300 sm:text-base">
                            Add the subject, subject code, semester, section, and roster. Classroom, time, and geofence now stay in the dedicated session page so enrollment stays fast and clean.
                        </p>
                    </div>
                    <div className="rounded-[1.6rem] border border-white/10 bg-white/5 px-5 py-4">
                        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Active subjects</p>
                        <p className="mt-3 text-4xl font-black text-white">{subjects.length}</p>
                    </div>
                </div>
            </section>

            {status.msg && (
                <div className={`rounded-2xl border px-4 py-3 text-sm font-medium ${status.type === 'success' ? 'border-green-500/20 bg-green-500/10 text-green-300' : 'border-red-500/20 bg-red-500/10 text-red-300'}`}>
                    {status.msg}
                </div>
            )}

            <div className="grid gap-6 xl:grid-cols-[1fr_0.95fr]">
                <section className="glass p-5 sm:p-6">
                    <div className="mb-6 flex items-center gap-3">
                        <div className="rounded-2xl bg-emerald-500/12 p-3 text-emerald-300">
                            <BookOpen size={20} />
                        </div>
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-emerald-300">Create subject</p>
                            <h3 className="mt-1 text-2xl font-black text-white">Just subject and enrollment</h3>
                        </div>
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
                                placeholder="Subject code"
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

                        <div className="rounded-[1.6rem] border border-slate-800 bg-slate-950/45 p-5">
                            <div className="flex items-start gap-3">
                                <div className="rounded-2xl bg-primary-500/12 p-3 text-primary-300">
                                    <Upload size={18} />
                                </div>
                                <div className="space-y-2">
                                    <p className="text-sm font-semibold text-white">Enrollment CSV</p>
                                    <p className="text-xs leading-6 text-slate-400">
                                        Upload a `.csv` file with two columns: `name,rollNumber`. If you prepared the sheet in Excel, export it as CSV before uploading.
                                    </p>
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

                <section className="space-y-6">
                    <div className="glass p-5 sm:p-6">
                        <div className="mb-5 flex items-center gap-3">
                            <div className="rounded-2xl bg-cyan-500/12 p-3 text-cyan-300">
                                <Users size={20} />
                            </div>
                            <div>
                                <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-cyan-300">Catalog</p>
                                <h3 className="mt-1 text-2xl font-black text-white">Your subject list</h3>
                            </div>
                        </div>

                        <div className="space-y-3">
                            {subjects.map((subject) => (
                                <article
                                    key={subject._id}
                                    className={`rounded-[1.6rem] border p-4 transition-all ${selectedSubjectId === subject._id ? 'border-cyan-400/40 bg-cyan-500/10 shadow-[0_18px_50px_rgba(6,182,212,0.12)]' : 'border-slate-800 bg-slate-950/45 hover:border-cyan-500/25'}`}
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
                                            <span className="rounded-full border border-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.24em] text-slate-300">
                                                {subject.rosterCount} enrolled
                                            </span>
                                        </div>
                                    </button>
                                    <button
                                        onClick={() => handleDeleteSubject(subject)}
                                        className="mt-4 inline-flex items-center gap-2 rounded-full border border-red-900/40 px-3 py-2 text-xs font-semibold text-red-300 transition-colors hover:bg-red-950/30"
                                    >
                                        <Trash2 size={14} />
                                        Remove
                                    </button>
                                </article>
                            ))}

                            {!subjects.length && (
                                <div className="rounded-[1.6rem] border border-slate-800 bg-slate-950/45 px-5 py-10 text-center text-sm text-slate-500">
                                    No subjects created yet.
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="glass p-5 sm:p-6">
                        <div className="mb-5 flex items-center justify-between gap-3">
                            <div>
                                <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-primary-300">Roster</p>
                                <h3 className="mt-1 text-2xl font-black text-white">Enrolled students</h3>
                            </div>
                            <button
                                onClick={handleReplaceRoster}
                                disabled={!selectedSubjectId || !rosterFile}
                                className={`rounded-full px-4 py-2 text-xs font-bold uppercase tracking-[0.24em] ${selectedSubjectId && rosterFile ? 'bg-primary-500/15 text-primary-200' : 'bg-slate-900/60 text-slate-500'}`}
                            >
                                Replace roster
                            </button>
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
                                    No roster uploaded for the selected subject yet.
                                </div>
                            )}
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
};

export default FacultySubjectsPage;
