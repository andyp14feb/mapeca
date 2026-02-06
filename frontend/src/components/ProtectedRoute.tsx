import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

interface ProtectedRouteProps {
    children: React.ReactNode;
    roleRequired?: 'worker' | 'admin';
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, roleRequired }) => {
    const navigate = useNavigate();
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('role');

    useEffect(() => {
        if (!token) {
            // Redirect to appropriate login page
            if (roleRequired === 'admin') {
                navigate('/admin/login');
            } else {
                navigate('/worker/login');
            }
            return;
        }

        if (roleRequired && role !== roleRequired) {
            // Role mismatch - redirect to home or login?
            // For now, let's just go home
            navigate('/');
        }
    }, [token, role, roleRequired, navigate]);

    if (!token || (roleRequired && role !== roleRequired)) {
        return null; // Or a loading spinner
    }

    return <>{children}</>;
};
