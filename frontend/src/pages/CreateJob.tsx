import React, { useState } from 'react';
import { adminService } from '../services/api';
import { useNavigate } from 'react-router-dom';

export const CreateJob: React.FC = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [categories, setCategories] = useState<any[]>([]);

    React.useEffect(() => {
        adminService.getCategories().then(res => {
            setCategories(res.data.filter((c: any) => c.is_active));
        }).catch(err => console.error('Failed to load categories'));
    }, []);

    const handleAddJob = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLoading(true);
        const formData = new FormData(e.currentTarget);
        const data = {
            start_date: formData.get('start_date'),
            end_date: formData.get('end_date'),
            description: formData.get('description'),
            project_id: formData.get('project_id') as string,
            location: formData.get('location') as string,
            category: formData.get('category') as string,
            currency: formData.get('currency') as string,
            main_quota: parseInt(formData.get('main_quota') as string),
            waiting_quota: parseInt(formData.get('waiting_quota') as string),
            fee: parseFloat(formData.get('fee') as string) || 0,
            transport: parseFloat(formData.get('transport') as string) || 0,
        };

        try {
            await adminService.createJob(data);
            navigate('/admin/dashboard');
        } catch (err: any) {
            alert(err.response?.data?.detail || 'Failed to create job');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto space-y-8">
            <div className="flex justify-between items-center">
                <h1 className="text-3xl font-bold font-outfit text-indigo-900">Create New Job</h1>
                <button
                    onClick={() => navigate('/admin/dashboard')}
                    className="text-slate-500 hover:text-slate-700 font-bold"
                >
                    Cancel
                </button>
            </div>

            <div className="bg-white rounded-2xl shadow-xl p-8 border border-slate-100">
                <form onSubmit={handleAddJob} className="space-y-6">
                    <div className="grid grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">Start Date</label>
                            <input name="start_date" type="date" required className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all" />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">End Date</label>
                            <input name="end_date" type="date" required className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all" />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Description</label>
                        <input name="description" placeholder="e.g. Passenger Assistant - Terminal 1" required className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all" />
                    </div>

                    <div className="grid grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">Location</label>
                            <input name="location" placeholder="e.g. Soekarno-Hatta International Airport" required className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all" />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">Category</label>
                            <select name="category" defaultValue="General" className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all bg-white">
                                <option value="General">General</option>
                                {categories.map(cat => (
                                    <option key={cat.id} value={cat.name}>{cat.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-4 gap-6">
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">Project ID</label>
                            <input name="project_id" type="text" placeholder="ALB-2024-..." required className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all" />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">Currency</label>
                            <select name="currency" defaultValue="IDR" className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all bg-white">
                                <option value="IDR">IDR (Rp)</option>
                                <option value="USD">USD ($)</option>
                                <option value="EUR">EUR (€)</option>
                                <option value="SGD">SGD (S$)</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">Fee</label>
                            <input name="fee" type="number" step="0.01" placeholder="0" className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all" />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-2">Transport</label>
                            <input name="transport" type="number" step="0.01" placeholder="0" className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all" />
                        </div>
                    </div>

                    <div className="bg-slate-50 p-6 rounded-xl border border-slate-100">
                        <h3 className="text-sm font-bold text-slate-900 mb-4 uppercase tracking-wider">Quota Configuration</h3>
                        <div className="grid grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-bold text-slate-500 mb-2">Main List Quota</label>
                                <input name="main_quota" type="number" placeholder="e.g. 10" required className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all bg-white" />
                                <p className="text-xs text-slate-400 mt-2">Maximum number of approved workers.</p>
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-slate-500 mb-2">Waiting List Quota</label>
                                <input name="waiting_quota" type="number" placeholder="e.g. 5" required className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all bg-white" />
                                <p className="text-xs text-slate-400 mt-2">Buffer for backup workers.</p>
                            </div>
                        </div>
                    </div>

                    <button disabled={loading} type="submit" className="btn-primary w-full py-4 text-lg shadow-lg shadow-indigo-200">
                        {loading ? 'Publishing...' : 'Publish Job'}
                    </button>

                </form>
            </div>
        </div>
    );
};
