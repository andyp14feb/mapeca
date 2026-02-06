import React, { useState, useEffect } from 'react';
import { adminService } from '../services/api';
import { Search, FileText, User, Phone, Shield } from 'lucide-react';

export const UserManagement: React.FC = () => {
    const [workers, setWorkers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchWorkers = async () => {
            try {
                const res = await adminService.getWorkers();
                setWorkers(res.data);
            } catch (err) {
                console.error('Failed to fetch workers');
            } finally {
                setLoading(false);
            }
        };
        fetchWorkers();
    }, []);

    if (loading) return <div className="text-center py-20">Loading users...</div>;

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold font-outfit text-indigo-900 flex items-center gap-3">
                    <User className="text-indigo-600" />
                    User Management
                </h1>
                <div className="relative">
                    <Search size={18} className="absolute left-3 top-3.5 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search workers..."
                        className="pl-10 pr-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-indigo-500 w-64 shadow-sm"
                    />
                </div>
            </div>

            <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-100">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50 border-b border-slate-100">
                            <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase">Worker Info</th>
                            <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase">Contact</th>
                            <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase">Documents</th>
                            <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase">Status</th>
                            <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase text-right">Registered On</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                        {workers.map(worker => (
                            <tr key={worker.id} className="hover:bg-slate-50/50 transition-colors">
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-700 font-bold">
                                            {worker.full_name?.charAt(0) || 'U'}
                                        </div>
                                        <div>
                                            <div className="font-bold text-slate-900">{worker.full_name || 'N/A'}</div>
                                            <div className="text-xs text-slate-500">ID: {worker.id}</div>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex flex-col text-sm">
                                        <span className="flex items-center gap-2 text-slate-700">
                                            <Phone size={12} className="text-slate-400" />
                                            {worker.phone_number}
                                        </span>
                                        <span className="text-slate-500 text-xs ml-5">{worker.email || 'No email'}</span>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    {worker.cv_url ? (
                                        <a
                                            href={`http://localhost:3000${worker.cv_url}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-2 px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-lg text-sm font-medium hover:bg-indigo-100 transition-colors"
                                        >
                                            <FileText size={14} />
                                            View CV
                                        </a>
                                    ) : (
                                        <span className="text-slate-400 text-sm italic">No CV uploaded</span>
                                    )}
                                </td>
                                <td className="px-6 py-4">
                                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                                        Active
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-right text-sm text-slate-500 font-mono">
                                    {new Date(worker.created_at).toLocaleDateString()}
                                </td>
                            </tr>
                        ))}
                        {workers.length === 0 && (
                            <tr>
                                <td colSpan={5} className="p-10 text-center text-slate-400 italic">No workers registered yet.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
