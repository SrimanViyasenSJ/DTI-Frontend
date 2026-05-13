import React from 'react';
import { Navigate, NavLink, Outlet } from 'react-router-dom';
import { Home, LogOut, ShieldCheck } from 'lucide-react';

const Layout = () => {
    const user = JSON.parse(localStorage.getItem('user'));

    if (!user) return <Navigate to="/login" />;

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.reload();
    };

    const navItems = user?.role === 'teacher'
        ? [
            { to: '/', label: 'Home', icon: Home },
            { to: '/faculty/subjects', label: 'Subjects' },
            { to: '/faculty/records', label: 'Records' },
            { to: '/faculty/sessions', label: 'Sessions' }
        ]
        : [
            { to: '/', label: 'Home', icon: Home },
            { to: '/student/scan', label: 'Scan' },
            { to: '/student/records', label: 'Records' }
        ];

    return (
        <div className="app-shell text-slate-100">
            <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-4">
                <nav className="glass sticky top-3 z-50 px-4 py-4 sm:px-6">
                    <div className="flex flex-col gap-4">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-start gap-3">
                                <div className="rounded-2xl bg-primary-500/15 p-3 text-primary-300">
                                    <ShieldCheck size={20} />
                                </div>
                                <div>
                                    <p className="text-[11px] font-bold uppercase tracking-[0.32em] text-primary-300/80">
                                        Mobile Attendance
                                    </p>
                                    <h1 className="text-2xl font-black tracking-tight text-white">
                                        SmartAttendance
                                    </h1>
                                </div>
                            </div>

                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                                <div className="rounded-2xl border border-slate-800 bg-slate-950/55 px-4 py-2.5">
                                    <p className="text-xs uppercase tracking-[0.24em] text-slate-500">
                                        Signed in
                                    </p>
                                    <p className="text-sm font-semibold text-slate-100">
                                        {user.name}
                                    </p>
                                    <p className="text-xs text-slate-400">
                                        {user.role}
                                    </p>
                                </div>
                                <button
                                    onClick={logout}
                                    className="flex items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-sm font-semibold text-slate-200 transition-colors hover:border-primary-500/40 hover:text-white"
                                >
                                    <LogOut size={16} />
                                    Logout
                                </button>
                            </div>
                        </div>

                        <div className="flex gap-3 overflow-x-auto pb-1">
                            {navItems.map(({ to, label, icon: Icon }) => (
                                <NavLink
                                    key={to}
                                    to={to}
                                    className={({ isActive }) =>
                                        `inline-flex min-w-fit items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold transition-colors ${isActive
                                            ? 'border-primary-400 bg-primary-500/15 text-white'
                                            : 'border-slate-800 bg-slate-950/45 text-slate-300 hover:border-primary-500/30 hover:text-white'}`
                                    }
                                >
                                    {Icon ? <Icon size={15} /> : null}
                                    {label}
                                </NavLink>
                            ))}
                        </div>
                    </div>
                </nav>

                <main className="flex-1 pb-2">
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default Layout;
