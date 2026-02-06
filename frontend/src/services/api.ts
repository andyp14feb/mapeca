import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // Check if it's an "authentication" failure rather than "invalid credentials"
            const detail = error.response.data?.detail;
            if (detail === 'Invalid token' || detail === 'Token expired' || detail === 'Not authenticated' || (typeof detail === 'string' && detail.includes('Invalid token'))) {
                localStorage.removeItem('token');
                localStorage.removeItem('role');
                // Use window.location as we're outside of React component
                if (!window.location.pathname.includes('/login')) {
                    window.location.href = '/';
                }
            }
        }
        return Promise.reject(error);
    }
);

export const workerService = {
    register: (data: any) => {
        const formData = new FormData();
        Object.keys(data).forEach(key => {
            if (data[key] !== undefined && data[key] !== null) {
                formData.append(key, data[key]);
            }
        });
        return api.post('/worker/register', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
    },
    login: (data: any) => api.post('/worker/login', data),
    getJobs: (filters?: any) => {
        const cleanFilters = Object.fromEntries(
            Object.entries(filters || {}).filter(([_, v]) => v !== '' && v !== null && v !== undefined)
        );
        return api.get('/jobs', { params: cleanFilters });
    },
    getMe: () => api.get('/worker/me'),
    applyJob: (jobId: number) => api.post('/bookings', { job_id: jobId }),
    getMyBookings: () => api.get('/bookings'),
    getPublicSettings: () => api.get('/public/settings'),
    updateProfile: (data: any) => api.put('/worker/me', data),
    updateCV: (file: File) => {
        const formData = new FormData();
        formData.append('cv_file', file);
        return api.post('/worker/cv', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
    },
};

export const adminService = {
    login: (data: any) => api.post('/admin/login', data),
    getJobs: (filters?: any) => {
        const cleanFilters = Object.fromEntries(
            Object.entries(filters || {}).filter(([_, v]) => v !== '' && v !== null && v !== undefined)
        );
        return api.get('/admin/jobs', { params: cleanFilters });
    },
    createJob: (data: any) => api.post('/admin/jobs', data),
    getBookings: (filters?: any) => {
        const cleanFilters = Object.fromEntries(
            Object.entries(filters || {}).filter(([_, v]) => v !== '' && v !== null && v !== undefined)
        );
        return api.get('/admin/bookings', { params: cleanFilters });
    },
    approveBooking: (id: number, type: 'MAIN' | 'WAITING') =>
        api.put(`/admin/bookings/${id}/approve?approve_type=${type}`),
    updateWorkStatus: (id: number, status: string) =>
        api.put(`/admin/bookings/${id}/work-status?work_status=${status}`),
    rejectBooking: (id: number) => api.put(`/admin/bookings/${id}/reject`),
    cancelBooking: (id: number) => api.put(`/admin/bookings/${id}/cancel`),
    getWorkers: () => api.get('/admin/workers'),
    getSettings: () => api.get('/admin/settings'),
    updateSettings: (data: any) => api.put('/admin/settings', data),
    updateProfile: (data: any) => api.put('/admin/profile', data),
    createNewAdmin: (data: any) => api.post('/admin/create', data),
    getCategories: () => api.get('/admin/categories'),
    createCategory: (data: any) => api.post('/admin/categories', data),
    updateCategory: (id: number, data: any) => api.put(`/admin/categories/${id}`, data),

    // Reports
    getJobsReport: (params: any) => {
        const cleanParams = Object.fromEntries(
            Object.entries(params || {}).filter(([_, v]) => v !== '' && v !== null && v !== undefined)
        );
        return api.get('/admin/reports/jobs', { params: cleanParams, responseType: 'blob' });
    },
    getBookingsReport: (params: any) => {
        const cleanParams = Object.fromEntries(
            Object.entries(params || {}).filter(([_, v]) => v !== '' && v !== null && v !== undefined)
        );
        return api.get('/admin/reports/bookings', { params: cleanParams, responseType: 'blob' });
    },
    getFeesReport: (workerQuery?: string) =>
        api.get('/admin/reports/worker-fees', { params: { worker_query: workerQuery }, responseType: 'blob' }),
    getBudgetReport: (start: string, end: string) =>
        api.get('/admin/reports/budget', { params: { start_date: start, end_date: end }, responseType: 'blob' }),
};

export default api;
