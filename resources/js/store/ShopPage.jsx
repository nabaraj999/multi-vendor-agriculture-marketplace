import { Suspense, lazy, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MapPin, Phone } from 'lucide-react';
import { useFetch } from '../ui';
import { count } from '../shared';
import ProductCard from './ProductCard';
import { shopAddress } from './ShopCard';
import VacancyCard from './VacancyCard';

const LocationMap = lazy(() => import('../components/LocationMap'));

export default function ShopPage() {
    const { id } = useParams();
    return <Shop key={id} id={id} />;
}

function Shop({ id }) {
    const shop = useFetch(`/cooperatives/${id}`);
    const categories = useFetch('/categories');
    const [category, setCategory] = useState('');
    const [page, setPage] = useState(1);
    const products = useFetch('/products', { cooperative_id: id, category_id: category || undefined, page });
    const vacancies = useFetch('/vacancies', { cooperative_id: id });
    const s = shop.data;
    const list = products.data;

    if (shop.error) return <div className="empty"><p>This shop is not available.</p><Link to="/shops" className="btn btn-solid">See all shops</Link></div>;
    if (!s) return <p className="empty" role="status">Loading…</p>;

    const choose = (value) => { setCategory(value); setPage(1); };

    return (
        <>
            <p className="breadcrumb wrap"><Link to="/">Home</Link><span>/</span><Link to="/shops">Shops</Link><span>/</span>{s.name}</p>
            <div className="page">
                <div className="shop-head">
                    <div>
                        <h1>{s.name}</h1>
                        <p><MapPin size={16} aria-hidden="true" className="inline" /> {shopAddress(s)}</p>
                        <p><Phone size={16} aria-hidden="true" className="inline" /> <a href={`tel:${s.phone}`}>{s.phone}</a></p>
                        {s.latitude !== null && <a className="btn btn-outline btn-small" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/dir/?api=1&destination=${s.latitude},${s.longitude}`}>Directions in Google Maps</a>}
                    </div>
                    {s.latitude !== null && <Suspense fallback={<p role="status">Loading map…</p>}><LocationMap value={[s.latitude, s.longitude]} className="h-64" /></Suspense>}
                </div>

                {vacancies.data?.data.length > 0 && (
                    <section className="mb-6">
                        <h2>Vacancies at this shop</h2>
                        {vacancies.data.data.map((v) => <VacancyCard key={v.id} v={v} />)}
                    </section>
                )}

                <div className="chips" role="group" aria-label="Category">
                    {[{ id: '', name: 'All' }, ...(categories.data ?? [])].map((c) => (
                        <button key={c.id} type="button" className={`tag-pill ${category === c.id ? 'on' : ''}`} aria-pressed={category === c.id} onClick={() => choose(c.id)}>{c.name}</button>
                    ))}
                </div>
                {products.error && <p className="error" role="alert">{products.error}</p>}
                {list && <p role="status">{count(list.total, 'item')} on sale</p>}
                {list?.data.length === 0 && <p className="empty">Nothing on sale here right now.</p>}
                <div className="product-grid">{list?.data.map((p) => <ProductCard key={p.id} p={p} />)}</div>
                {list?.last_page > 1 && (
                    <nav className="pagination" aria-label="Pages">
                        {Array.from({ length: list.last_page }, (_, i) => i + 1).map((n) => (
                            <button key={n} type="button" className={`btn btn-small ${n === list.current_page ? 'btn-solid' : 'btn-outline'}`} onClick={() => setPage(n)}>{n}</button>
                        ))}
                    </nav>
                )}
            </div>
        </>
    );
}
