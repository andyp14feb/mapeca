import React, { useState, useEffect } from 'react';
import { workerService } from '../services/api';
import { Calendar, Clock, CheckCircle, XCircle, Briefcase, CreditCard, PlayCircle } from 'lucide-react';

export const MyApplications: React.FC = () => {
    const [bookings, setBookings] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        workerService.getMyBookings()
            .then(res => {
                setBookings(res.data);
                setError(null);
            })
            .catch(err => {
                console.error(err);
                setError("Failed to load your applications. Please try again later.");
            })
            .finally(() => setLoading(false));
    }, []);

    const getWorkStatusBadge = (status: string) => {
        switch (status) {
            case 'ONGOING':
                return <span className="flex items-center gap-1 bg-blue-50 text-blue-600 px-2 py-0.5 rounded text-[10px] font-bold border border-blue-100"><PlayCircle size={10} /> ONGOING</span>;
            case 'DONE':
                return <span className="flex items-center gap-1 bg-purple-50 text-purple-600 px-2 py-0.5 rounded text-[10px] font-bold border border-purple-100"><CheckCircle size={10} /> DONE</span>;
            case 'PAID':
                return <span className="flex items-center gap-1 bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded text-[10px] font-bold border border-emerald-100"><CreditCard size={10} /> PAID</span>;
            default:
                return null;
        }
    };

    if (loading) return <div className="text-center py-20 text-slate-500 font-medium">Loading your applications...</div>;

    if (error) return (
        <div className="max-w-md mx-auto mt-20 p-6 glass-card text-center space-y-4">
            <XCircle size={48} className="text-red-500 mx-auto" />
            <h2 className="text-xl font-bold">Error</h2>
            <p className="text-slate-500">{error}</p>
        </div>
    );

    const categories = {
        approved: bookings.filter(b => b.decision === 'APPROVED' && b.status === 'MAIN'),
        waitingList: bookings.filter(b => b.decision === 'APPROVED' && b.status === 'WAITING'),
        pending: bookings.filter(b => b.decision === 'PENDING' && b.status !== 'CANCELLED'),
        rejected: bookings.filter(b => b.decision === 'REJECTED' || b.status === 'CANCELLED')
    };

    const renderBookingList = (list: any[], title: string, colorClass: string) => {
        if (list.length === 0) return null;
        return (
            <div className="space-y-4">
                <h2 className={`text-lg font-bold flex items-center gap-2 ${colorClass}`}>
                    <div className={`w-2 h-2 rounded-full ${colorClass.replace('text-', 'bg-')}`}></div>
                    {title} ({list.length})
                </h2>
                <div className="grid grid-cols-1 gap-4">
                    {list.map((booking) => (
                        <div key={booking.booking_id} className="glass-card hover-glow p-6 flex flex-col md:flex-row justify-between items-center gap-6 border-l-4 border-l-current transition-all">
                            <div className="flex-grow space-y-2 text-center md:text-left">
                                <div className="flex items-center justify-center md:justify-start gap-3">
                                    <h3 className="font-bold text-lg text-slate-900">
                                        {booking.job?.description || 'Job assignment'}
                                    </h3>
                                    {getWorkStatusBadge(booking.work_status)}
                                </div>
                                <div className="flex flex-wrap items-center justify-center md:justify-start text-slate-500 text-sm gap-4">
                                    <span className="flex items-center gap-1">
                                        <Calendar size={14} className="text-indigo-400" />
                                        {new Date(booking.start_date).toLocaleDateString()} - {new Date(booking.end_date).toLocaleDateString()}
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <Briefcase size={14} className="text-indigo-400" />
                                        ID: {booking.job?.project_id}
                                    </span>
                                    {booking.job?.fee && (
                                        <span className="font-bold text-indigo-600">
                                            {booking.job.currency} {booking.job.fee.toLocaleString()}
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="flex flex-col items-center md:items-end gap-2">
                                <div className={`inline-flex items-center px-4 py-1.5 rounded-full text-sm font-bold shadow-sm ${booking.status === 'CANCELLED' ? 'bg-slate-100 text-slate-600' :
                                    booking.decision === 'PENDING' ? 'bg-amber-50 text-amber-600 border border-amber-100' :
                                        booking.decision === 'APPROVED' ? 'bg-indigo-50 text-indigo-600 border border-indigo-100' :
                                            'bg-rose-50 text-rose-600 border border-rose-100'
                                    }`}>
                                    {booking.status === 'CANCELLED' ? (
                                        <><XCircle size={14} className="mr-2" /> CANCELLED</>
                                    ) : booking.decision === 'APPROVED' ? (
                                        <><CheckCircle size={14} className="mr-2" /> {booking.status === 'MAIN' ? 'APPROVED' : 'WAITING LIST'}</>
                                    ) : booking.decision === 'PENDING' ? (
                                        <><Clock size={14} className="mr-2" /> WAITING FOR APPROVAL</>
                                    ) : (
                                        <><XCircle size={14} className="mr-2" /> REJECTED</>
                                    )}
                                </div>
                                <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                                    Applied on {new Date(booking.created_at).toLocaleDateString()}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-12">
            <div>
                <h1 className="text-4xl font-extrabold font-outfit text-slate-900 border-b-4 border-indigo-600 inline-block pb-2 mb-2">My Applications</h1>
                <p className="text-slate-500 font-medium">Manage and track all your job applications in one place.</p>
            </div>

            {bookings.length === 0 ? (
                <div className="glass-card p-24 text-center space-y-4">
                    <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-6 text-slate-300">
                        <Briefcase size={40} />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-800">No applications yet</h2>
                    <p className="text-slate-500 max-w-sm mx-auto">Explore available jobs and start applying to see them here.</p>
                    <button className="btn-primary px-8 py-3 rounded-xl mt-4" onClick={() => window.location.href = '/jobs'}>
                        Browse Jobs
                    </button>
                </div>
            ) : (
                <div className="space-y-16">
                    {renderBookingList(categories.approved, "Approved Jobs", "text-indigo-600")}
                    {renderBookingList(categories.waitingList, "Waiting List", "text-amber-600")}
                    {renderBookingList(categories.pending, "Waiting for Approval", "text-slate-600")}
                    {renderBookingList(categories.rejected, "Rejected / Cancelled", "text-rose-400 opacity-80")}
                </div>
            )}
        </div>
    );
};
