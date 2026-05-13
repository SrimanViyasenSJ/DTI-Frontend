import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import RoleGuard from './components/RoleGuard';
import Login from './pages/Login';
import HomePage from './pages/HomePage';
import FacultyDashboard from './pages/FacultyDashboard';
import StudentDashboard from './pages/StudentDashboard';
import FacultySubjectsPage from './pages/FacultySubjectsPage';
import FacultyClassroomsPage from './pages/FacultyClassroomsPage';
import FacultyRecordsPage from './pages/FacultyRecordsPage';
import FacultySessionsPage from './pages/FacultySessionsPage';
import FacultyLiveSessionPage from './pages/FacultyLiveSessionPage';
import StudentScanPage from './pages/StudentScanPage';
import StudentRecordsPage from './pages/StudentRecordsPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route path="/" element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="faculty" element={<Navigate to="/faculty/subjects" replace />} />
          <Route path="student" element={<Navigate to="/student/scan" replace />} />
          <Route path="faculty/subjects" element={<RoleGuard allowedRoles={['teacher']}><FacultySubjectsPage /></RoleGuard>} />
          <Route path="faculty/classrooms" element={<RoleGuard allowedRoles={['teacher']}><FacultyClassroomsPage /></RoleGuard>} />
          <Route path="faculty/records" element={<RoleGuard allowedRoles={['teacher']}><FacultyRecordsPage /></RoleGuard>} />
          <Route path="faculty/sessions" element={<RoleGuard allowedRoles={['teacher']}><FacultySessionsPage /></RoleGuard>} />
          <Route path="faculty/sessions/live/:sessionId" element={<RoleGuard allowedRoles={['teacher']}><FacultyLiveSessionPage /></RoleGuard>} />
          <Route path="student/scan" element={<RoleGuard allowedRoles={['student']}><StudentScanPage /></RoleGuard>} />
          <Route path="student/records" element={<RoleGuard allowedRoles={['student']}><StudentRecordsPage /></RoleGuard>} />
          <Route path="legacy/faculty" element={<RoleGuard allowedRoles={['teacher']}><FacultyDashboard /></RoleGuard>} />
          <Route path="legacy/student" element={<RoleGuard allowedRoles={['student']}><StudentDashboard /></RoleGuard>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
