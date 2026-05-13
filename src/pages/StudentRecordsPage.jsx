import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { BookOpen, Layers3 } from 'lucide-react';
import { API_BASE_URL } from '../utils/api';

const formatSessionDate = (timestamp) => new Date(timestamp).toLocaleString([], {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
});

const StudentRecordsPage = () => {
    const [filters, setFilters] = useState([]);
    const [selectedFilter, setSelectedFilter] = useState({ semester: '', section: '' });
    const [subjects, setSubjects] = useState([]);
    const [selectedSubjectId, setSelectedSubjectId] = useState('');
    const [subjectDetail, setSubjectDetail] = useState(null);

    useEffect(() => {
        fetchFilters();
    }, []);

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

    return (
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
            <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[radial-gradient(circle_at_top_left,_rgba(45,212,191,0.18),_transparent_30%),linear-gradient(135deg,_rgba(15,23,42,0.94),_rgba(2,6,23,0.98))] p-6 shadow-[0_30px_90px_rgba(2,6,23,0.5)] sm:p-8">
                <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-teal-400/10 blur-3xl" />
                <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                    <div className="max-w-3xl space-y-3">
                        <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-teal-300">Student • Attendance Records</p>
                        <h2 className="text-4xl font-black leading-tight text-white">Every subject record, split by semester and section.</h2>
                        <p className="text-sm leading-7 text-slate-300 sm:text-base">
                            This page is only for your history: subject percentages on the left, then a clean per-date attendance trail when you open a subject.
                        </p>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <select
                            className="field-input min-w-[170px]"
                            value={selectedFilter.semester}
                            onChange={(e) => setSelectedFilter((current) => ({ ...current, semester: e.target.value }))}
                        >
                            {Array.from(new Set(filters.map((item) => item.semester))).map((semester) => (
                                <option key={semester} value={semester}>{semester}</option>
                            ))}
                        </select>
                        <select
                            className="field-input min-w-[170px]"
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

            <section className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
                <div className="space-y-4">
                    <div className="flex items-center gap-3">
                        <div className="rounded-2xl bg-primary-500/12 p-3 text-primary-300">
                            <BookOpen size={18} />
                        </div>
                        <div>
                            <h3 className="text-2xl font-black text-white">Subject overview</h3>
                            <p className="text-sm text-slate-400">Each card shows the attendance percentage and counts for one subject.</p>
                        </div>
                    </div>

                    {subjects.map((subject) => (
                        <button
                            key={subject._id}
                            onClick={() => setSelectedSubjectId(subject._id)}
                            className={`glass w-full p-5 text-left transition-all ${selectedSubjectId === subject._id ? 'border-teal-400/40 bg-teal-500/10 shadow-[0_18px_50px_rgba(20,184,166,0.12)]' : 'hover:border-teal-500/25'}`}
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <p className="text-lg font-bold text-white">{subject.subjectName}</p>
                                    <p className="text-xs text-slate-400">
                                        {subject.subjectCode || 'No code'} • {subject.semester} • {subject.section}
                                    </p>
                                </div>
                                <span className="rounded-full bg-teal-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-teal-200">
                                    {subject.percentage}%
                                </span>
                            </div>

                            <div className="mt-4 grid gap-3 sm:grid-cols-4 text-sm">
                                <div className="rounded-2xl border border-slate-800 bg-slate-950/45 px-4 py-3">
                                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Present</p>
                                    <p className="mt-2 font-bold text-green-300">{subject.presentCount}</p>
                                </div>
                                <div className="rounded-2xl border border-slate-800 bg-slate-950/45 px-4 py-3">
                                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Late</p>
                                    <p className="mt-2 font-bold text-amber-300">{subject.lateCount}</p>
                                </div>
                                <div className="rounded-2xl border border-slate-800 bg-slate-950/45 px-4 py-3">
                                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Absent</p>
                                    <p className="mt-2 font-bold text-red-300">{subject.absentCount}</p>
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
                    <div className="mb-5 flex items-center gap-3">
                        <div className="rounded-2xl bg-cyan-500/12 p-3 text-cyan-300">
                            <Layers3 size={18} />
                        </div>
                        <div>
                            <h3 className="text-2xl font-black text-white">{subjectDetail?.subject?.subjectName || 'Select a subject'}</h3>
                            <p className="text-sm text-slate-400">Every completed class date is marked as present, late, or absent.</p>
                        </div>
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
    );
};

export default StudentRecordsPage;
