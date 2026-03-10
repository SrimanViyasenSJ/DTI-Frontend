import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Users, Calendar, MapPin } from 'lucide-react';
import FlickeringQR from '../components/FlickeringQR';

const FacultyDashboard = () => {
    const [classrooms, setClassrooms] = useState([]);
    const [activeSession, setActiveSession] = useState(null);
    const [showCreate, setShowCreate] = useState(false);
    const [newClass, setNewClass] = useState({ name: '', lat: '', lng: '', floor: 0 });

    useEffect(() => {
        fetchClassrooms();
    }, []);

    const fetchClassrooms = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/classroom/faculty', {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });
            setClassrooms(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const createClassroom = async (e) => {
        e.preventDefault();
        try {
            await axios.post('http://localhost:5000/api/classroom',
                { name: newClass.name, location: { lat: parseFloat(newClass.lat), lng: parseFloat(newClass.lng), floor: parseInt(newClass.floor) } },
                { headers: { 'x-auth-token': localStorage.getItem('token') } }
            );
            setShowCreate(false);
            fetchClassrooms();
        } catch (err) {
            alert('Error creating classroom');
        }
    };

    const startSession = async (classId) => {
        try {
            const res = await axios.post(`http://localhost:5000/api/classroom/${classId}/session`, {}, {
                headers: { 'x-auth-token': localStorage.getItem('token') }
            });
            setActiveSession(res.data);
        } catch (err) {
            alert('Error starting session');
        }
    };

    if (activeSession) {
        return (
            <div className="flex flex-col items-center">
                <button
                    onClick={() => setActiveSession(null)}
                    className="mb-8 text-slate-400 hover:text-white transition-colors"
                >
                    &larr; Back to Dashboard
                </button>
                <FlickeringQR secret={activeSession.secret} sessionId={activeSession._id} />
            </div>
        );
    }

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold italic">Faculty Dashboard</h2>
                <button
                    onClick={() => setShowCreate(true)}
                    className="btn-primary flex items-center gap-2"
                >
                    <Plus size={18} /> Add Classroom
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {classrooms.map(c => (
                    <div key={c._id} className="glass p-6 hover:border-primary-500/50 transition-all group">
                        <div className="flex justify-between items-start mb-4">
                            <h3 className="text-xl font-bold">{c.name}</h3>
                            <div className="bg-primary-500/10 text-primary-400 p-2 rounded-lg">
                                <Users size={20} />
                            </div>
                        </div>
                        <div className="space-y-2 text-slate-400 text-sm mb-6">
                            <div className="flex items-center gap-2">
                                <MapPin size={14} /> {c.location.lat.toFixed(4)}, {c.location.lng.toFixed(4)}
                            </div>
                            <div className="flex items-center gap-2">
                                <Calendar size={14} /> Floor: {c.location.floor}
                            </div>
                        </div>
                        <button
                            onClick={() => startSession(c._id)}
                            className="w-full py-2 bg-slate-800 hover:bg-primary-600 rounded-lg transition-all font-medium"
                        >
                            Start Session
                        </button>
                    </div>
                ))}
            </div>

            {showCreate && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[100]">
                    <div className="glass p-8 w-full max-w-md border-primary-500/30">
                        <h3 className="text-xl font-bold mb-6">Create New Classroom</h3>
                        <form onSubmit={createClassroom} className="space-y-4">
                            <input
                                placeholder="Classroom Name (e.g. Room 101)"
                                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 outline-none"
                                value={newClass.name}
                                onChange={e => setNewClass({ ...newClass, name: e.target.value })}
                                required
                            />
                            <div className="grid grid-cols-2 gap-4">
                                <input
                                    placeholder="Latitude"
                                    className="bg-slate-900 border border-slate-700 rounded-lg p-2.5 outline-none"
                                    value={newClass.lat}
                                    onChange={e => setNewClass({ ...newClass, lat: e.target.value })}
                                    required
                                />
                                <input
                                    placeholder="Longitude"
                                    className="bg-slate-900 border border-slate-700 rounded-lg p-2.5 outline-none"
                                    value={newClass.lng}
                                    onChange={e => setNewClass({ ...newClass, lng: e.target.value })}
                                    required
                                />
                            </div>
                            <input
                                type="number"
                                placeholder="Floor Level"
                                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 outline-none"
                                value={newClass.floor}
                                onChange={e => setNewClass({ ...newClass, floor: e.target.value })}
                                required
                            />
                            <div className="flex gap-4 mt-6">
                                <button type="button" onClick={() => setShowCreate(false)} className="flex-1 py-2 rounded-lg bg-slate-800">Cancel</button>
                                <button type="submit" className="flex-1 btn-primary">Create</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FacultyDashboard;
