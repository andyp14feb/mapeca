import React, { useState, useEffect } from 'react';
import { adminService } from '../services/api';
import { LayoutDashboard, Plus, CheckCircle2, XCircle, Download, PlusCircle, FileText, TrendingUp, ChevronLeft, ChevronRight, Search, Briefcase, Calendar, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

// Simple Pagination Component
const Pagination = ({ current, total, onPageChange }: { current: number, total: number, onPageChange: (p: number) => void }) => {
    if (total <= 1) return null;
    return (
        <div className="flex items-center justify-center gap-2 mt-6">
            <button
                disabled={current === 1}
                onClick={() => onPageChange(current - 1)}
                className="p-2 border rounded-lg disabled:opacity-30 hover:bg-slate-50 transition-all font-bold"
            >
                <ChevronLeft size={16} />
            </button>
            <span className="text-sm font-bold text-slate-500 bg-white border px-4 py-1.5 rounded-lg shadow-sm">
                Page <span className="text-indigo-600">{current}</span> of {total}
            </span>
            <button
                disabled={current === total}
                onClick={() => onPageChange(current + 1)}
                className="p-2 border rounded-lg disabled:opacity-30 hover:bg-slate-50 transition-all font-bold"
            >
                <ChevronRight size={16} />
            </button>
        </div>
    );
};

const SortIndicator = ({ field, currentSort }: { field: string, currentSort: { by: string, dir: string } }) => {
    if (currentSort.by !== field) return <span className="opacity-20 ml-1">↕</span>;
    return <span className="ml-1 text-indigo-600">{currentSort.dir === 'asc' ? '↑' : '↓'}</span>;
};

export const AdminDashboard: React.FC = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState<'jobs' | 'bookings' | 'reports'>('jobs');
    const [loading, setLoading] = useState(true);

    // Job Pool State
    const [jobs, setJobs] = useState<any[]>([]);
    const [jobsTotalPages, setJobsTotalPages] = useState(1);
    const [jobsPage, setJobsPage] = useState(1);
    const [jobsFilters, setJobsFilters] = useState({
        city: '',
        start_date: '',
        end_date: '',
        min_fee: '',
        max_fee: '',
        min_transport: '',
        max_transport: '',
        is_active: '',
        category: ''
    });

    // Bookings State
    const [bookings, setBookings] = useState<any[]>([]);
    const [bookingsTotalPages, setBookingsTotalPages] = useState(1);
    const [bookingsPage, setBookingsPage] = useState(1);
    const [bookingsFilters, setBookingsFilters] = useState({
        worker_query: '',
        decision: '',
        work_status: ''
    });

    // Reports Preview States
    const [reportTab, setReportTab] = useState<'matrix' | 'fees' | 'budget'>('matrix');
    const [matrixFilters, setMatrixFilters] = useState({ ...jobsFilters });
    const [ledgerFilters, setLedgerFilters] = useState({ ...bookingsFilters });
    const [matrixJobs, setMatrixJobs] = useState<any[]>([]);
    const [ledgerBookings, setLedgerBookings] = useState<any[]>([]);
    const [matrixPage, setMatrixPage] = useState(1);
    const [ledgerPage, setLedgerPage] = useState(1);
    const [matrixTotalPages, setMatrixTotalPages] = useState(1);
    const [ledgerTotalPages, setLedgerTotalPages] = useState(1);

    // Sorting
    const [jobsSort, setJobsSort] = useState({ by: '', dir: 'asc' });
    const [bookingsSort, setBookingsSort] = useState({ by: '', dir: 'asc' });
    const [matrixSort, setMatrixSort] = useState({ by: '', dir: 'asc' });
    const [ledgerSort, setLedgerSort] = useState({ by: '', dir: 'asc' });

    const formatCurrency = (amount: any, currency: string = 'IDR') => {
        const symbols: Record<string, string> = { 'IDR': 'Rp', 'USD': '$', 'EUR': '€', 'SGD': 'S$' };
        const value = typeof amount === 'string' ? parseFloat(amount) : amount;
        return `${symbols[currency] || currency} ${(value || 0).toLocaleString()}`;
    };

    const fetchJobs = async () => {
        setLoading(true);
        try {
            const res = await adminService.getJobs({ ...jobsFilters, page: jobsPage, size: 10, sort_by: jobsSort.by, sort_dir: jobsSort.dir });
            setJobs(res.data?.items || []);
            setJobsTotalPages(res.data?.pages || 1);
        } catch (err) {
            console.error('Fetch Jobs Error:', err);
            setJobs([]);
        }
        finally { setLoading(false); }
    };

    const fetchBookings = async () => {
        setLoading(true);
        try {
            const res = await adminService.getBookings({ ...bookingsFilters, page: bookingsPage, size: 10, sort_by: bookingsSort.by, sort_dir: bookingsSort.dir });
            setBookings(res.data?.items || []);
            setBookingsTotalPages(res.data?.pages || 1);
        } catch (err) {
            console.error('Fetch Bookings Error:', err);
            setBookings([]);
        }
        finally { setLoading(false); }
    };

    const fetchMatrix = async () => {
        try {
            const res = await adminService.getJobs({ ...matrixFilters, page: matrixPage, size: 10, sort_by: matrixSort.by, sort_dir: matrixSort.dir });
            setMatrixJobs(res.data?.items || []);
            setMatrixTotalPages(res.data?.pages || 1);
        } catch (err) { console.error('Fetch Matrix Error:', err); }
    };

    const fetchLedger = async () => {
        try {
            const res = await adminService.getBookings({ ...ledgerFilters, page: ledgerPage, size: 10, sort_by: ledgerSort.by, sort_dir: ledgerSort.dir });
            setLedgerBookings(res.data?.items || []);
            setLedgerTotalPages(res.data?.pages || 1);
        } catch (err) { console.error('Fetch Ledger Error:', err); }
    };

    useEffect(() => {
        if (activeTab === 'jobs') fetchJobs();
        else if (activeTab === 'bookings') fetchBookings();
        else if (activeTab === 'reports') {
            if (reportTab === 'matrix') fetchMatrix();
            else if (reportTab === 'fees') fetchLedger();
            else fetchJobs(); // for budget KPIs
        }
    }, [activeTab, jobsPage, bookingsPage, jobsFilters, bookingsFilters, jobsSort, bookingsSort, reportTab, matrixFilters, ledgerFilters, matrixSort, ledgerSort, matrixPage, ledgerPage]);

    const toggleSort = (tab: string, field: string) => {
        const setters: any = {
            'jobs': [jobsSort, setJobsSort],
            'bookings': [bookingsSort, setBookingsSort],
            'matrix': [matrixSort, setMatrixSort],
            'ledger': [ledgerSort, setLedgerSort]
        };
        const [curr, set] = setters[tab];
        if (curr.by === field) {
            set({ by: field, dir: curr.dir === 'asc' ? 'desc' : 'asc' });
        } else {
            set({ by: field, dir: 'asc' });
        }
    };

    const handleDownloadReport = async (type: string, params: any = {}) => {
        try {
            let res;
            if (type === 'jobs') res = await adminService.getJobsReport(jobsFilters);
            else if (type === 'matrix') res = await adminService.getJobsReport(matrixFilters);
            else if (type === 'bookings') res = await adminService.getBookingsReport(bookingsFilters);
            else if (type === 'ledger') res = await adminService.getBookingsReport(ledgerFilters);
            else if (type === 'fees') res = await adminService.getFeesReport(bookingsFilters.worker_query);
            else if (type === 'budget') {
                if (!params.start || !params.end) { alert('Select start/end dates'); return; }
                res = await adminService.getBudgetReport(params.start, params.end);
            }
            if (res) {
                const url = window.URL.createObjectURL(new Blob([res.data]));
                const link = document.createElement('a');
                link.href = url;
                link.setAttribute('download', `${type}_report_${new Date().toISOString().split('T')[0]}.xlsx`);
                document.body.appendChild(link); link.click(); link.remove();
            }
        } catch (err) { alert("Download failed"); }
    };

    const handleDecision = async (id: number, type: 'MAIN' | 'WAITING' | 'REJECT' | 'CANCEL') => {
        try {
            if (type === 'REJECT') await adminService.rejectBooking(id);
            else if (type === 'CANCEL') await adminService.cancelBooking(id);
            else await adminService.approveBooking(id, type);
            fetchBookings();
        } catch (err: any) { alert(err.response?.data?.detail || 'Action failed'); }
    };

    const handleWorkStatusUpdate = async (id: number, status: string) => {
        try { await adminService.updateWorkStatus(id, status); fetchBookings(); }
        catch (err: any) { alert(err.response?.data?.detail || 'Update failed'); }
    };

    if (loading && jobs.length === 0 && bookings.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-40 animate-pulse">
                <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4"></div>
                <div className="text-slate-400 font-black uppercase tracking-[0.3em] text-xs">Synchronizing Intelligence...</div>
            </div>
        );
    }

    return (
        <div className="space-y-8 pb-32">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                    <h1 className="text-4xl font-extrabold font-outfit flex items-center gap-3 text-slate-900">
                        <LayoutDashboard className="text-indigo-600" size={32} /> Operational Control
                    </h1>
                    <p className="text-slate-500 font-medium">Manage deployment pool, application lifecycle, and business intelligence.</p>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={() => setActiveTab('reports')}
                        className={`inline-flex items-center px-6 py-3 border rounded-xl text-sm font-bold transition-all ${activeTab === 'reports' ? 'bg-indigo-600 text-white border-indigo-600 shadow-lg' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}
                    >
                        <TrendingUp size={18} className="mr-2" /> Intelligence
                    </button>
                    <button onClick={() => navigate('/admin/create-job')} className="btn-primary inline-flex items-center px-6 py-3 rounded-xl shadow-lg">
                        <PlusCircle size={18} className="mr-2" /> Deploy Job
                    </button>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex space-x-2 bg-slate-100 p-1.5 rounded-2xl w-fit">
                <button onClick={() => setActiveTab('jobs')} className={`px-8 py-2.5 rounded-xl text-sm font-extrabold transition-all ${activeTab === 'jobs' ? 'bg-white shadow-md text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}>Job Pool</button>
                <button onClick={() => setActiveTab('bookings')} className={`px-8 py-2.5 rounded-xl text-sm font-extrabold transition-all ${activeTab === 'bookings' ? 'bg-white shadow-md text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}>Review Deck</button>
            </div>

            {/* Content Area */}
            {activeTab === 'jobs' && (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    {/* Job Pool Filters */}
                    <div className="glass-card p-6 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-x-4 gap-y-6 items-end border-indigo-50 shadow-sm">
                        <div className="col-span-2 md:col-span-1">
                            <label className="text-[10px] font-extrabold text-slate-400 uppercase mb-1.5 block tracking-widest">Location</label>
                            <input value={jobsFilters.city} onChange={e => setJobsFilters({ ...jobsFilters, city: e.target.value })} placeholder="City..." className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 font-medium" />
                        </div>
                        <div>
                            <label className="text-[10px] font-extrabold text-slate-400 uppercase mb-1.5 block tracking-widest">Category</label>
                            <select value={jobsFilters.category} onChange={e => setJobsFilters({ ...jobsFilters, category: e.target.value })} className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl font-bold">
                                <option value="">All Streams</option>
                                <option value="General">General</option>
                                <option value="Security">Security</option>
                                <option value="Cleaning">Cleaning</option>
                                <option value="Admin">Admin</option>
                                <option value="Driver">Driver</option>
                                <option value="Porter">Porter</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-[10px] font-extrabold text-slate-400 uppercase mb-1.5 block tracking-widest">Status</label>
                            <select value={jobsFilters.is_active} onChange={e => setJobsFilters({ ...jobsFilters, is_active: e.target.value })} className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl font-bold">
                                <option value="">All</option>
                                <option value="true">Active Only</option>
                                <option value="false">Closed Only</option>
                            </select>
                        </div>
                        <div className="grid grid-cols-2 gap-2 col-span-1">
                            <div>
                                <label className="text-[10px] font-extrabold text-slate-400 uppercase mb-1.5 block tracking-widest">Start &gt;</label>
                                <input type="date" value={jobsFilters.start_date} onChange={e => setJobsFilters({ ...jobsFilters, start_date: e.target.value })} className="w-full px-2 py-2 text-[10px] bg-white border border-slate-200 rounded-xl" />
                            </div>
                            <div>
                                <label className="text-[10px] font-extrabold text-slate-400 uppercase mb-1.5 block tracking-widest">End &lt;</label>
                                <input type="date" value={jobsFilters.end_date} onChange={e => setJobsFilters({ ...jobsFilters, end_date: e.target.value })} className="w-full px-2 py-2 text-[10px] bg-white border border-slate-200 rounded-xl" />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2 col-span-1">
                            <div>
                                <label className="text-[10px] font-extrabold text-slate-400 uppercase mb-1.5 block tracking-widest">Min/Max Fee</label>
                                <input type="number" value={jobsFilters.min_fee} onChange={e => setJobsFilters({ ...jobsFilters, min_fee: e.target.value })} placeholder="Min" className="w-full px-2 py-2 text-[10px] bg-white border border-slate-200 rounded-xl" />
                            </div>
                            <div>
                                <label className="text-[10px] font-extrabold text-slate-400 uppercase mb-1.5 block tracking-widest">&nbsp;</label>
                                <input type="number" value={jobsFilters.max_fee} onChange={e => setJobsFilters({ ...jobsFilters, max_fee: e.target.value })} placeholder="Max" className="w-full px-2 py-2 text-[10px] bg-white border border-slate-200 rounded-xl" />
                            </div>
                        </div>
                        <button onClick={() => handleDownloadReport('jobs')} className="w-full py-2.5 bg-slate-800 text-white rounded-xl text-[10px] font-extrabold uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-black shadow-lg">
                            <Download size={14} /> Full Export
                        </button>
                    </div>

                    <div className="glass-card overflow-hidden shadow-xl border-slate-100">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-extrabold text-slate-400 uppercase tracking-[0.2em] cursor-pointer">
                                    <th className="px-6 py-4" onClick={() => toggleSort('jobs', 'is_active')}>Status <SortIndicator field="is_active" currentSort={jobsSort} /></th>
                                    <th className="px-6 py-4" onClick={() => toggleSort('jobs', 'description')}>Mission <SortIndicator field="description" currentSort={jobsSort} /></th>
                                    <th className="px-6 py-4" onClick={() => toggleSort('jobs', 'location')}>Location <SortIndicator field="location" currentSort={jobsSort} /></th>
                                    <th className="px-6 py-4">Active Apps</th>
                                    <th className="px-6 py-4 text-center">Occupancy</th>
                                    <th className="px-6 py-4 text-right" onClick={() => toggleSort('jobs', 'fee')}>Fee <SortIndicator field="fee" currentSort={jobsSort} /></th>
                                    <th className="px-6 py-4 text-right" onClick={() => toggleSort('jobs', 'transport')}>Transport <SortIndicator field="transport" currentSort={jobsSort} /></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {jobs.map(j => (
                                    <tr key={j.job_id} className="hover:bg-indigo-50/10 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className={`w-2 h-2 rounded-full ${j.is_active ? 'bg-emerald-500' : 'bg-slate-300'}`}></div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="font-bold text-slate-800 leading-tight">{j.description}</div>
                                            <div className="text-[9px] font-extrabold text-slate-300 uppercase tracking-[0.1em] mt-1">{j.project_id} | {j.category}</div>
                                        </td>
                                        <td className="px-6 py-4 font-bold text-slate-500 text-xs">{j.location || 'GLOBAL'}</td>
                                        <td className="px-6 py-4">
                                            <span className="bg-indigo-50 text-indigo-600 px-2.5 py-1 rounded-lg text-xs font-black shadow-sm flex items-center gap-1 w-fit">
                                                <Briefcase size={10} /> {j.worker_applied_active_count}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col items-center">
                                                <div className="w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden mb-1">
                                                    <div
                                                        className="h-full bg-indigo-500 transition-all duration-500"
                                                        style={{ width: `${(Number(j.main_quota) || 0) > 0 ? Math.min(100, ((Number(j.main_occupied) || 0) / Number(j.main_quota)) * 100) : 0}%` }}
                                                    ></div>
                                                </div>
                                                <span className="text-[10px] font-black text-indigo-600">{(j.main_occupied || 0)} / {(j.main_quota || 0)}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right font-bold text-slate-700">{formatCurrency(j.fee, j.currency)}</td>
                                        <td className="px-6 py-4 text-right font-bold text-slate-700">{formatCurrency(j.transport, j.currency)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {jobs.length === 0 && <div className="p-20 text-center text-slate-400 italic">No missions found.</div>}
                    </div>
                    <Pagination current={jobsPage} total={jobsTotalPages} onPageChange={setJobsPage} />
                </div>
            )}

            {activeTab === 'bookings' && (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    {/* Review Deck Filters */}
                    <div className="glass-card p-6 grid grid-cols-1 md:grid-cols-4 gap-4 items-end border-indigo-50">
                        <div className="relative">
                            <label className="text-[10px] font-extrabold text-slate-400 uppercase mb-1.5 block tracking-widest">Search Worker</label>
                            <Search size={14} className="absolute left-3 bottom-3 text-slate-400" />
                            <input value={bookingsFilters.worker_query} onChange={e => setBookingsFilters({ ...bookingsFilters, worker_query: e.target.value })} placeholder="Name or Phone..." className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-xl" />
                        </div>
                        <div>
                            <label className="text-[10px] font-extrabold text-slate-400 uppercase mb-1.5 block tracking-widest">Decision</label>
                            <select value={bookingsFilters.decision} onChange={e => setBookingsFilters({ ...bookingsFilters, decision: e.target.value })} className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl font-bold">
                                <option value="">All Decisions</option>
                                <option value="PENDING">PENDING</option>
                                <option value="APPROVED">APPROVED</option>
                                <option value="REJECTED">REJECTED</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-[10px] font-extrabold text-slate-400 uppercase mb-1.5 block tracking-widest">Execution status</label>
                            <select value={bookingsFilters.work_status} onChange={e => setBookingsFilters({ ...bookingsFilters, work_status: e.target.value })} className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl font-bold">
                                <option value="">All Stages</option>
                                <option value="PENDING">NOT STARTED</option>
                                <option value="ONGOING">ON GOING</option>
                                <option value="DONE">COMPLETED</option>
                                <option value="PAID">PAID OFF</option>
                            </select>
                        </div>
                        <button onClick={() => handleDownloadReport('bookings')} className="py-2 bg-emerald-600 text-white rounded-xl text-[10px] font-extrabold uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-emerald-700">
                            <Download size={14} /> XLSX Audit
                        </button>
                    </div>

                    <div className="glass-card overflow-hidden shadow-xl">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-extrabold text-slate-400 uppercase tracking-[0.2em] cursor-pointer">
                                    <th className="px-8 py-5" onClick={() => toggleSort('bookings', 'worker_name')}>Agent / Worker <SortIndicator field="worker_name" currentSort={bookingsSort} /></th>
                                    <th className="px-8 py-5" onClick={() => toggleSort('bookings', 'mission')}>Target Mission <SortIndicator field="mission" currentSort={bookingsSort} /></th>
                                    <th className="px-8 py-5 text-center" onClick={() => toggleSort('bookings', 'decision')}>Decision <SortIndicator field="decision" currentSort={bookingsSort} /></th>
                                    <th className="px-8 py-5 text-center" onClick={() => toggleSort('bookings', 'work_status')}>Execution <SortIndicator field="work_status" currentSort={bookingsSort} /></th>
                                    <th className="px-8 py-5 text-right">Control</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {bookings.map(b => (
                                    <tr key={b.booking_id} className={`hover:bg-indigo-50/10 transition-colors ${b.status === 'CANCELLED' ? 'opacity-40 grayscale' : ''}`}>
                                        <td className="px-8 py-6">
                                            <div className="font-extrabold text-slate-900">{b.worker?.full_name}</div>
                                            <div className="text-[10px] font-bold text-indigo-600 flex items-center gap-2 mt-1">
                                                {b.worker?.phone_number} {b.worker?.cv_url && <a href={`http://localhost:3000${b.worker.cv_url}`} target="_blank" className="bg-indigo-100 px-1.5 rounded flex items-center gap-0.5"><FileText size={10} /> CV</a>}
                                            </div>
                                        </td>
                                        <td className="px-8 py-6">
                                            <div className="text-sm font-bold text-slate-700">{b.job?.description}</div>
                                            <div className="text-[9px] font-extrabold text-slate-300 uppercase mt-1">{new Date(b.start_date).toLocaleDateString()} - {new Date(b.end_date).toLocaleDateString()}</div>
                                        </td>
                                        <td className="px-8 py-6 text-center">
                                            <span className={`inline-flex items-center px-4 py-1 rounded-xl text-[9px] font-black uppercase tracking-widest ${b.status === 'CANCELLED' ? 'bg-slate-100 text-slate-600' :
                                                b.decision === 'PENDING' ? 'bg-amber-50 text-amber-600 shadow-sm border border-amber-100' :
                                                    b.decision === 'APPROVED' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-rose-50 text-rose-600'
                                                }`}>
                                                {b.status === 'CANCELLED' ? 'CANCELLED' : b.decision}
                                            </span>
                                        </td>
                                        <td className="px-8 py-6 text-center">
                                            {b.decision === 'APPROVED' && b.status !== 'CANCELLED' ? (
                                                <select value={b.work_status} onChange={(e) => handleWorkStatusUpdate(b.booking_id, e.target.value)} className="text-[10px] font-black border border-slate-200 rounded-lg px-2 py-1 outline-none uppercase bg-white hover:border-indigo-500">
                                                    <option value="PENDING">NOT STARTED</option>
                                                    <option value="ONGOING">ON GOING</option>
                                                    <option value="DONE">COMPLETED</option>
                                                    <option value="PAID">PAID OFF</option>
                                                </select>
                                            ) : <span className="text-[10px] font-bold text-slate-300 uppercase italic">Reviewing...</span>}
                                        </td>
                                        <td className="px-8 py-6 text-right space-x-2">
                                            {b.decision === 'PENDING' && b.status !== 'CANCELLED' && (
                                                <div className="flex justify-end gap-1.5">
                                                    <button onClick={() => handleDecision(b.booking_id, 'MAIN')} className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-600 hover:text-white transition-all"><CheckCircle2 size={16} /></button>
                                                    <button onClick={() => handleDecision(b.booking_id, 'WAITING')} className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-600 hover:text-white transition-all"><Plus size={16} /></button>
                                                    <button onClick={() => handleDecision(b.booking_id, 'REJECT')} className="p-2.5 bg-rose-50 text-rose-600 rounded-xl hover:bg-rose-600 hover:text-white transition-all"><XCircle size={16} /></button>
                                                </div>
                                            )}
                                            {b.decision === 'APPROVED' && b.status !== 'CANCELLED' && (
                                                <button onClick={() => handleDecision(b.booking_id, 'CANCEL')} className="p-2.5 bg-slate-100 text-slate-400 rounded-xl hover:bg-rose-600 hover:text-white transition-all"><XCircle size={16} /></button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {bookings.length === 0 && <div className="p-20 text-center text-slate-400">No applications found.</div>}
                    </div>
                    <Pagination current={bookingsPage} total={bookingsTotalPages} onPageChange={setBookingsPage} />
                </div>
            )}

            {activeTab === 'reports' && (
                <div className="space-y-8 animate-in fade-in zoom-in-95 duration-500">
                    <div className="flex space-x-2 bg-slate-100 p-1.5 rounded-2xl w-fit">
                        <button onClick={() => setReportTab('matrix')} className={`px-6 py-2 rounded-xl text-xs font-black transition-all ${reportTab === 'matrix' ? 'bg-white shadow text-indigo-600' : 'text-slate-500'}`}>JOB MATRIX</button>
                        <button onClick={() => setReportTab('fees')} className={`px-6 py-2 rounded-xl text-xs font-black transition-all ${reportTab === 'fees' ? 'bg-white shadow text-emerald-600' : 'text-slate-500'}`}>PAYROLL LEDGER</button>
                        <button onClick={() => setReportTab('budget')} className={`px-6 py-2 rounded-xl text-xs font-black transition-all ${reportTab === 'budget' ? 'bg-white shadow text-amber-600' : 'text-slate-500'}`}>BUDGET OUTLOOK</button>
                    </div>

                    {reportTab === 'matrix' && (
                        <div className="space-y-6">
                            <div className="flex justify-between items-center bg-indigo-50/50 p-6 rounded-3xl border border-indigo-100">
                                <div>
                                    <h2 className="text-2xl font-black font-outfit text-indigo-900">Mission Deployment Matrix</h2>
                                    <p className="text-indigo-600/70 font-medium font-mono text-[10px] uppercase tracking-widest mt-1">Live Intelligence Hub</p>
                                </div>
                                <button onClick={() => handleDownloadReport('matrix')} className="bg-indigo-600 text-white px-8 py-3 rounded-2xl font-black shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all flex items-center gap-2">
                                    <Download size={20} /> Download Matrix
                                </button>
                            </div>

                            {/* Matrix Independent Filters */}
                            <div className="glass-card p-4 grid grid-cols-2 md:grid-cols-5 gap-4 items-end border-indigo-50 shadow-sm">
                                <div>
                                    <label className="text-[9px] font-black text-slate-400 uppercase mb-1 block">City</label>
                                    <input value={matrixFilters.city} onChange={e => setMatrixFilters({ ...matrixFilters, city: e.target.value })} placeholder="Filter city..." className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg" />
                                </div>
                                <div>
                                    <label className="text-[9px] font-black text-slate-400 uppercase mb-1 block">Category</label>
                                    <select value={matrixFilters.category} onChange={e => setMatrixFilters({ ...matrixFilters, category: e.target.value })} className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg font-bold">
                                        <option value="">All Streams</option>
                                        <option value="General">General</option>
                                        <option value="Security">Security</option>
                                        <option value="Cleaning">Cleaning</option>
                                        <option value="Admin">Admin</option>
                                        <option value="Driver">Driver</option>
                                        <option value="Porter">Porter</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-[9px] font-black text-slate-400 uppercase mb-1 block">Status</label>
                                    <select value={matrixFilters.is_active} onChange={e => setMatrixFilters({ ...matrixFilters, is_active: e.target.value })} className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg font-bold">
                                        <option value="">All</option>
                                        <option value="true">Active Only</option>
                                        <option value="false">Closed Only</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-[9px] font-black text-slate-400 uppercase mb-1 block">Min Fee</label>
                                    <input type="number" value={matrixFilters.min_fee} onChange={e => setMatrixFilters({ ...matrixFilters, min_fee: e.target.value })} placeholder="Min" className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg" />
                                </div>
                                <div>
                                    <label className="text-[9px] font-black text-slate-400 uppercase mb-1 block">Max Fee</label>
                                    <input type="number" value={matrixFilters.max_fee} onChange={e => setMatrixFilters({ ...matrixFilters, max_fee: e.target.value })} placeholder="Max" className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg" />
                                </div>
                            </div>

                            <div className="glass-card overflow-hidden shadow-xl border-slate-100">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-slate-50/50 border-b border-slate-100 text-[9px] font-black text-slate-400 uppercase tracking-widest cursor-pointer">
                                            <th className="px-6 py-4" onClick={() => toggleSort('matrix', 'project_id')}>Ref ID <SortIndicator field="project_id" currentSort={matrixSort} /></th>
                                            <th className="px-6 py-4" onClick={() => toggleSort('matrix', 'description')}>Target Job <SortIndicator field="description" currentSort={matrixSort} /></th>
                                            <th className="px-6 py-4" onClick={() => toggleSort('matrix', 'start_date')}>Period <SortIndicator field="start_date" currentSort={matrixSort} /></th>
                                            <th className="px-6 py-4 text-center">M/W Quota</th>
                                            <th className="px-6 py-4 text-right" onClick={() => toggleSort('matrix', 'fee')}>Fee <SortIndicator field="fee" currentSort={matrixSort} /></th>
                                            <th className="px-6 py-4 text-right" onClick={() => toggleSort('matrix', 'transport')}>Transport <SortIndicator field="transport" currentSort={matrixSort} /></th>
                                            <th className="px-6 py-4 text-right">Total</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50">
                                        {matrixJobs.map(j => (
                                            <tr key={j.job_id} className="hover:bg-indigo-50/30 transition-colors">
                                                <td className="px-6 py-4 font-mono text-[10px] font-bold text-slate-400">{j.project_id}</td>
                                                <td className="px-6 py-4 font-bold text-slate-700">{j.description}</td>
                                                <td className="px-6 py-4 text-[10px] font-bold text-slate-500 whitespace-nowrap">{new Date(j.start_date).toLocaleDateString()} &rarr; {new Date(j.end_date).toLocaleDateString()}</td>
                                                <td className="px-6 py-4 text-center font-black text-indigo-600">{j.main_quota} <span className="text-slate-200">/</span> {j.waiting_quota}</td>
                                                <td className="px-6 py-4 text-right font-bold text-slate-600">{formatCurrency(j.fee, j.currency)}</td>
                                                <td className="px-6 py-4 text-right font-bold text-slate-600">{formatCurrency(j.transport, j.currency)}</td>
                                                <td className="px-6 py-4 text-right font-black text-indigo-900">{formatCurrency((Number(j.fee) || 0) + (Number(j.transport) || 0), j.currency)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                {matrixJobs.length === 0 && <div className="p-10 text-center text-slate-400">No matrix data found.</div>}
                            </div>
                            <Pagination current={matrixPage} total={matrixTotalPages} onPageChange={setMatrixPage} />
                        </div>
                    )}

                    {reportTab === 'fees' && (
                        <div className="space-y-6">
                            <div className="flex justify-between items-center bg-emerald-50/50 p-6 rounded-3xl border border-emerald-100">
                                <div>
                                    <h2 className="text-2xl font-black font-outfit text-emerald-900">Payroll Ledger Preview</h2>
                                    <p className="text-emerald-600/70 font-medium font-mono text-[10px] uppercase tracking-widest mt-1">Settlement Stream</p>
                                </div>
                                <button onClick={() => handleDownloadReport('ledger')} className="bg-emerald-600 text-white px-8 py-3 rounded-2xl font-black shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-all flex items-center gap-2">
                                    <Download size={20} /> Export Audit
                                </button>
                            </div>

                            {/* Ledger Independent Filters */}
                            <div className="glass-card p-4 grid grid-cols-1 md:grid-cols-3 gap-4 items-end border-emerald-50 shadow-sm">
                                <div>
                                    <label className="text-[9px] font-black text-slate-400 uppercase mb-1 block">Worker Search</label>
                                    <input value={ledgerFilters.worker_query} onChange={e => setLedgerFilters({ ...ledgerFilters, worker_query: e.target.value })} placeholder="Name or phone..." className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg" />
                                </div>
                                <div>
                                    <label className="text-[9px] font-black text-slate-400 uppercase mb-1 block">Decision</label>
                                    <select value={ledgerFilters.decision} onChange={e => setLedgerFilters({ ...ledgerFilters, decision: e.target.value })} className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg font-bold">
                                        <option value="">All</option>
                                        <option value="PENDING">PENDING</option>
                                        <option value="APPROVED">APPROVED</option>
                                        <option value="REJECTED">REJECTED</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-[9px] font-black text-slate-400 uppercase mb-1 block">Work Status</label>
                                    <select value={ledgerFilters.work_status} onChange={e => setLedgerFilters({ ...ledgerFilters, work_status: e.target.value })} className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg font-bold">
                                        <option value="">All Stages</option>
                                        <option value="PENDING">NOT STARTED</option>
                                        <option value="ONGOING">ON GOING</option>
                                        <option value="DONE">COMPLETED</option>
                                        <option value="PAID">PAID OFF</option>
                                    </select>
                                </div>
                            </div>

                            <div className="glass-card overflow-hidden shadow-xl border-slate-100">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-slate-50/50 border-b border-slate-100 text-[9px] font-black text-slate-400 uppercase tracking-widest cursor-pointer">
                                            <th className="px-6 py-4" onClick={() => toggleSort('ledger', 'worker_name')}>Agent Name <SortIndicator field="worker_name" currentSort={ledgerSort} /></th>
                                            <th className="px-6 py-4" onClick={() => toggleSort('ledger', 'mission')}>Job Target <SortIndicator field="mission" currentSort={ledgerSort} /></th>
                                            <th className="px-6 py-4 text-center" onClick={() => toggleSort('ledger', 'decision')}>Decision <SortIndicator field="decision" currentSort={ledgerSort} /></th>
                                            <th className="px-6 py-4 text-center" onClick={() => toggleSort('ledger', 'work_status')}>Work Stage <SortIndicator field="work_status" currentSort={ledgerSort} /></th>
                                            <th className="px-6 py-4 text-right" onClick={() => toggleSort('ledger', 'fee')}>Fee <SortIndicator field="fee" currentSort={ledgerSort} /></th>
                                            <th className="px-6 py-4 text-right" onClick={() => toggleSort('ledger', 'transport')}>Transport <SortIndicator field="transport" currentSort={ledgerSort} /></th>
                                            <th className="px-6 py-4 text-right">Total</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50">
                                        {ledgerBookings.map(b => (
                                            <tr key={b.booking_id} className="hover:bg-emerald-50/30 transition-colors">
                                                <td className="px-6 py-4">
                                                    <div className="font-bold text-slate-900">{b.worker?.full_name}</div>
                                                    <div className="text-[9px] text-slate-400 font-bold">{b.worker?.phone_number}</div>
                                                </td>
                                                <td className="px-6 py-4 font-bold text-slate-600 text-xs">{b.job?.description}</td>
                                                <td className="px-6 py-4 text-center">
                                                    <span className="text-[9px] font-black uppercase text-slate-400 border px-2 py-0.5 rounded-lg">{b.decision}</span>
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-lg ${b.work_status === 'PAID' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{b.work_status || 'PENDING'}</span>
                                                </td>
                                                <td className="px-6 py-4 text-right font-bold text-slate-700">{formatCurrency(b.job?.fee || 0, b.job?.currency)}</td>
                                                <td className="px-6 py-4 text-right font-bold text-slate-700">{formatCurrency(b.job?.transport || 0, b.job?.currency)}</td>
                                                <td className="px-6 py-4 text-right font-black text-slate-800">{formatCurrency((Number(b.job?.fee) || 0) + (Number(b.job?.transport) || 0), b.job?.currency)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                {ledgerBookings.length === 0 && <div className="p-10 text-center text-slate-400">No ledger data found.</div>}
                            </div>
                            <Pagination current={ledgerPage} total={ledgerTotalPages} onPageChange={setLedgerPage} />
                        </div>
                    )}


                    {reportTab === 'budget' && (
                        <div className="space-y-6">
                            <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-amber-50/50 p-8 rounded-3xl border border-amber-100 gap-6">
                                <div className="space-y-2">
                                    <h2 className="text-2xl font-black font-outfit text-amber-900">Total Commitment Forecasting</h2>
                                    <p className="text-amber-600/70 font-medium font-mono text-[10px] uppercase tracking-widest mt-1">Fiscal Strategy Hub</p>
                                </div>
                                <div className="flex items-end gap-3">
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-black text-amber-700 uppercase">Cycle Start</label>
                                        <input type="date" id="forecast-start" className="block px-4 py-2 bg-white border border-amber-200 rounded-xl" />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-black text-amber-700 uppercase">Cycle End</label>
                                        <input type="date" id="forecast-end" className="block px-4 py-2 bg-white border border-amber-200 rounded-xl" />
                                    </div>
                                    <button
                                        onClick={() => handleDownloadReport('budget', {
                                            start: (document.getElementById('forecast-start') as HTMLInputElement).value,
                                            end: (document.getElementById('forecast-end') as HTMLInputElement).value
                                        })}
                                        className="bg-amber-600 text-white px-8 py-3 rounded-2xl font-black shadow-lg shadow-amber-200 hover:bg-amber-700 transition-all flex items-center gap-2"
                                    >
                                        <Download size={20} /> Generate Forecast
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="glass-card p-8 space-y-2 bg-gradient-to-br from-amber-50 to-white">
                                    <div className="text-[9px] font-black text-amber-600 uppercase tracking-widest">Active Quota Capacity</div>
                                    <div className="text-3xl font-black font-outfit text-slate-900">{jobs.reduce((acc, j) => acc + (Number(j.main_quota) || 0), 0)}</div>
                                    <div className="text-[10px] font-bold text-slate-400">Total Main seats available in pool</div>
                                </div>
                                <div className="glass-card p-8 space-y-2">
                                    <div className="text-[9px] font-black text-indigo-600 uppercase tracking-widest">App Engagement</div>
                                    <div className="text-3xl font-black font-outfit text-slate-900">{jobs.reduce((acc, j) => acc + (Number(j.worker_applied_active_count) || 0), 0)}</div>
                                    <div className="text-[10px] font-bold text-slate-400">Total active applications processed</div>
                                </div>
                                <div className="glass-card p-8 space-y-2">
                                    <div className="text-[9px] font-black text-emerald-600 uppercase tracking-widest">Global Est. Budget</div>
                                    <div className="text-3xl font-black font-outfit text-slate-900">Rp {jobs.reduce((acc, j) => acc + ((Number(j.fee) || 0) * (Number(j.main_quota) || 0)), 0).toLocaleString()}</div>
                                    <div className="text-[10px] font-bold text-slate-400">Full capacity financial commitment</div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
