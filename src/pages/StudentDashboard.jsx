import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useGeoLocation } from '../hooks/useGeoLocation';
import QRScanner from '../components/QRScanner';
import { MapPin, ShieldAlert, CheckCircle2, Navigation, Loader2 } from 'lucide-react';

const StudentDashboard = () => {
    const { location, error: geoError } = useGeoLocation();
    const [history, setHistory] = useState([]);
    const [scanning, setScanning] = useState(false);
    const [sessionInfo, setSessionInfo] = useState({ id: '', classroom: '' });
    const [status, setStatus] = useState({ type: '', msg: '' });

    useEffect(() => {
        fetchHistory();
    }, []);

    const fetchHistory = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/attendance/history', {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });
            setHistory(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const handleScanSuccess = async (secret) => {
        try {
            const res = await axios.post('http://localhost:5000/api/attendance/mark', {
                sessionId: sessionInfo.id,
                secret,
                location
            }, {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });
            setStatus({ type: 'success', msg: res.data.msg });
            setScanning(false);
            fetchHistory();
        } catch (err) {
            setStatus({ type: 'error', msg: err.response?.data?.msg || 'Error marking attendance' });
            setScanning(false);
        }
    };

    // Simplified: Student enters Session ID manually to start scanning (or it could be found via geofencing lookup)
    // For the prompt's flow: student selects "scan for attendance" only if inside classroom.
    // In a real app, we'd fetch "Active Sessions Nearby".

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            {/* Geofence Status Card */}
            <div className={`p-6 glass border-l-4 transition-all ${!location ? 'border-amber-500' : 'border-primary-500'}`}>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className={`p-3 rounded-xl ${!location ? 'bg-amber-500/10 text-amber-500' : 'bg-primary-500/10 text-primary-500'}`}>
                            <Navigation size={24} className={!location ? 'animate-pulse' : ''} />
                        </div>
                        <div>
                            <h3 className="font-bold text-lg">Location Status</h3>
                            <p className="text-sm text-slate-400">
                                {location
                                    ? `Lat: ${location.lat.toFixed(4)}, Lng: ${location.lng.toFixed(4)} | Floor: ${location.floor.toFixed(1)}m`
                                    : geoError || 'Detecting your precise location...'}
                            </p>
                        </div>
                    </div>

                    {location && (
                        <button
                            onClick={() => setScanning(true)}
                            className="btn-primary flex items-center gap-2"
                        >
                            Scan for Attendance
                        </button>
                    )}
                </div>
            </div>

            {scanning && (
                <div className="fixed inset-0 bg-black/90 backdrop-blur-xl z-[100] flex flex-col p-6">
                    <button
                        onClick={() => setScanning(false)}
                        className="self-end text-slate-400 hover:text-white mb-8"
                    >
                        Cancel
                    </button>

                    <div className="flex-1 flex flex-col items-center justify-center space-y-8">
                        <h2 className="text-2xl font-bold">Attendance Scanner</h2>
                        {/* Added a prompt for Session ID for demo purposes, 
                usually this might be embedded in the FIRST frame of the QR or discovered automatically */}
                        {!sessionInfo.id ? (
                            <div className="w-full max-w-xs space-y-4">
                                <input
                                    placeholder="Enter Session ID from Teacher"
                                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 outline-none"
                                    onChange={e => setSessionInfo({ ...sessionInfo, id: e.target.value })}
                                />
                            </div>
                        ) : (
                            <QRScanner expectedSessionId={sessionInfo.id} onScanSuccess={handleScanSuccess} />
                        )}
                    </div>
                </div>
            )}

            {status.msg && (
                <div className={`p-4 rounded-xl border flex items-center gap-3 animate-in fade-in slide-in-from-top-4 ${status.type === 'success' ? 'bg-green-500/10 border-green-500/20 text-green-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}>
                    {status.type === 'success' ? <CheckCircle2 size={20} /> : <ShieldAlert size={20} />}
                    <span className="font-medium">{status.msg}</span>
                    <button onClick={() => setStatus({ msg: '' })} className="ml-auto text-xs opacity-50 hover:opacity-100 uppercase tracking-widest">Dismiss</button>
                </div>
            )}

            {/* History Table */}
            <div className="space-y-4">
                <h3 className="text-xl font-bold flex items-center gap-2">
                    <Loader2 size={20} className="text-primary-500" /> Recent Attendance
                </h3>
                <div className="glass overflow-hidden">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="bg-slate-900/50 text-slate-400 text-xs uppercase tracking-widest">
                                <th className="px-6 py-4 font-semibold">Classroom</th>
                                <th className="px-6 py-4 font-semibold">Faculty</th>
                                <th className="px-6 py-4 font-semibold">Time</th>
                                <th className="px-6 py-4 font-semibold">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                            {history.map(item => (
                                <tr key={item._id} className="hover:bg-white/5 transition-colors">
                                    <td className="px-6 py-4 font-medium">{item.classroom?.name}</td>
                                    <td className="px-6 py-4 text-slate-400">{item.faculty?.name}</td>
                                    <td className="px-6 py-4 text-slate-400">
                                        {new Date(item.timestamp).toLocaleString([], { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' })}
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="bg-green-500/10 text-green-400 px-3 py-1 rounded-full text-xs font-semibold border border-green-500/20">Present</span>
                                    </td>
                                </tr>
                            ))}
                            {history.length === 0 && (
                                <tr>
                                    <td colSpan="4" className="px-6 py-12 text-center text-slate-500 italic">No attendance records found.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default StudentDashboard;
