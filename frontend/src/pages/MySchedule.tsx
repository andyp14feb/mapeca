import React, { useState, useEffect } from 'react';
import { workerService } from '../services/api';
import { Calendar, Clock, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

export const MySchedule: React.FC = () => {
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
                setError("Failed to load your schedule. Please try again later.");
            })
            .finally(() => setLoading(false));
    }, []);


    if (loading) return <div className="text-center py-20 text-slate-500">Loading your schedule...</div>;

    if (error) return (
        <div className="max-w-md mx-auto mt-20 p-6 glass-card text-center space-y-4">
            <XCircle size={48} className="text-red-500 mx-auto" />
            <h2 className="text-xl font-bold">Error</h2>
            <p className="text-slate-500">{error}</p>
        </div>
    );

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold font-outfit">My Schedule</h1>
                <p className="text-slate-500">Track your applications and upcoming assignments.</p>
            </div>

            {bookings.length === 0 ? (
                <div className="glass-card p-20 text-center space-y-4">
                    <AlertCircle size={48} className="text-slate-300 mx-auto" />
                    <h2 className="text-xl font-bold text-slate-800">No applications yet</h2>
                    <p className="text-slate-500">Go to available jobs to find your next opportunity.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4">
                    {bookings.map((booking) => (
                        <div key={booking.booking_id} className="glass-card p-6 flex flex-col md:flex-row justify-between items-center gap-6">
                            <div className="flex-grow space-y-2 text-center md:text-left">
                                <h3 className="font-bold text-lg text-slate-900">
                                    {booking.job?.description || 'Job assignment'}
                                </h3>
                                <div className="flex items-center justify-center md:justify-start text-slate-500 text-sm gap-4">
                                    <span className="flex items-center gap-1">
                                        <Calendar size={14} />
                                        {new Date(booking.start_date).toLocaleDateString()} - {new Date(booking.end_date).toLocaleDateString()}
                                    </span>
                                    <span className="flex items-center gap-1">
                                        Project: {booking.job?.project_id}
                                    </span>
                                </div>
                            </div>

                            <div className="flex flex-col items-center md:items-end gap-2">
                                <div className={`inline-flex items-center px-4 py-1.5 rounded-full text-sm font-bold ${booking.status === 'CANCELLED' ? 'bg-slate-100 text-slate-600' :
                                    booking.decision === 'PENDING' ? 'bg-amber-50 text-amber-600 border border-amber-100' :
                                        booking.decision === 'APPROVED' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' :
                                            'bg-red-50 text-red-600 border border-red-100'
                                    }`}>
                                    {booking.status === 'CANCELLED' ? (
                                        <><XCircle size={14} className="mr-2" /> CANCELLED</>
                                    ) : booking.decision === 'APPROVED' ? (
                                        <><CheckCircle size={14} className="mr-2" /> {booking.status === 'MAIN' ? 'CONFIRMED' : 'WAITING LIST'}</>
                                    ) : booking.decision === 'PENDING' ? (
                                        <><Clock size={14} className="mr-2" /> PENDING REVIEW</>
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
            )}
        </div>
    );
};
