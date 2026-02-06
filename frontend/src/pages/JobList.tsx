import React, { useState, useEffect } from 'react';
import { workerService, adminService } from '../services/api';
import { Briefcase, Calendar, MapPin, DollarSign, AlertTriangle, CheckCircle, Filter, X } from 'lucide-react';

export const JobList: React.FC = () => {
    const [jobs, setJobs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [applying, setApplying] = useState<number | null>(null);
    const [showWarning, setShowWarning] = useState<number | null>(null);
    const [categories, setCategories] = useState<any[]>([]);
    const [showFilters, setShowFilters] = useState(false);
    const userRole = localStorage.getItem('role');


    // Unified filter state

    const [filters, setFilters] = useState({
        category: '',
        start_date: '',
        end_date: '',
        min_fee: '',
        max_fee: '',
        min_transport: '',
        max_transport: ''
    });

    // Currency formatter
    const formatCurrency = (amount: number, currency: string = 'IDR') => {
        const symbols: Record<string, string> = {
            'IDR': 'Rp',
            'USD': '$',
            'EUR': '€',
            'SGD': 'S$'
        };
        const symbol = symbols[currency] || currency;
        return `${symbol} ${amount.toLocaleString()}`;
    };

    const fetchJobs = async () => {
        try {
            const response = await workerService.getJobs(filters);
            setJobs(response.data);
        } catch (err: any) {
            console.error('Failed to fetch jobs', err);
        } finally {
            setLoading(false);
        }
    };

    const fetchCategories = async () => {
        try {
            const res = await adminService.getCategories();
            setCategories(res.data.filter((c: any) => c.is_active));
        } catch (err) {
            console.error('Failed to fetch categories');
        }
    };

    useEffect(() => {
        fetchCategories();
    }, []);

    useEffect(() => {
        const debounce = setTimeout(() => {
            fetchJobs();
        }, 300);
        return () => clearTimeout(debounce);
    }, [filters]);

    const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const resetFilters = () => {
        setFilters({
            category: '',
            start_date: '',
            end_date: '',
            min_fee: '',
            max_fee: '',
            min_transport: '',
            max_transport: ''
        });
    };

    const handleApply = async (jobId: number) => {
        setApplying(jobId);
        try {
            await workerService.applyJob(jobId);
            // Refresh list to remove jobs with date conflicts
            await fetchJobs();
            setShowWarning(null);
            alert("Application submitted successfully!");
        } catch (err: any) {
            alert(err.response?.data?.detail || 'Application failed');
        } finally {
            setApplying(null);
        }
    };

    if (loading) return <div className="text-center py-20 text-slate-500">Loading opportunities...</div>;

    return (
        <div className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold font-outfit">Available Opportunities</h1>
                    <p className="text-slate-500">Find jobs that match your skills and schedule.</p>
                </div>
                <button
                    onClick={() => setShowFilters(!showFilters)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-all ${showFilters ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg' : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-400'}`}
                >
                    <Filter size={18} />
                    <span className="font-bold">{showFilters ? 'Hide Filters' : 'Show Filters'}</span>
                </button>
            </div>

            {/* Expanded Filter Panel */}
            {showFilters && (
                <div className="glass-card p-6 animate-in slide-in-from-top-4 duration-300">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {/* Category */}
                        <div>
                            <label className="text-xs font-bold text-slate-400 uppercase mb-2 block tracking-wider">Job Category</label>
                            <select
                                name="category"
                                value={filters.category}
                                onChange={handleFilterChange}
                                className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
                            >
                                <option value="">All Categories</option>
                                <option value="General">General</option>
                                {categories.map(cat => (
                                    <option key={cat.id} value={cat.name}>{cat.name}</option>
                                ))}
                            </select>
                        </div>

                        {/* Date Range */}
                        <div className="lg:col-span-2">
                            <label className="text-xs font-bold text-slate-400 uppercase mb-2 block tracking-wider">Date Range</label>
                            <div className="flex items-center gap-2">
                                <input
                                    type="date"
                                    name="start_date"
                                    value={filters.start_date}
                                    onChange={handleFilterChange}
                                    className="flex-1 px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                />
                                <span className="text-slate-300">to</span>
                                <input
                                    type="date"
                                    name="end_date"
                                    value={filters.end_date}
                                    onChange={handleFilterChange}
                                    className="flex-1 px-4 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                />
                            </div>
                        </div>

                        {/* Fee Range */}
                        <div>
                            <label className="text-xs font-bold text-slate-400 uppercase mb-2 block tracking-wider">Daily Fee</label>
                            <div className="flex items-center gap-2">
                                <input
                                    type="number"
                                    name="min_fee"
                                    placeholder="Min"
                                    value={filters.min_fee}
                                    onChange={handleFilterChange}
                                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                />
                                <input
                                    type="number"
                                    name="max_fee"
                                    placeholder="Max"
                                    value={filters.max_fee}
                                    onChange={handleFilterChange}
                                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                />
                            </div>
                        </div>

                        {/* Transport Range */}
                        <div>
                            <label className="text-xs font-bold text-slate-400 uppercase mb-2 block tracking-wider">Transport Allowance</label>
                            <div className="flex items-center gap-2">
                                <input
                                    type="number"
                                    name="min_transport"
                                    placeholder="Min"
                                    value={filters.min_transport}
                                    onChange={handleFilterChange}
                                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                />
                                <input
                                    type="number"
                                    name="max_transport"
                                    placeholder="Max"
                                    value={filters.max_transport}
                                    onChange={handleFilterChange}
                                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-100 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                />
                            </div>
                        </div>

                        {/* Reset Actions */}
                        <div className="lg:col-span-4 flex justify-end pt-2">
                            <button
                                onClick={resetFilters}
                                className="flex items-center gap-2 text-sm font-bold text-slate-400 hover:text-red-500 transition-colors"
                            >
                                <X size={14} />
                                Clear All Filters
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {jobs.length === 0 ? (
                <div className="glass-card p-20 text-center space-y-4">
                    <div className="flex justify-center">
                        <CheckCircle size={48} className="text-emerald-500" />
                    </div>
                    <h2 className="text-xl font-bold text-slate-800">No jobs available</h2>
                    <p className="text-slate-500">Check back later or you might have already filled your schedule.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {jobs.map((job) => (
                        <div key={job.job_id} className="glass-card overflow-hidden group hover:ring-2 hover:ring-indigo-500 transition-all">
                            <div className="p-6 space-y-4">
                                <div className="flex justify-between items-start">
                                    <div className="space-y-1">
                                        <h3 className="font-bold text-lg text-slate-900 leading-tight">
                                            {job.description}
                                        </h3>
                                        <span className="inline-block px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded text-[10px] font-bold uppercase tracking-wider">
                                            {job.category || 'General'}
                                        </span>
                                        <div className="flex items-center text-slate-500 text-sm">
                                            <Calendar size={14} className="mr-1" />
                                            {new Date(job.start_date).toLocaleDateString()} - {new Date(job.end_date).toLocaleDateString()}
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <div className="flex items-center text-slate-700 text-sm">
                                        <MapPin size={16} className="mr-2 text-indigo-500" />
                                        <span>{job.location || 'Location TBD'}</span>
                                    </div>
                                    <div className="flex items-center text-slate-700 text-sm">
                                        <DollarSign size={16} className="mr-2 text-emerald-500" />
                                        <span>Fee: {formatCurrency(job.fee || 0, job.currency)}</span>
                                    </div>
                                    <div className="flex items-center text-slate-700 text-sm">
                                        <DollarSign size={16} className="mr-2 text-blue-500" />
                                        <span>Transport: {formatCurrency(job.transport || 0, job.currency)}</span>
                                    </div>
                                    <div className="flex items-center text-slate-500 text-xs mt-2">
                                        <Briefcase size={14} className="mr-1" />
                                        <span>Project: {job.project_id}</span>
                                    </div>
                                </div>

                                <div className="pt-4 flex items-center justify-between border-t border-slate-100">
                                    <div className="text-xs font-semibold text-slate-400">
                                        Quota: {job.main_occupied}/{job.main_quota}
                                    </div>
                                    <button
                                        disabled={userRole === 'admin'}
                                        onClick={() => setShowWarning(job.job_id)}
                                        className="btn-primary py-2 px-6 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                        title={userRole === 'admin' ? "Admins cannot apply for jobs" : ""}
                                    >
                                        Apply Now
                                    </button>
                                </div>
                            </div>

                            {/* Apply Warning Modal Inline */}
                            {showWarning === job.job_id && (
                                <div className="absolute inset-0 bg-white/95 backdrop-blur-sm z-10 flex flex-col items-center justify-center p-6 text-center animate-in fade-in zoom-in duration-200">
                                    <AlertTriangle size={48} className="text-amber-500 mb-4" />
                                    <h4 className="text-lg font-bold">Heads Up!</h4>
                                    <p className="text-sm text-slate-500 mb-6">
                                        Once you apply, you <strong>cannot</strong> cancel it yourself. Please ensure your availability on this date.
                                    </p>
                                    <div className="flex gap-3 w-full">
                                        <button
                                            onClick={() => setShowWarning(null)}
                                            className="flex-1 py-2 px-4 border border-slate-200 rounded-lg text-sm text-slate-600 font-bold hover:bg-slate-50"
                                        >
                                            Wait
                                        </button>
                                        <button
                                            disabled={applying === job.job_id || userRole === 'admin'}
                                            onClick={() => handleApply(job.job_id)}
                                            className="flex-1 py-2 px-4 bg-indigo-600 text-white rounded-lg text-sm font-bold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {applying === job.job_id ? 'Applying...' : 'Confirm'}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
