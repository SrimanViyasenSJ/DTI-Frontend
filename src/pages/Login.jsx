import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowRight, GraduationCap, Lock, Mail, User as UserIcon } from 'lucide-react';
import { API_BASE_URL } from '../utils/api';

const Login = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [formData, setFormData] = useState({
        name: '', email: '', password: '', role: 'student', rollNumber: ''
    });
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
        try {
            const res = await axios.post(`${API_BASE_URL}${endpoint}`, formData);
            localStorage.setItem('token', res.data.token);
            localStorage.setItem('user', JSON.stringify(res.data.user));
            navigate('/');
        } catch (err) {
            setError(err.response?.data?.msg || `Could not reach backend at ${API_BASE_URL}`);
        }
    };

    return (
        <div className="app-shell flex items-center justify-center">
            <div className="mx-auto grid w-full max-w-5xl gap-5 lg:grid-cols-[1.05fr_0.95fr]">
                <section className="mobile-panel relative overflow-hidden p-6 sm:p-8 lg:p-10">
                    <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-primary-500/15 blur-3xl" />
                    <div className="relative z-10 flex h-full flex-col justify-between gap-10">
                        <div className="space-y-5">
                            <div className="inline-flex rounded-full border border-primary-400/25 bg-primary-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.28em] text-primary-200">
                                Built for phone check-ins
                            </div>
                            <div className="space-y-4">
                                <h1 className="text-4xl font-black leading-tight text-white sm:text-5xl">
                                    Attendance that feels native on mobile.
                                </h1>
                                <p className="max-w-xl text-sm leading-7 text-slate-300 sm:text-base">
                                    Sign in, verify your location, and scan class QR codes from one touch-friendly screen. Teachers can launch sessions and watch attendance live without leaving the app.
                                </p>
                            </div>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-3">
                            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                                <p className="text-2xl font-black text-white">1</p>
                                <p className="mt-2 text-sm text-slate-300">Open the app and sign in from any phone.</p>
                            </div>
                            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                                <p className="text-2xl font-black text-white">2</p>
                                <p className="mt-2 text-sm text-slate-300">Allow camera and location when prompted.</p>
                            </div>
                            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                                <p className="text-2xl font-black text-white">3</p>
                                <p className="mt-2 text-sm text-slate-300">Scan the teacher QR to mark attendance instantly.</p>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="glass p-5 sm:p-7">
                    <div className="mb-6 space-y-2">
                        <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-primary-300">
                            SmartAttendance
                        </p>
                        <h2 className="text-3xl font-black text-white">
                            {isLogin ? 'Welcome back' : 'Create your account'}
                        </h2>
                        <p className="text-sm leading-6 text-slate-400">
                            {isLogin
                                ? 'Jump straight into your next classroom session.'
                                : 'Set up access for students and teachers in the same app.'}
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {!isLogin && (
                            <div className="relative">
                                <UserIcon className="absolute left-4 top-4 h-5 w-5 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="Full Name"
                                    className="field-input pl-11"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    required
                                />
                            </div>
                        )}

                        <div className="relative">
                            <Mail className="absolute left-4 top-4 h-5 w-5 text-slate-400" />
                            <input
                                type="email"
                                placeholder="Email Address"
                                className="field-input pl-11"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                required
                            />
                        </div>

                        <div className="relative">
                            <Lock className="absolute left-4 top-4 h-5 w-5 text-slate-400" />
                            <input
                                type="password"
                                placeholder="Password"
                                className="field-input pl-11"
                                value={formData.password}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                required
                            />
                        </div>

                        {!isLogin && (
                            <>
                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setFormData({ ...formData, role: 'student' })}
                                        className={`rounded-2xl border px-4 py-3 text-sm font-semibold transition-all ${formData.role === 'student' ? 'border-primary-400 bg-primary-500/15 text-white shadow-[0_16px_35px_rgba(14,165,233,0.18)]' : 'border-slate-700 bg-slate-900/60 text-slate-400'}`}
                                    >
                                        Student
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setFormData({ ...formData, role: 'teacher' })}
                                        className={`rounded-2xl border px-4 py-3 text-sm font-semibold transition-all ${formData.role === 'teacher' ? 'border-primary-400 bg-primary-500/15 text-white shadow-[0_16px_35px_rgba(14,165,233,0.18)]' : 'border-slate-700 bg-slate-900/60 text-slate-400'}`}
                                    >
                                        Teacher
                                    </button>
                                </div>

                                {formData.role === 'student' && (
                                    <div className="relative">
                                        <GraduationCap className="absolute left-4 top-4 h-5 w-5 text-slate-400" />
                                        <input
                                            type="text"
                                            placeholder="Roll Number"
                                            className="field-input pl-11"
                                            value={formData.rollNumber}
                                            onChange={(e) => setFormData({ ...formData, rollNumber: e.target.value })}
                                            required
                                        />
                                    </div>
                                )}
                            </>
                        )}

                        {error && (
                            <p className="rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                                {error}
                            </p>
                        )}

                        <button type="submit" className="btn-primary flex w-full items-center justify-center gap-2">
                            {isLogin ? 'Sign In' : 'Create Account'}
                            <ArrowRight size={18} />
                        </button>
                    </form>

                    <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-950/45 p-4">
                        <p className="text-center text-sm text-slate-400">
                            {isLogin ? "Don't have an account?" : 'Already have an account?'}
                        </p>
                        <button
                            onClick={() => setIsLogin(!isLogin)}
                            className="mt-3 w-full rounded-2xl border border-slate-700 px-4 py-3 text-sm font-semibold text-primary-300 transition-colors hover:border-primary-500/40 hover:text-primary-200"
                        >
                            {isLogin ? 'Switch to Sign Up' : 'Switch to Sign In'}
                        </button>
                    </div>
                </section>
            </div>
        </div>
    );
};

export default Login;
