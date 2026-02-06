import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Calendar, UserCheck, Lock } from 'lucide-react';
import { workerService } from '../services/api';

export const Home: React.FC = () => {
    const [cms, setCms] = useState({
        hero_title: 'Ramadan Operations',
        hero_subtitle: 'Simplified',
        hero_description: 'Join the thecompany team. Find, apply, and manage your work schedule during the holy month with ease.',
        feature_1_title: 'Smart Scheduling',
        feature_1_desc: 'Our system automatically prevents double-bookings, ensuring a fair shift distribution for everyone.',
        feature_2_title: 'Self-Service',
        feature_2_desc: 'Apply directly through our portal. No more waiting for WhatsApp confirmations to know your status.',
        feature_3_title: 'Secure Access',
        feature_3_desc: 'Your data is protected. Use your phone and passport number to access your unique worker portal.'
    });

    useEffect(() => {
        workerService.getPublicSettings()
            .then(res => {
                setCms({
                    hero_title: res.data.hero_title,
                    hero_subtitle: res.data.hero_subtitle,
                    hero_description: res.data.hero_description,
                    feature_1_title: res.data.feature_1_title,
                    feature_1_desc: res.data.feature_1_desc,
                    feature_2_title: res.data.feature_2_title,
                    feature_2_desc: res.data.feature_2_desc,
                    feature_3_title: res.data.feature_3_title,
                    feature_3_desc: res.data.feature_3_desc
                });
            })
            .catch(err => console.error('Failed to load CMS from server, using defaults'));
    }, []);

    return (
        <div className="space-y-20 py-10">
            <section className="text-center space-y-6">
                <h1 className="text-5xl md:text-6xl font-extrabold text-slate-900 tracking-tight font-outfit">
                    {cms.hero_title} <br />
                    <span className="text-indigo-600">{cms.hero_subtitle}</span>
                </h1>
                <p className="max-w-2xl mx-auto text-xl text-slate-600">
                    {cms.hero_description}
                </p>
                <div className="flex justify-center gap-4">
                    <Link to="/jobs" className="btn-primary space-x-2 px-8 py-3 text-lg">
                        <span>Find Jobs</span>
                        <ChevronRight size={20} />
                    </Link>
                    {localStorage.getItem('role') === 'worker' ? (
                        <Link to="/schedule" className="inline-flex items-center justify-center px-8 py-3 border border-indigo-300 text-lg font-medium rounded-md text-indigo-700 bg-indigo-50 hover:bg-indigo-100 transition-all">
                            View My Schedule
                        </Link>
                    ) : (
                        <Link to="/worker/register" className="inline-flex items-center justify-center px-8 py-3 border border-slate-300 text-lg font-medium rounded-md text-slate-700 bg-white hover:bg-slate-50 transition-all">
                            Join the Pool
                        </Link>
                    )}
                </div>
            </section>

            <section className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="glass-card p-8 space-y-4">
                    <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-lg flex items-center justify-center mb-4">
                        <Calendar size={24} />
                    </div>
                    <h3 className="text-xl font-bold">{cms.feature_1_title}</h3>
                    <p className="text-slate-600">
                        {cms.feature_1_desc}
                    </p>
                </div>
                <div className="glass-card p-8 space-y-4">
                    <div className="w-12 h-12 bg-violet-100 text-violet-600 rounded-lg flex items-center justify-center mb-4">
                        <UserCheck size={24} />
                    </div>
                    <h3 className="text-xl font-bold">{cms.feature_2_title}</h3>
                    <p className="text-slate-600">
                        {cms.feature_2_desc}
                    </p>
                </div>
                <div className="glass-card p-8 space-y-4">
                    <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-lg flex items-center justify-center mb-4">
                        <Lock size={24} />
                    </div>
                    <h3 className="text-xl font-bold">{cms.feature_3_title}</h3>
                    <p className="text-slate-600">
                        {cms.feature_3_desc}
                    </p>
                </div>
            </section>
        </div>
    );
};
