import React, { useState, useEffect } from 'react';
import { adminService } from '../services/api';
import { Settings, Save, User, Key, UserPlus, Info, Tag, Plus, Check, X, Shield, Lock, LayoutDashboard } from 'lucide-react';

export const AdminSettings: React.FC = () => {
    const [loading, setLoading] = useState(false);
    const [settings, setSettings] = useState({
        max_applied_jobs: 5,
        max_booked_jobs: 3,
        hero_title: '',
        hero_subtitle: '',
        hero_description: '',
        feature_1_title: '',
        feature_1_desc: '',
        feature_2_title: '',
        feature_2_desc: '',
        feature_3_title: '',
        feature_3_desc: '',
        footer_text: ''
    });

    // Profile update state
    const [profile, setProfile] = useState({
        username: '',
        email: '',
        password: '',
        confirm_password: ''
    });

    // New admin state
    const [newAdmin, setNewAdmin] = useState({
        username: '',
        email: '',
        password: '',
        role: 'ADMIN'
    });

    // Categories state
    const [categories, setCategories] = useState<any[]>([]);
    const [newCategoryName, setNewCategoryName] = useState('');

    const fetchSettings = async () => {
        try {
            const [settingsRes, catsRes] = await Promise.all([
                adminService.getSettings(),
                adminService.getCategories()
            ]);
            setSettings({
                max_applied_jobs: settingsRes.data.max_applied_jobs,
                max_booked_jobs: settingsRes.data.max_booked_jobs,
                hero_title: settingsRes.data.hero_title,
                hero_subtitle: settingsRes.data.hero_subtitle,
                hero_description: settingsRes.data.hero_description,
                feature_1_title: settingsRes.data.feature_1_title,
                feature_1_desc: settingsRes.data.feature_1_desc,
                feature_2_title: settingsRes.data.feature_2_title,
                feature_2_desc: settingsRes.data.feature_2_desc,
                feature_3_title: settingsRes.data.feature_3_title,
                feature_3_desc: settingsRes.data.feature_3_desc,
                footer_text: settingsRes.data.footer_text
            });
            setCategories(catsRes.data);
        } catch (err) {
            console.error('Failed to fetch data');
        }
    };

    useEffect(() => {
        fetchSettings();
    }, []);

    const handleUpdateSettings = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            await adminService.updateSettings(settings);
            alert('Settings updated successfully!');
        } catch (err: any) {
            alert(err.response?.data?.detail || 'Failed to update settings');
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        if (profile.password && profile.password !== profile.confirm_password) {
            alert('Passwords do not match');
            return;
        }

        setLoading(true);
        try {
            const updateData: any = {};
            if (profile.username) updateData.username = profile.username;
            if (profile.email) updateData.email = profile.email;
            if (profile.password) updateData.password = profile.password;

            await adminService.updateProfile(updateData);
            alert('Profile updated successfully!');
            setProfile({ ...profile, password: '', confirm_password: '' });
        } catch (err: any) {
            alert(err.response?.data?.detail || 'Failed to update profile');
        } finally {
            setLoading(false);
        }
    };

    const handleCreateAdmin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            await adminService.createNewAdmin(newAdmin);
            alert('New admin created successfully!');
            setNewAdmin({ username: '', email: '', password: '', role: 'ADMIN' });
        } catch (err: any) {
            alert(err.response?.data?.detail || 'Failed to create admin (Maybe you are not a Superadmin?)');
        } finally {
            setLoading(false);
        }
    };

    const handleAddCategory = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newCategoryName.trim()) return;
        setLoading(true);
        try {
            await adminService.createCategory({ name: newCategoryName, is_active: true });
            setNewCategoryName('');
            fetchSettings();
        } catch (err: any) {
            alert(err.response?.data?.detail || 'Failed to add category');
        } finally {
            setLoading(false);
        }
    };

    const toggleCategoryStatus = async (cat: any) => {
        setLoading(true);
        try {
            await adminService.updateCategory(cat.id, { ...cat, is_active: !cat.is_active });
            fetchSettings();
        } catch (err: any) {
            alert(err.response?.data?.detail || 'Failed to update category');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-10 pb-20">
            <div className="flex items-center gap-3">
                <Settings size={32} className="text-indigo-600" />
                <h1 className="text-3xl font-bold font-outfit text-indigo-900">Global Settings</h1>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Global Settings Section */}
                <div className="glass-card p-8 space-y-6">
                    <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
                        <Settings className="text-slate-400" size={20} />
                        <h2 className="text-xl font-bold text-slate-800">Job Limits</h2>
                    </div>

                    <form onSubmit={handleUpdateSettings} className="space-y-4">
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Max Applied Jobs (Pending)</label>
                            <input
                                type="number"
                                value={settings.max_applied_jobs}
                                onChange={e => setSettings({ ...settings, max_applied_jobs: parseInt(e.target.value) || 0 })}
                                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                            />
                            <p className="text-xs text-slate-400 mt-1">Maximum number of pending applications a worker can have.</p>
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Max Booked Jobs (Confirmed)</label>
                            <input
                                type="number"
                                value={settings.max_booked_jobs}
                                onChange={e => setSettings({ ...settings, max_booked_jobs: parseInt(e.target.value) || 0 })}
                                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                            />
                            <p className="text-xs text-slate-400 mt-1">Maximum number of approved bookings a worker can have.</p>
                        </div>
                        <button disabled={loading} type="submit" className="flex items-center justify-center gap-2 btn-primary w-full py-2">
                            <Save size={18} />
                            Save Config
                        </button>
                    </form>
                </div>

                {/* Profile Update Section */}
                <div className="glass-card p-8 space-y-6">
                    <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
                        <User className="text-slate-400" size={20} />
                        <h2 className="text-xl font-bold text-slate-800">My Profile</h2>
                    </div>

                    <form onSubmit={handleUpdateProfile} className="space-y-4">
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Update Username</label>
                            <input
                                type="text"
                                placeholder="Keep empty to stay the same"
                                value={profile.username}
                                onChange={e => setProfile({ ...profile, username: e.target.value })}
                                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">New Password</label>
                            <input
                                type="password"
                                placeholder="Minimal 8 characters"
                                value={profile.password}
                                onChange={e => setProfile({ ...profile, password: e.target.value })}
                                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Confirm Password</label>
                            <input
                                type="password"
                                value={profile.confirm_password}
                                onChange={e => setProfile({ ...profile, confirm_password: e.target.value })}
                                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                            />
                        </div>
                        <button disabled={loading} type="submit" className="flex items-center justify-center gap-2 bg-slate-800 text-white font-bold rounded-lg w-full py-2 hover:bg-slate-900 transition-colors">
                            <Key size={18} />
                            Update Profile
                        </button>
                    </form>
                </div>
            </div>

            {/* Homepage CMS Management */}
            <div className="glass-card p-8 space-y-6">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
                    <LayoutDashboard className="text-slate-400" size={20} />
                    <h2 className="text-xl font-bold text-slate-800">Homepage Content Management</h2>
                </div>

                <form onSubmit={handleUpdateSettings} className="space-y-8">
                    {/* Hero Section */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 bg-slate-50/50 rounded-2xl border border-slate-100">
                        <div className="md:col-span-2">
                            <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider mb-4">1, 2, 3: Hero & Header Sections</h3>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Headline (1)</label>
                            <input
                                type="text"
                                value={settings.hero_title}
                                onChange={e => setSettings({ ...settings, hero_title: e.target.value })}
                                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Highlighted Sub-headline (2)</label>
                            <input
                                type="text"
                                value={settings.hero_subtitle}
                                onChange={e => setSettings({ ...settings, hero_subtitle: e.target.value })}
                                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                            />
                        </div>
                        <div className="md:col-span-2">
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Hero Description (3)</label>
                            <textarea
                                rows={3}
                                value={settings.hero_description}
                                onChange={e => setSettings({ ...settings, hero_description: e.target.value })}
                                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                            />
                        </div>
                    </div>

                    {/* Features Row */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Feature 4 */}
                        <div className="p-4 bg-white border border-slate-100 rounded-xl shadow-sm space-y-3">
                            <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider mb-2">Feature Card 1 (4)</h3>
                            <div>
                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Title</label>
                                <input
                                    type="text"
                                    value={settings.feature_1_title}
                                    onChange={e => setSettings({ ...settings, feature_1_title: e.target.value })}
                                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Description</label>
                                <textarea
                                    rows={3}
                                    value={settings.feature_1_desc}
                                    onChange={e => setSettings({ ...settings, feature_1_desc: e.target.value })}
                                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                />
                            </div>
                        </div>

                        {/* Feature 5 */}
                        <div className="p-4 bg-white border border-slate-100 rounded-xl shadow-sm space-y-3">
                            <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider mb-2">Feature Card 2 (5)</h3>
                            <div>
                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Title</label>
                                <input
                                    type="text"
                                    value={settings.feature_2_title}
                                    onChange={e => setSettings({ ...settings, feature_2_title: e.target.value })}
                                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Description</label>
                                <textarea
                                    rows={3}
                                    value={settings.feature_2_desc}
                                    onChange={e => setSettings({ ...settings, feature_2_desc: e.target.value })}
                                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                />
                            </div>
                        </div>

                        {/* Feature 6 */}
                        <div className="p-4 bg-white border border-slate-100 rounded-xl shadow-sm space-y-3">
                            <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider mb-2">Feature Card 3 (6)</h3>
                            <div>
                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Title</label>
                                <input
                                    type="text"
                                    value={settings.feature_3_title}
                                    onChange={e => setSettings({ ...settings, feature_3_title: e.target.value })}
                                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Description</label>
                                <textarea
                                    rows={3}
                                    value={settings.feature_3_desc}
                                    onChange={e => setSettings({ ...settings, feature_3_desc: e.target.value })}
                                    className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Footer Section */}
                    <div className="p-6 bg-slate-50/50 rounded-2xl border border-slate-100">
                        <h3 className="text-sm font-bold text-indigo-600 uppercase tracking-wider mb-4">7: Footer Credits</h3>
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Footer Copyright Text</label>
                            <input
                                type="text"
                                value={settings.footer_text}
                                onChange={e => setSettings({ ...settings, footer_text: e.target.value })}
                                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                            />
                        </div>
                    </div>

                    <button disabled={loading} type="submit" className="flex items-center justify-center gap-2 btn-primary w-full py-4 text-lg">
                        <Save size={20} />
                        Update All Homepage Content
                    </button>
                </form>
            </div>

            {/* Create New Admin Section */}
            <div className="glass-card p-8 space-y-6">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
                    <UserPlus className="text-slate-400" size={20} />
                    <h2 className="text-xl font-bold text-slate-800">Add New Admin</h2>
                </div>

                <div className="flex gap-4 p-4 bg-amber-50 border border-amber-100 rounded-xl text-amber-800 text-sm mb-4">
                    <Info size={20} className="shrink-0" />
                    <p>Only <strong>Superadmins</strong> can create new admin accounts. If you are a standard admin, this action will fail.</p>
                </div>

                <form onSubmit={handleCreateAdmin} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Username</label>
                            <input
                                required
                                type="text"
                                value={newAdmin.username}
                                onChange={e => setNewAdmin({ ...newAdmin, username: e.target.value })}
                                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Email</label>
                            <input
                                required
                                type="email"
                                value={newAdmin.email}
                                onChange={e => setNewAdmin({ ...newAdmin, email: e.target.value })}
                                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                            />
                        </div>
                    </div>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Initial Password</label>
                            <input
                                required
                                type="password"
                                value={newAdmin.password}
                                onChange={e => setNewAdmin({ ...newAdmin, password: e.target.value })}
                                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-slate-700 mb-1">Role</label>
                            <select
                                value={newAdmin.role}
                                onChange={e => setNewAdmin({ ...newAdmin, role: e.target.value })}
                                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                            >
                                <option value="ADMIN">Admin</option>
                                <option value="SUPERADMIN">Superadmin</option>
                            </select>
                        </div>
                    </div>
                    <div className="md:col-span-2">
                        <button disabled={loading} type="submit" className="flex items-center justify-center gap-2 btn-primary w-full py-3">
                            <UserPlus size={18} />
                            Create Admin Account
                        </button>
                    </div>
                </form>
            </div>

            {/* Job Category Management Section */}
            <div className="glass-card p-8 space-y-6">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
                    <Tag className="text-slate-400" size={20} />
                    <h2 className="text-xl font-bold text-slate-800">Job Categories Management</h2>
                </div>

                <div className="flex flex-col md:flex-row gap-8">
                    {/* Add Category Form */}
                    <div className="w-full md:w-1/3">
                        <form onSubmit={handleAddCategory} className="space-y-4">
                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-1">New Category Name</label>
                                <input
                                    required
                                    type="text"
                                    placeholder="e.g. Ground Handling"
                                    value={newCategoryName}
                                    onChange={e => setNewCategoryName(e.target.value)}
                                    className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                                />
                            </div>
                            <button disabled={loading} type="submit" className="flex items-center justify-center gap-2 btn-primary w-full py-2">
                                <Plus size={18} />
                                Add Category
                            </button>
                        </form>
                    </div>

                    {/* Category List */}
                    <div className="w-full md:w-2/3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {categories.map(cat => (
                                <div key={cat.id} className={`flex items-center justify-between p-3 rounded-xl border transition-all ${cat.is_active ? 'bg-white border-slate-200 shadow-sm' : 'bg-slate-50 border-slate-100 opacity-60'}`}>
                                    <span className={`font-bold ${cat.is_active ? 'text-slate-700' : 'text-slate-400 line-through'}`}>{cat.name}</span>
                                    <button
                                        onClick={() => toggleCategoryStatus(cat)}
                                        className={`p-1.5 rounded-lg transition-colors ${cat.is_active ? 'text-emerald-600 bg-emerald-50 hover:bg-emerald-100' : 'text-slate-400 bg-slate-100 hover:bg-slate-200'}`}
                                        title={cat.is_active ? 'Deactivate' : 'Activate'}
                                    >
                                        {cat.is_active ? <Check size={16} /> : <X size={16} />}
                                    </button>
                                </div>
                            ))}
                            {categories.length === 0 && (
                                <div className="col-span-2 text-center py-6 text-slate-400 italic">No categories defined yet.</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
