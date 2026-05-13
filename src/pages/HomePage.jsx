import React from 'react';
import { NavLink } from 'react-router-dom';
import {
    BellRing,
    BookOpen,
    CalendarClock,
    Compass,
    GraduationCap,
    Radio,
    ScanLine,
    Sparkles,
    Users
} from 'lucide-react';

const facultyCards = [
    {
        to: '/faculty/subjects',
        title: 'Subjects',
        body: 'Create a subject once, upload the enrolled roster, and keep each semester-section organized.',
        icon: BookOpen
    },
    {
        to: '/faculty/records',
        title: 'Attendance Records',
        body: 'Review percentages, per-date ledgers, and each student status for every subject you teach.',
        icon: GraduationCap
    },
    {
        to: '/faculty/sessions',
        title: 'Sessions',
        body: 'Launch a live class, show the QR, and monitor who is marking attendance right now.',
        icon: Radio
    }
];

const studentCards = [
    {
        to: '/student/scan',
        title: 'Scan Attendance',
        body: 'See live nearby sessions, open the scanner fast, and mark attendance from one focused page.',
        icon: ScanLine
    },
    {
        to: '/student/records',
        title: 'Attendance Records',
        body: 'Filter by semester and section, then drill into each subject and every class date.',
        icon: BookOpen
    }
];

const updates = [
    'Subject-based attendance is now organized by semester and section.',
    'Faculty rosters link automatically when student roll numbers match registered accounts.',
    'Ended sessions auto-finalize so absentees are recorded even if the teacher forgets to close class.'
];

const HomePage = () => {
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    const cards = user?.role === 'teacher' ? facultyCards : studentCards;

    return (
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
            <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[radial-gradient(circle_at_top_left,_rgba(56,189,248,0.22),_transparent_30%),linear-gradient(135deg,_rgba(15,23,42,0.92),_rgba(2,6,23,0.98))] p-6 shadow-[0_30px_100px_rgba(2,6,23,0.55)] sm:p-8">
                <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-cyan-400/20 blur-3xl" />
                <div className="absolute bottom-0 left-10 h-24 w-24 rounded-full bg-emerald-400/10 blur-3xl" />
                <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                    <div className="max-w-3xl space-y-4">
                        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-400/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.28em] text-cyan-200">
                            <Sparkles size={14} />
                            News And Updates
                        </div>
                        <div className="space-y-3">
                            <h2 className="text-4xl font-black leading-tight text-white sm:text-5xl">
                                One calm place to start every attendance day.
                            </h2>
                            <p className="max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">
                                Check updates, then jump into the page you need. Each workflow now lives on its own screen so scanning, records, and subject management stay clean and focused.
                            </p>
                        </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                            <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Role</p>
                            <p className="mt-3 text-lg font-bold text-white">{user?.role === 'teacher' ? 'Faculty' : 'Student'}</p>
                        </div>
                        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                            <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Focus</p>
                            <p className="mt-3 text-lg font-bold text-white">{user?.role === 'teacher' ? 'Subjects + Sessions' : 'Scan + Records'}</p>
                        </div>
                        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                            <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Status</p>
                            <p className="mt-3 text-lg font-bold text-white">Ready</p>
                        </div>
                    </div>
                </div>
            </section>

            <section className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
                <div className="glass p-5 sm:p-6">
                    <div className="mb-5 flex items-center gap-3">
                        <div className="rounded-2xl bg-amber-500/12 p-3 text-amber-300">
                            <BellRing size={20} />
                        </div>
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-amber-300">Latest</p>
                            <h3 className="mt-1 text-2xl font-black text-white">What changed recently</h3>
                        </div>
                    </div>

                    <div className="space-y-3">
                        {updates.map((item) => (
                            <div key={item} className="rounded-2xl border border-slate-800 bg-slate-950/50 px-4 py-4 text-sm leading-6 text-slate-300">
                                {item}
                            </div>
                        ))}
                    </div>

                    <div className="mt-5 rounded-2xl border border-cyan-500/15 bg-cyan-500/5 p-4 text-sm text-slate-300">
                        Use the cards on the right to move into a dedicated page. Hover highlights the destination, and clicking opens that full workspace.
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="flex items-center gap-3">
                        <div className="rounded-2xl bg-emerald-500/12 p-3 text-emerald-300">
                            <Compass size={20} />
                        </div>
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-emerald-300">Navigate</p>
                            <h3 className="mt-1 text-2xl font-black text-white">Open a workspace</h3>
                        </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                        {cards.map(({ to, title, body, icon: Icon }) => (
                            <NavLink
                                key={to}
                                to={to}
                                className="group flex min-h-[220px] flex-col justify-between rounded-[1.8rem] border border-slate-800 bg-[linear-gradient(180deg,_rgba(15,23,42,0.92),_rgba(2,6,23,0.98))] p-5 transition-all duration-200 hover:-translate-y-1 hover:border-cyan-400/40 hover:shadow-[0_24px_60px_rgba(14,165,233,0.18)]"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="rounded-2xl bg-white/5 p-3 text-cyan-200 transition-colors group-hover:bg-cyan-400/10 group-hover:text-cyan-100">
                                        <Icon size={22} />
                                    </div>
                                    <div className="rounded-full border border-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.24em] text-slate-400 transition-colors group-hover:border-cyan-400/30 group-hover:text-cyan-200">
                                        Open
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <h4 className="text-2xl font-black text-white">{title}</h4>
                                    <p className="text-sm leading-7 text-slate-300">{body}</p>
                                </div>
                            </NavLink>
                        ))}
                    </div>
                </div>
            </section>

            <section className="grid gap-4 md:grid-cols-3">
                <div className="glass p-5">
                    <div className="flex items-center gap-3">
                        <div className="rounded-2xl bg-primary-500/12 p-3 text-primary-300">
                            <Users size={20} />
                        </div>
                        <div>
                            <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Roster Sync</p>
                            <p className="mt-2 font-semibold text-white">Roll number linking keeps subject visibility automatic.</p>
                        </div>
                    </div>
                </div>
                <div className="glass p-5">
                    <div className="flex items-center gap-3">
                        <div className="rounded-2xl bg-rose-500/12 p-3 text-rose-300">
                            <CalendarClock size={20} />
                        </div>
                        <div>
                            <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Session Finalization</p>
                            <p className="mt-2 font-semibold text-white">Absent students are recorded when ended sessions are finalized.</p>
                        </div>
                    </div>
                </div>
                <div className="glass p-5">
                    <div className="flex items-center gap-3">
                        <div className="rounded-2xl bg-violet-500/12 p-3 text-violet-300">
                            <Radio size={20} />
                        </div>
                        <div>
                            <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Live QR</p>
                            <p className="mt-2 font-semibold text-white">Sessions stay isolated on their own page so the teacher QR remains uncluttered.</p>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default HomePage;
