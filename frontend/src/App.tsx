import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { WorkerRegister } from './pages/WorkerRegister';
import { WorkerLogin } from './pages/WorkerLogin';
import { JobList } from './pages/JobList';
import { MyApplications } from './pages/MyApplications';
import { WorkerSettings } from './pages/WorkerSettings';
import { AdminLogin } from './pages/AdminLogin';
import { AdminDashboard } from './pages/AdminDashboard';
import { CreateJob } from './pages/CreateJob';
import { UserManagement } from './pages/UserManagement';
import { AdminSettings } from './pages/AdminSettings';
import { ProtectedRoute } from './components/ProtectedRoute';

function App() {
    return (
        <Router>
            <Layout>
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/worker/register" element={<WorkerRegister />} />
                    <Route path="/worker/login" element={<WorkerLogin />} />
                    <Route path="/jobs" element={
                        <ProtectedRoute roleRequired="worker">
                            <JobList />
                        </ProtectedRoute>
                    } />
                    <Route path="/applications" element={
                        <ProtectedRoute roleRequired="worker">
                            <MyApplications />
                        </ProtectedRoute>
                    } />
                    <Route path="/worker/settings" element={
                        <ProtectedRoute roleRequired="worker">
                            <WorkerSettings />
                        </ProtectedRoute>
                    } />
                    <Route path="/admin/login" element={<AdminLogin />} />
                    <Route path="/admin/dashboard" element={
                        <ProtectedRoute roleRequired="admin">
                            <AdminDashboard />
                        </ProtectedRoute>
                    } />
                    <Route path="/admin/create-job" element={
                        <ProtectedRoute roleRequired="admin">
                            <CreateJob />
                        </ProtectedRoute>
                    } />
                    <Route path="/admin/users" element={
                        <ProtectedRoute roleRequired="admin">
                            <UserManagement />
                        </ProtectedRoute>
                    } />
                    <Route path="/admin/settings" element={
                        <ProtectedRoute roleRequired="admin">
                            <AdminSettings />
                        </ProtectedRoute>
                    } />
                </Routes>
            </Layout>
        </Router>
    );
}


export default App;
