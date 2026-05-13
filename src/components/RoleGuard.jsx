import React from 'react';
import { Navigate } from 'react-router-dom';

const RoleGuard = ({ allowedRoles = [], children }) => {
    const user = JSON.parse(localStorage.getItem('user') || 'null');

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (allowedRoles.length && !allowedRoles.includes(user.role)) {
        return <Navigate to="/" replace />;
    }

    return children;
};

export default RoleGuard;
