import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Building2, Loader2, MapPin, Navigation, Plus, ShieldAlert } from 'lucide-react';
import { useGeoLocation } from '../hooks/useGeoLocation';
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

const FacultyClassroomsPage = () => {
    const { location, error: geoError } = useGeoLocation(true);
    const [classrooms, setClassrooms] = useState([]);
    const [status, setStatus] = useState({ type: '', msg: '' });
    const [form, setForm] = useState({
        name: '',
        radius: 100
    });

    useEffect(() => {
        fetchClassrooms();
    }, []);

    const fetchClassrooms = async () => {
        try {
            const res = await axios.get(`${API_BASE_URL}/api/classroom/faculty`, {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });
            setClassrooms(res.data);
        } catch (err) {
            setStatus({ type: 'error', msg: getRequestErrorMessage(err, 'Unable to load classrooms') });
        }
    };

    const handleCreateClassroom = async (event) => {
        event.preventDefault();

        if (!location) {
            setStatus({ type: 'error', msg: geoError || 'Allow GPS access before creating a classroom.' });
            return;
        }

        try {
            await axios.post(`${API_BASE_URL}/api/classroom`, {
                name: form.name,
                location: {
                    lat: location.lat,
                    lng: location.lng,
                    radius: Number(form.radius),
                    floor: 0
                }
            }, {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });

            setForm({ name: '', radius: 100 });
            setStatus({ type: 'success', msg: 'Classroom created successfully' });
            await fetchClassrooms();
        } catch (err) {
            setStatus({ type: 'error', msg: getRequestErrorMessage(err, 'Unable to create classroom') });
        }
    };

    return (
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
            <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[radial-gradient(circle_at_top_left,_rgba(14,165,233,0.18),_transparent_32%),linear-gradient(135deg,_rgba(15,23,42,0.94),_rgba(2,6,23,0.98))] p-6 shadow-[0_30px_90px_rgba(2,6,23,0.5)] sm:p-8">
                <div className="absolute right-0 top-0 h-40 w-40 rounded-full bg-sky-400/10 blur-3xl" />
                <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                    <div className="max-w-3xl space-y-3">
                        <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-sky-300">Faculty • Classrooms</p>
                        <h2 className="text-4xl font-black leading-tight text-white">Create classrooms first, then use them in live sessions.</h2>
                        <p className="text-sm leading-7 text-slate-300 sm:text-base">
                            Save each classroom with your current GPS location so the session page can show the classroom names in its dropdown and students can detect nearby classes correctly.
                        </p>
                    </div>
                    <div className="rounded-[1.6rem] border border-white/10 bg-white/5 px-5 py-4">
                        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Saved classrooms</p>
                        <p className="mt-3 text-4xl font-black text-white">{classrooms.length}</p>
                    </div>
                </div>
            </section>

            {status.msg && (
                <div className={`rounded-2xl border px-4 py-3 text-sm font-medium ${status.type === 'success' ? 'border-green-500/20 bg-green-500/10 text-green-300' : 'border-red-500/20 bg-red-500/10 text-red-300'}`}>
                    {status.msg}
                </div>
            )}

            <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
                <section className="glass p-5 sm:p-6">
                    <div className="mb-6 flex items-start gap-3">
                        <div className={`rounded-2xl p-3 ${location ? 'bg-primary-500/12 text-primary-300' : 'bg-amber-500/12 text-amber-300'}`}>
                            <Navigation size={20} className={!location ? 'animate-pulse' : ''} />
                        </div>
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-primary-300">Create classroom</p>
                            <h3 className="mt-1 text-2xl font-black text-white">Use your current location</h3>
                            <p className="mt-2 text-sm text-slate-400">
                                {location
                                    ? `Current GPS: ${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}`
                                    : geoError || 'Waiting for GPS permission and a current position.'}
                            </p>
                        </div>
                    </div>

                    <form onSubmit={handleCreateClassroom} className="space-y-5">
                        <input
                            className="field-input"
                            placeholder="Classroom name"
                            value={form.name}
                            onChange={(e) => setForm((current) => ({ ...current, name: e.target.value }))}
                            required
                        />

                        <div className="space-y-2">
                            <label className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Radius (meters)</label>
                            <input
                                type="number"
                                min="10"
                                max="5000"
                                className="field-input"
                                value={form.radius}
                                onChange={(e) => setForm((current) => ({ ...current, radius: e.target.value }))}
                                required
                            />
                        </div>

                        <div className="rounded-[1.6rem] border border-slate-800 bg-slate-950/45 p-4 text-sm text-slate-300">
                            {location ? (
                                <div className="space-y-2">
                                    <p className="font-semibold text-white">This location will be saved for the classroom</p>
                                    <p>Latitude: {location.lat.toFixed(6)}</p>
                                    <p>Longitude: {location.lng.toFixed(6)}</p>
                                </div>
                            ) : (
                                <div className="flex items-center gap-2 text-amber-300">
                                    {geoError ? <ShieldAlert size={16} /> : <Loader2 size={16} className="animate-spin" />}
                                    <span>{geoError || 'Waiting for live GPS data.'}</span>
                                </div>
                            )}
                        </div>

                        <button type="submit" className="btn-primary flex w-full items-center justify-center gap-2" disabled={!location}>
                            <Plus size={16} />
                            Create Classroom
                        </button>
                    </form>
                </section>

                <section className="glass p-5 sm:p-6">
                    <div className="mb-5 flex items-center gap-3">
                        <div className="rounded-2xl bg-emerald-500/12 p-3 text-emerald-300">
                            <Building2 size={20} />
                        </div>
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-emerald-300">Saved list</p>
                            <h3 className="mt-1 text-2xl font-black text-white">Available classrooms</h3>
                        </div>
                    </div>

                    <div className="space-y-3">
                        {classrooms.map((classroom) => (
                            <article key={classroom._id} className="rounded-[1.6rem] border border-slate-800 bg-slate-950/45 p-4">
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p className="font-bold text-white">{classroom.name}</p>
                                        <p className="mt-1 text-xs text-slate-400">
                                            {classroom.location?.lat?.toFixed?.(5)}, {classroom.location?.lng?.toFixed?.(5)}
                                        </p>
                                    </div>
                                    <span className="rounded-full border border-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-slate-300">
                                        {Number(classroom.location?.radius || 0)}m
                                    </span>
                                </div>
                                <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
                                    <MapPin size={12} />
                                    Saved for session dropdowns
                                </div>
                            </article>
                        ))}

                        {!classrooms.length && (
                            <div className="rounded-[1.6rem] border border-slate-800 bg-slate-950/45 px-5 py-10 text-center text-sm text-slate-500">
                                No classrooms created yet.
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </div>
    );
};

export default FacultyClassroomsPage;
