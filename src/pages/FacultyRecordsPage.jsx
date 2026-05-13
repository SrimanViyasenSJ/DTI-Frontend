import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { GraduationCap, Layers3 } from 'lucide-react';
import { API_BASE_URL } from '../utils/api';

const formatSessionDate = (value) =>
    new Date(value).toLocaleDateString([], {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });

const FacultyRecordsPage = () => {
    const [subjects, setSubjects] = useState([]);
    const [selectedSubjectId, setSelectedSubjectId] = useState('');
    const [summary, setSummary] = useState(null);
    const [detail, setDetail] = useState(null);

    useEffect(() => {
        fetchSubjects();
    }, []);

    useEffect(() => {
        if (!subjects.length) {
            setSelectedSubjectId('');
            return;
        }

        if (!selectedSubjectId || !subjects.some((subject) => subject._id === selectedSubjectId)) {
            setSelectedSubjectId(subjects[0]._id);
        }
    }, [subjects, selectedSubjectId]);

    useEffect(() => {
        if (!selectedSubjectId) return;
        fetchAttendanceRecords(selectedSubjectId);
    }, [selectedSubjectId]);

    const fetchSubjects = async () => {
        try {
            const res = await axios.get(`${API_BASE_URL}/api/subjects`, {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });
            setSubjects(res.data);
        } catch (err) {
            console.error('Subject fetch error:', err);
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
            setSummary(summaryRes.data);
            setDetail(detailRes.data);
        } catch (err) {
            console.error('Attendance records fetch error:', err);
            setSummary(null);
            setDetail(null);
        }
    };

    return (
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
            <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.18),_transparent_30%),linear-gradient(135deg,_rgba(15,23,42,0.94),_rgba(2,6,23,0.98))] p-6 shadow-[0_30px_90px_rgba(2,6,23,0.5)] sm:p-8">
                <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-sky-400/10 blur-3xl" />
                <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                    <div className="max-w-3xl space-y-3">
                        <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-sky-300">Faculty • Records</p>
                        <h2 className="text-4xl font-black leading-tight text-white">A clean subject-by-subject attendance ledger.</h2>
                        <p className="text-sm leading-7 text-slate-300 sm:text-base">
                            Select one subject and review both the student summary and the full per-date class record without the session controls crowding this page.
                        </p>
                    </div>
                    <div className="w-full max-w-sm">
                        <select
                            className="field-input"
                            value={selectedSubjectId}
                            onChange={(e) => setSelectedSubjectId(e.target.value)}
                        >
                            {subjects.map((subject) => (
                                <option key={subject._id} value={subject._id}>
                                    {subject.subjectName} • {subject.semester} • {subject.section}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </section>

            <section className="grid gap-4 md:grid-cols-4">
                <div className="glass p-5">
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Conducted classes</p>
                    <p className="mt-3 text-3xl font-black text-white">{summary?.totalConducted || 0}</p>
                </div>
                <div className="glass p-5">
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Roster size</p>
                    <p className="mt-3 text-3xl font-black text-white">{summary?.summary?.length || 0}</p>
                </div>
                <div className="glass p-5">
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Linked students</p>
                    <p className="mt-3 text-3xl font-black text-white">{summary?.summary?.filter((item) => item.linked).length || 0}</p>
                </div>
                <div className="glass p-5">
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Pending links</p>
                    <p className="mt-3 text-3xl font-black text-white">{summary?.summary?.filter((item) => !item.linked).length || 0}</p>
                </div>
            </section>

            <section className="glass overflow-hidden">
                <div className="border-b border-slate-800 px-5 py-4">
                    <div className="flex items-center gap-3">
                        <div className="rounded-2xl bg-primary-500/12 p-3 text-primary-300">
                            <GraduationCap size={18} />
                        </div>
                        <div>
                            <h3 className="text-xl font-black text-white">Student summary</h3>
                            <p className="text-sm text-slate-400">Percentages and present/late/absent counts for the selected subject.</p>
                        </div>
                    </div>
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
                            {summary?.summary?.map((item) => (
                                <tr key={item.rollNumber}>
                                    <td className="px-5 py-4 font-medium text-white">{item.studentName}</td>
                                    <td className="px-5 py-4 text-slate-400">{item.rollNumber}</td>
                                    <td className="px-5 py-4 text-green-300">{item.presentCount}</td>
                                    <td className="px-5 py-4 text-amber-300">{item.lateCount}</td>
                                    <td className="px-5 py-4 text-red-300">{item.absentCount}</td>
                                    <td className="px-5 py-4 font-semibold text-white">{item.percentage}%</td>
                                </tr>
                            ))}
                            {!summary?.summary?.length && (
                                <tr>
                                    <td colSpan="6" className="px-5 py-10 text-center text-sm text-slate-500">No attendance records for this subject yet.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>

            <section className="space-y-4">
                <div className="flex items-center gap-3">
                    <div className="rounded-2xl bg-cyan-500/12 p-3 text-cyan-300">
                        <Layers3 size={18} />
                    </div>
                    <div>
                        <h3 className="text-2xl font-black text-white">Per-date ledger</h3>
                        <p className="text-sm text-slate-400">Each class date clearly shows present, late, and absent outcomes.</p>
                    </div>
                </div>

                {detail?.sessions?.map((session) => {
                    const present = detail.students.filter((student) =>
                        student.records.find((record) => record.sessionId === session.sessionId)?.status === 'present'
                    ).length;
                    const late = detail.students.filter((student) =>
                        student.records.find((record) => record.sessionId === session.sessionId)?.status === 'late'
                    ).length;
                    const absent = detail.students.filter((student) =>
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
                                {detail.students.map((student) => {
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

                {!detail?.sessions?.length && (
                    <div className="glass px-5 py-10 text-center text-sm text-slate-500">
                        No completed sessions for this subject yet.
                    </div>
                )}
            </section>
        </div>
    );
};

export default FacultyRecordsPage;
