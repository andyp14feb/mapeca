import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { User, Briefcase, Shield, LogOut, Settings, Users } from 'lucide-react';
import { workerService } from '../services/api';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const [user, setUser] = useState<{ full_name?: string, role: string } | null>(null);

    useEffect(() => {
        const token = localStorage.getItem('token');
        const role = localStorage.getItem('role');

        if (!token) {
            setUser(null);
            return;
        }

        if (role === 'worker') {
            workerService.getMe().then(res => {
                setUser({ full_name: res.data.full_name, role: 'Worker' });
            }).catch(() => {
                localStorage.removeItem('token');
                localStorage.removeItem('role');
                setUser(null);
            });
        } else if (role === 'admin') {
            setUser({ role: 'Admin' });
        }
    }, [location.pathname]);

    const [footerText, setFooterText] = useState('© 2026 thecompany Operations. All rights reserved.');

    useEffect(() => {
        workerService.getPublicSettings().then(res => {
            if (res.data.footer_text) {
                setFooterText(res.data.footer_text);
            }
        }).catch(() => { });
    }, []);

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('role');
        setUser(null);
        navigate('/');
    };

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col">
            <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16 items-center">
                        <Link to="/" className="flex items-center space-x-2">
                            <span className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent italic font-outfit">
                                Mapeca
                            </span>
                        </Link>
                        <div className="hidden md:flex items-center space-x-8">
                            <Link to="/jobs" className="nav-link flex items-center space-x-1">
                                <Briefcase size={18} />
                                <span>Available Jobs</span>
                            </Link>

                            {user?.role === 'Worker' && (
                                <>
                                    <Link to="/applications" className="nav-link flex items-center space-x-1">
                                        <Briefcase size={18} />
                                        <span>My Applications</span>
                                    </Link>
                                    <Link to="/worker/settings" className="nav-link flex items-center space-x-1">
                                        <Settings size={18} />
                                        <span>Settings</span>
                                    </Link>
                                </>
                            )}

                            {user?.role === 'Admin' && (
                                <>
                                    <Link to="/admin/dashboard" className="nav-link flex items-center space-x-1">
                                        <Shield size={18} />
                                        <span>Dashboard</span>
                                    </Link>
                                    <Link to="/admin/create-job" className="nav-link flex items-center space-x-1">
                                        <Briefcase size={18} />
                                        <span>Create Job</span>
                                    </Link>
                                    <Link to="/admin/users" className="nav-link flex items-center space-x-1">
                                        <Users size={18} />
                                        <span>Users</span>
                                    </Link>
                                    <Link to="/admin/settings" className="nav-link flex items-center space-x-1">
                                        <Settings size={18} />
                                        <span>Settings</span>
                                    </Link>
                                </>
                            )}

                            {user ? (
                                <div className="flex items-center space-x-6">
                                    <div className="flex items-center space-x-2 text-sm text-slate-600 bg-slate-100 px-3 py-1.5 rounded-full">
                                        <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                                        <span className="font-bold">{user.full_name || user.role}</span>
                                        <span className="text-[10px] bg-slate-200 px-1.5 rounded">{user.role}</span>
                                    </div>
                                    <button
                                        onClick={handleLogout}
                                        className="text-slate-400 hover:text-red-500 transition-colors"
                                        title="Logout"
                                    >
                                        <LogOut size={20} />
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <Link to="/worker/login" className="nav-link flex items-center space-x-1">
                                        <User size={18} />
                                        <span>Worker Portal</span>
                                    </Link>
                                    <Link to="/admin/login" className="nav-link flex items-center space-x-1">
                                        <Shield size={18} />
                                        <span>Admin</span>
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </nav>
            <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
                {children}
            </main>
            <footer className="bg-white border-t border-slate-200 py-8">
                <div className="max-w-7xl mx-auto px-4 text-center text-slate-500 text-sm">
                    {footerText}
                </div>
            </footer>
        </div>
    );
};
