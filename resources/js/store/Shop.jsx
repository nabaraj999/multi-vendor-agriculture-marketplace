import { Link, useSearchParams } from 'react-router-dom';
import { useFetch } from '../ui';
import { count } from '../shared';
import ProductCard from './ProductCard';

/** Filters live in the URL, so header links, search and the back button all work. */
export default function Shop() {
    const [params, setParams] = useSearchParams();
    const get = (name) => params.get(name) ?? '';
    const categories = useFetch('/categories');
    const cooperatives = useFetch('/cooperatives');
    const products = useFetch('/products', {
        q: get('q') || undefined, category_id: get('category') || undefined, cooperative_id: get('coop') || undefined,
        min_price: get('min') || undefined, max_price: get('max') || undefined, sort: get('sort') || undefined, page: get('page') || undefined,
    });
    const page = products.data;

    function set(name, value) {
        const next = new URLSearchParams(params);
        if (value) next.set(name, value);
        else next.delete(name);
        if (name !== 'page') next.delete('page');
        setParams(next, { replace: true });
    }

    const choices = (title, name, rows) => (
        <div className="filter-group" role="group" aria-label={title}>
            <h4>{title}</h4>
            <label><input type="radio" name={name} checked={!get(name)} onChange={() => set(name, '')} /> Any</label>
            {rows?.map((r) => (
                <label key={r.id}><input type="radio" name={name} checked={get(name) === String(r.id)} onChange={() => set(name, r.id)} /> {r.name}</label>
            ))}
        </div>
    );

    return (
        <>
            <p className="breadcrumb wrap"><Link to="/">Home</Link><span>/</span>All produce</p>
            <div className="shop-layout">
                <aside className="filter-panel" aria-label="Filter products">
                    {choices('Category', 'category', categories.data)}
                    <div className="filter-group">
                        <h4>Price per unit (Rs.)</h4>
                        <div className="price-inputs">
                            <input type="number" min="0" placeholder="Min" aria-label="Minimum price" value={get('min')} onChange={(e) => set('min', e.target.value)} /> –
                            <input type="number" min="0" placeholder="Max" aria-label="Maximum price" value={get('max')} onChange={(e) => set('max', e.target.value)} />
                        </div>
                    </div>
                    {choices('Shop', 'coop', cooperatives.data)}
                    <button type="button" className="btn btn-outline btn-block btn-small" onClick={() => setParams({})}>Clear filters</button>
                </aside>

                <div>
                    <div className="shop-toolbar">
                        <p className="result-count" role="status">{page ? count(page.total, 'listing') : 'Loading…'}{get('q') && ` for “${get('q')}”`}</p>
                        <label>
                            Sort by{' '}
                            <select value={get('sort') || 'newest'} onChange={(e) => set('sort', e.target.value)}>
                                <option value="newest">Newest first</option>
                                <option value="price_asc">Price, low to high</option>
                                <option value="price_desc">Price, high to low</option>
                            </select>
                        </label>
                    </div>
                    {products.error && <p className="error" role="alert">{products.error}</p>}
                    {page?.data.length === 0 && <p className="empty">No produce matches. Try another word or clear the filters.</p>}
                    <div className="product-grid">{page?.data.map((p) => <ProductCard key={p.id} p={p} />)}</div>
                    {page?.last_page > 1 && (
                        <nav className="pagination" aria-label="Pages">
                            {Array.from({ length: page.last_page }, (_, i) => i + 1).map((n) => (
                                <button key={n} type="button" className={`btn btn-small ${n === page.current_page ? 'btn-solid' : 'btn-outline'}`} aria-current={n === page.current_page ? 'page' : undefined} onClick={() => { set('page', n); window.scrollTo(0, 0); }}>{n}</button>
                            ))}
                        </nav>
                    )}
                </div>
            </div>
        </>
    );
}
