import { Link } from 'react-router-dom';
import { LocateFixed } from 'lucide-react';
import { useFetch } from '../ui';
import ProductCard from '../store/ProductCard';
import ShopCard from '../store/ShopCard';
import VacancyCard from '../store/VacancyCard';
import { useNearest } from '../store/near';

const art = { Vegetables: 'greens', Fruits: 'orange', Grains: 'grain' };

export default function Home() {
    const categories = useFetch('/categories');
    const shops = useFetch('/cooperatives');
    const products = useFetch('/products');
    const vacancies = useFetch('/vacancies');
    const { sorted, message, find } = useNearest(shops.data);
    const newest = products.data?.data.slice(0, 4);

    return (
        <>
            <section className="hero">
                <div className="hero-grid">
                    <div className="hero-copy">
                        <span className="kicker">Godawari Municipality</span>
                        <h1>Fresh vegetables, straight from your local shops.</h1>
                        <p>Pick a shop near you, order online and pay when it reaches your door.</p>
                        <div className="hero-actions">
                            <Link to="/shops" className="btn btn-solid">Find a shop near me</Link>
                            <Link to="/shop" className="btn btn-outline">See all produce</Link>
                        </div>
                    </div>
                    <div className="hero-photo" aria-hidden="true">
                        <div className="hero-tiles">
                            {['tomato', 'cauliflower', 'greens', 'carrot'].map((n) => <img key={n} src={`/images/produce/${n}.svg`} alt="" />)}
                        </div>
                    </div>
                </div>
            </section>

            <section className="product-section">
                <h2>Shop by category</h2>
                <div className="category-tiles">
                    {categories.data?.map((c) => (
                        <Link key={c.id} to={`/shop?category=${c.id}`} className="category-tile">
                            <img src={`/images/produce/${art[c.name] ?? 'basket'}.svg`} alt="" />
                            <span>{c.name}</span>
                        </Link>
                    ))}
                </div>
            </section>

            <section className="product-section">
                <div className="page-head">
                    <h2>Shops near you</h2>
                    <button type="button" className="btn btn-outline btn-small" onClick={find}><LocateFixed size={18} aria-hidden="true" /> Use my location</button>
                </div>
                <p role="status">{message}</p>
                {shops.data?.length === 0 && <p className="empty">No shop has joined yet.</p>}
                <div className="shop-grid">{sorted?.slice(0, 3).map((s) => <ShopCard key={s.id} shop={s} />)}</div>
                {shops.data?.length > 3 && <p className="mt-4"><Link to="/shops" className="btn-link">See all {shops.data.length} shops</Link></p>}
            </section>

            <section className="product-section">
                <div className="page-head">
                    <h2>Newest produce</h2>
                    <Link to="/shop" className="btn-link">See all</Link>
                </div>
                {products.error && <p className="empty error" role="alert">{products.error}</p>}
                {!newest && !products.error && <p className="empty" role="status">Loading produce…</p>}
                {newest?.length === 0 && <p className="empty">No produce is listed yet. Please check again soon.</p>}
                <div className="product-grid">{newest?.map((p) => <ProductCard key={p.id} p={p} />)}</div>
            </section>

            {vacancies.data?.data.length > 0 && (
                <section className="product-section">
                    <div className="page-head">
                        <h2>Open vacancies</h2>
                        <Link to="/vacancies" className="btn-link">See all</Link>
                    </div>
                    {vacancies.data.data.slice(0, 3).map((v) => <VacancyCard key={v.id} v={v} />)}
                </section>
            )}

            <section className="newsletter">
                <div className="newsletter-box">
                    <div>
                        <h2>Run a vegetable shop in Godawari?</h2>
                        <p>Register online. Once the administrator approves you, your own shop page goes live.</p>
                    </div>
                    <Link to="/join" className="btn btn-solid">Register your shop</Link>
                </div>
            </section>
        </>
    );
}
