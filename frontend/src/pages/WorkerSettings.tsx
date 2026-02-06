import React, { useState, useEffect } from 'react';
import { workerService } from '../services/api';
import { User, Phone, Mail, Lock, FileText, Save, CheckCircle, AlertCircle, Upload } from 'lucide-react';

export const WorkerSettings: React.FC = () => {
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const [profile, setProfile] = useState({
        full_name: '',
        phone_number: '',
        email: '',
        passport_number: '',
        new_password: '',
        cv_url: ''
    });

    useEffect(() => {
        workerService.getMe().then(res => {
            setProfile({
                full_name: res.data.full_name,
                phone_number: res.data.phone_number,
                email: res.data.email || '',
                passport_number: '', // Don't show sensitive data
                new_password: '',
                cv_url: res.data.cv_url || ''
            });
        }).catch(err => console.error(err));
    }, []);

    const handleUpdateProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setSuccess(null);

        try {
            await workerService.updateProfile({
                full_name: profile.full_name,
                phone_number: profile.phone_number,
                email: profile.email || undefined,
                passport_number: profile.passport_number || undefined,
                new_password: profile.new_password || undefined
            });
            setSuccess("Profile updated successfully!");
            setProfile(prev => ({ ...prev, new_password: '', passport_number: '' }));
        } catch (err: any) {
            setError(err.response?.data?.detail || "Failed to update profile");
        } finally {
            setLoading(false);
        }
    };

    const [cvFile, setCvFile] = useState<File | null>(null);
    const [cvLoading, setCvLoading] = useState(false);

    const handleUploadCV = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!cvFile) return;

        setCvLoading(true);
        setError(null);
        setSuccess(null);

        try {
            const res = await workerService.updateCV(cvFile);
            setProfile(prev => ({ ...prev, cv_url: res.data.cv_url }));
            setSuccess("CV updated successfully!");
            setCvFile(null);
        } catch (err: any) {
            setError(err.response?.data?.detail || "Failed to upload CV");
        } finally {
            setCvLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-10 pb-20">
            <div>
                <h1 className="text-3xl font-bold font-outfit text-slate-900">Account Settings</h1>
                <p className="text-slate-500 font-medium">Manage your profile and authentication details.</p>
            </div>

            {(success || error) && (
                <div className={`p-4 rounded-xl flex items-center gap-3 border ${success ? 'bg-emerald-50 border-emerald-100 text-emerald-800' : 'bg-rose-50 border-rose-100 text-rose-800'}`}>
                    {success ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
                    <span className="font-bold">{success || error}</span>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Profile Form */}
                <div className="md:col-span-2 space-y-8">
                    <form onSubmit={handleUpdateProfile} className="glass-card p-8 space-y-6">
                        <div className="flex items-center gap-2 border-b border-slate-100 pb-4 mb-2">
                            <User className="text-indigo-600" size={20} />
                            <h2 className="text-xl font-bold text-slate-800">Basic Information</h2>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-500 uppercase ml-1">Full Name</label>
                                <div className="relative">
                                    <User className="absolute left-3 top-3 text-slate-400" size={18} />
                                    <input
                                        required
                                        className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                        value={profile.full_name}
                                        onChange={e => setProfile({ ...profile, full_name: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-500 uppercase ml-1">Phone Number</label>
                                <div className="relative">
                                    <Phone className="absolute left-3 top-3 text-slate-400" size={18} />
                                    <input
                                        required
                                        className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                        value={profile.phone_number}
                                        onChange={e => setProfile({ ...profile, phone_number: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="md:col-span-2 space-y-1">
                                <label className="text-xs font-bold text-slate-500 uppercase ml-1">Email (Optional)</label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-3 text-slate-400" size={18} />
                                    <input
                                        type="email"
                                        className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                        value={profile.email}
                                        onChange={e => setProfile({ ...profile, email: e.target.value })}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 border-b border-slate-100 pb-4 mt-8 mb-2">
                            <Lock className="text-indigo-600" size={20} />
                            <h2 className="text-xl font-bold text-slate-800">Security</h2>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-500 uppercase ml-1">Update Passport No.</label>
                                <div className="relative">
                                    <FileText className="absolute left-3 top-3 text-slate-400" size={18} />
                                    <input
                                        placeholder="Keep empty to stay same"
                                        className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                        value={profile.passport_number}
                                        onChange={e => setProfile({ ...profile, passport_number: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-500 uppercase ml-1">New Password</label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-3 text-slate-400" size={18} />
                                    <input
                                        type="password"
                                        placeholder="Min. 8 characters"
                                        className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                        value={profile.new_password}
                                        onChange={e => setProfile({ ...profile, new_password: e.target.value })}
                                    />
                                </div>
                            </div>
                        </div>

                        <button
                            disabled={loading || cvLoading}
                            className="btn-primary w-full py-3 flex items-center justify-center gap-2"
                        >
                            <Save size={18} />
                            {loading ? 'Saving Changes...' : 'Save All Profile Changes'}
                        </button>
                    </form>
                </div>

                {/* CV Section */}
                <div className="space-y-8">
                    <div className="glass-card p-8 flex flex-col items-center text-center space-y-6">
                        <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center">
                            <FileText size={32} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold">My Document</h2>
                            <p className="text-xs text-slate-500 mt-1">Update your Curriculum Vitae (CV) regularly to increase approval chances.</p>
                        </div>

                        {profile.cv_url && (
                            <a
                                href={profile.cv_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full py-2 bg-slate-50 text-slate-700 font-bold text-sm border border-slate-200 rounded-lg hover:bg-white transition-all flex items-center justify-center gap-2"
                            >
                                <Upload size={14} /> View Current CV
                            </a>
                        )}

                        <form onSubmit={handleUploadCV} className="w-full space-y-4 pt-4 border-t border-slate-100">
                            <div className="relative group cursor-pointer">
                                <input
                                    type="file"
                                    required
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                    onChange={e => setCvFile(e.target.files?.[0] || null)}
                                />
                                <div className={`py-4 border-2 border-dashed rounded-xl flex flex-col items-center gap-2 transition-all ${cvFile ? 'border-indigo-400 bg-indigo-50/50' : 'border-slate-200 group-hover:border-indigo-300'}`}>
                                    <Upload size={20} className={cvFile ? 'text-indigo-600' : 'text-slate-400'} />
                                    <span className="text-xs font-bold text-slate-600 truncate max-w-[150px]">
                                        {cvFile ? cvFile.name : 'Choose new CV file'}
                                    </span>
                                </div>
                            </div>
                            <button
                                type="submit"
                                disabled={!cvFile || cvLoading}
                                className={`w-full py-2 rounded-lg font-bold text-sm transition-all ${!cvFile ? 'bg-slate-100 text-slate-400' : 'bg-indigo-600 text-white shadow-md hover:bg-indigo-700'}`}
                            >
                                {cvLoading ? 'Uploading...' : 'Update CV File'}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};
