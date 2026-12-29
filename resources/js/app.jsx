import { StrictMode, Suspense, lazy, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { api } from './api';
import { AuthContext, useAuth } from './ui';
import { AppLayout, PublicLayout } from './layout';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Listings from './pages/Listings';
import Farmers from './pages/Farmers';
import Dashboard from './pages/Dashboard';
// Loaded on demand, so the chart library is not sent to farmers and buyers.
const Admin = lazy(() => import('./pages/Admin'));

/** Logged-in work pages get the sidebar; the produce, login and register pages do not. */
function Shell({ children }) {
    const { user } = useAuth();
    const { pathname } = useLocation();
    const isPublic = !user || user.role === 'buyer' || ['/', '/login', '/register'].includes(pathname);
    const Layout = isPublic ? PublicLayout : AppLayout;
    return <Layout>{children}</Layout>;
}

/** Hides pages from the wrong role. The server enforces the same rules. */
function Only({ roles, children }) {
    const { user } = useAuth();
    if (!user) return <Navigate to="/login" replace />;
    return roles.includes(user.role) ? children : <Navigate to="/" replace />;
}

function App() {
    const [user, setUser] = useState(undefined);

    useEffect(() => {
        api.get('/me').then(({ data }) => setUser(data.user)).catch(() => setUser(null));
    }, []);

    if (user === undefined) return <p className="p-8 text-center">Loading…</p>;

    return (
        <AuthContext.Provider value={{ user, setUser }}>
            <BrowserRouter>
                <Shell>
                    <Routes>
                        <Route path="/" element={<Home />} />
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />
                        <Route path="/dashboard" element={<Only roles={['farmer', 'cooperative']}><Dashboard /></Only>} />
                        <Route path="/listings" element={<Only roles={['farmer', 'cooperative']}><Listings /></Only>} />
                        <Route path="/farmers" element={<Only roles={['cooperative']}><Farmers /></Only>} />
                        <Route path="/admin/*" element={<Only roles={['admin']}><Suspense fallback={<p role="status">Loading…</p>}><Admin /></Suspense></Only>} />
                        <Route path="*" element={<p>Page not found.</p>} />
                    </Routes>
                </Shell>
            </BrowserRouter>
        </AuthContext.Provider>
    );
}

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
