import { StrictMode, Suspense, lazy, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { api } from './api';
import { AuthContext, useAuth } from './ui';
import { AppLayout } from './layout';
import StoreLayout from './store/StoreLayout';
import { CartProvider } from './store/cartState';
import Shop from './store/Shop';
import Shops from './store/Shops';
import ShopPage from './store/ShopPage';
import HowItWorks from './store/HowItWorks';
import ProductPage from './store/Product';
import Cart from './store/Cart';
import Checkout from './store/Checkout';
import Account from './store/Account';
import Orders from './pages/Orders';
import Staff from './pages/Staff';
import ManageVacancies from './pages/ManageVacancies';
import Vacancies from './store/Vacancies';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Join from './pages/Join';
import Listings from './pages/Listings';
import Farmers from './pages/Farmers';
import Dashboard from './pages/Dashboard';
// Loaded on demand, so the chart library is not sent to farmers and buyers.
const Admin = lazy(() => import('./pages/Admin'));

/** Cooperative, farmer and admin work pages get the sidebar; everything else is the storefront. */
function Shell({ children }) {
    const { user } = useAuth();
    const { pathname } = useLocation();
    const isStore = !user || user.role === 'buyer' || /^\/($|shop|product|cart|checkout|how-it-works|vacancies|join|login|register)/.test(pathname);
    if (!isStore) return <AppLayout>{children}</AppLayout>;
    // The sign-in and application forms have no page padding of their own.
    const form = /^\/(join|login|register)/.test(pathname);
    return <StoreLayout>{form ? <div className="page">{children}</div> : children}</StoreLayout>;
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
                <CartProvider>
                <Shell>
                    <Routes>
                        <Route path="/" element={<Home />} />
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />
                        <Route path="/join" element={<Join />} />
                        <Route path="/shop" element={<Shop />} />
                        <Route path="/shops" element={<Shops />} />
                        <Route path="/shops/:id" element={<ShopPage />} />
                        <Route path="/how-it-works" element={<HowItWorks />} />
                        <Route path="/vacancies" element={<Vacancies />} />
                        <Route path="/staff" element={<Only roles={['cooperative']}><Staff /></Only>} />
                        <Route path="/manage-vacancies" element={<Only roles={['cooperative']}><ManageVacancies /></Only>} />
                        <Route path="/product/:id" element={<ProductPage />} />
                        <Route path="/cart" element={<Cart />} />
                        <Route path="/checkout" element={<Checkout />} />
                        <Route path="/account" element={<Only roles={['buyer']}><Account /></Only>} />
                        <Route path="/orders" element={<Only roles={['cooperative']}><Orders /></Only>} />
                        <Route path="/dashboard" element={<Only roles={['farmer', 'cooperative']}><Dashboard /></Only>} />
                        <Route path="/listings" element={<Only roles={['farmer', 'cooperative']}><Listings /></Only>} />
                        <Route path="/farmers" element={<Only roles={['cooperative']}><Farmers /></Only>} />
                        <Route path="/admin/*" element={<Only roles={['admin']}><Suspense fallback={<p role="status">Loading…</p>}><Admin /></Suspense></Only>} />
                        <Route path="*" element={<p>Page not found.</p>} />
                    </Routes>
                </Shell>
                </CartProvider>
            </BrowserRouter>
        </AuthContext.Provider>
    );
}

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
