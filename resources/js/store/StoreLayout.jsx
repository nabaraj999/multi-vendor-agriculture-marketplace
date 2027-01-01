import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, Search, ShoppingBasket, UserRound } from 'lucide-react';
import { useLogout } from '../layout';
import { useAuth, useFetch } from '../ui';
import { useCart } from './cartState';

/** Public pages and buyers: header with search and categories, and the footer. */
export default function StoreLayout({ children }) {
    const { user } = useAuth();
    const logout = useLogout();
    const cart = useCart();
    const navigate = useNavigate();
    const { pathname, search, key } = useLocation();
    const categories = useFetch('/categories');
    const [open, setOpen] = useState(false);
    const params = new URLSearchParams(search);
    const active = pathname === '/shop' ? params.get('category') ?? '' : null;
    const home = user?.role === 'admin' ? ['/admin', 'Admin panel'] : ['/dashboard', 'My dashboard'];

    useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [key]);

    function find(e) {
        e.preventDefault();
        navigate(`/shop?${new URLSearchParams({ q: new FormData(e.target).get('q') })}`);
    }

    return (
        <div className="kb">
            <a className="skip-link" href="#main">Skip to content</a>
            <header className="site-header">
                <div className="header-top">
                    <div className="wrap">
                        <span>Fresh vegetables from Godawari shops. Pay cash on delivery.</span>
                        <span><Link to="/account">Track an order</Link> · <Link to="/join">Register your shop</Link></span>
                    </div>
                </div>
                <div className="header-row wrap">
                    <Link to="/" className="logo">Krishi<em>Bazaar</em></Link>
                    <form className="search-form" role="search" onSubmit={find}>
                        <input type="search" name="q" key={search} defaultValue={params.get('q') ?? ''} placeholder="Search for tomatoes, cauliflower, saag…" aria-label="Search products" />
                        <button type="submit" aria-label="Search"><Search size={18} aria-hidden="true" /></button>
                    </form>
                    <nav className="header-actions" aria-label="Account">
                        {!user && <Link to="/login"><UserRound size={20} aria-hidden="true" className="inline" /> <span className="label-text">Log in</span></Link>}
                        {user?.role === 'buyer' && <Link to="/account"><UserRound size={20} aria-hidden="true" className="inline" /> <span className="label-text">My account</span></Link>}
                        {user && user.role !== 'buyer' && <Link to={home[0]}>{home[1]}</Link>}
                        {user && <button type="button" className="cursor-pointer" onClick={logout}>Log out</button>}
                        <Link to="/cart" className="cart-link" aria-label={`Basket, ${cart.count} items`}>
                            <ShoppingBasket size={22} aria-hidden="true" />
                            {cart.count > 0 && <span className="cart-count">{cart.count}</span>}
                        </Link>
                    </nav>
                    <button type="button" className="menu-toggle" aria-expanded={open} aria-controls="category-nav" aria-label="Category menu" onClick={() => setOpen(!open)}>
                        <Menu size={20} aria-hidden="true" />
                    </button>
                </div>
                <nav className={`category-nav wrap ${open ? 'open' : ''}`} id="category-nav" aria-label="Product categories">
                    {[['/', 'Home'], ['/shop', 'All produce'], ['/shops', 'Shops'], ['/vacancies', 'Vacancies'], ['/how-it-works', 'How it works']].map(([to, label]) => {
                        const on = to === '/shop' ? active === '' : to === '/shops' ? pathname.startsWith('/shops') : pathname === to;
                        return <Link key={to} to={to} className={on ? 'active' : ''} aria-current={on ? 'page' : undefined}>{label}</Link>;
                    })}
                    <span className="nav-divider" aria-hidden="true" />
                    {categories.data?.map((c) => (
                        <Link key={c.id} to={`/shop?category=${c.id}`} className={active === String(c.id) ? 'active' : ''}>{c.name}</Link>
                    ))}
                </nav>
            </header>

            <main id="main">{children}</main>

            <footer className="site-footer">
                <div className="footer-top">
                    <div className="footer-brand">
                        <span className="logo">Krishi<em>Bazaar</em></span>
                        <p>The online vegetable market of Godawari Municipality shops.</p>
                    </div>
                    <div className="footer-col">
                        <h3>Buy</h3>
                        {categories.data?.slice(0, 6).map((c) => <Link key={c.id} to={`/shop?category=${c.id}`}>{c.name}</Link>)}
                    </div>
                    <div className="footer-col">
                        <h3>Sell with us</h3>
                        <Link to="/shops">All shops</Link>
                        <Link to="/how-it-works">How it works</Link>
                        <Link to="/vacancies">Vacancies</Link>
                        <Link to="/join">Register your shop</Link>
                        <Link to="/login">Shop log in</Link>
                    </div>
                    <div className="footer-col">
                        <h3>Your account</h3>
                        <Link to="/account">Orders</Link>
                        <Link to="/cart">Basket</Link>
                        <Link to="/register">Create an account</Link>
                    </div>
                </div>
                <div className="footer-bottom">
                    <p>Krishi Bazaar, Godawari.</p>
                    <p>Prices shown in Nepali rupees.</p>
                </div>
            </footer>
        </div>
    );
}
