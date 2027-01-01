import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ShoppingBasket } from 'lucide-react';
import { useFetch } from '../ui';
import { number } from '../shared';
import { useCart } from './cartState';
import ProductCard, { imageOf } from './ProductCard';
import Qty from './Qty';

export default function ProductPage() {
    const { id } = useParams();
    // The key resets the page when moving from one product to another.
    return <Detail key={id} id={id} />;
}

function Detail({ id }) {
    const request = useFetch(`/products/${id}`);
    const p = request.data;

    if (request.error) return <div className="empty"><p>This product is no longer on sale.</p><Link to="/shop" className="btn btn-solid">See other produce</Link></div>;
    if (!p) return <p className="empty" role="status">Loading…</p>;

    return <Found p={p} />;
}

function Found({ p }) {
    const cart = useCart();
    const navigate = useNavigate();
    const [quantity, setQuantity] = useState(Math.min(1, p.quantity));
    const coop = p.farmer.cooperative;
    const more = useFetch('/products', { cooperative_id: coop?.id });
    const others = more.data?.data.filter((o) => o.id !== p.id).slice(0, 4);

    return (
        <>
            <p className="breadcrumb wrap"><Link to="/">Home</Link><span>/</span><Link to={`/shop?category=${p.category.id}`}>{p.category.name}</Link><span>/</span>{p.name}</p>
            <div className="product-detail">
                <div><div className="gallery-main"><img className="photo" src={imageOf(p)} alt={p.name} /></div></div>
                <div className="detail-info">
                    <p className="vendor-tag">Sold by <Link to={`/shops/${coop?.id}`}>{coop?.name}</Link></p>
                    <h1>{p.name}</h1>
                    <p className="detail-price">Rs. {number.format(p.price)} <span>/ {p.unit}</span></p>
                    <div className="qty-row">
                        <Qty value={quantity} max={p.quantity} onChange={setQuantity} label={p.name} />
                        <span>{number.format(p.quantity)} {p.unit} left</span>
                    </div>
                    <div className="detail-actions">
                        <button type="button" className="btn btn-solid" onClick={() => { cart.add(p, quantity); navigate('/cart'); }}>
                            <ShoppingBasket size={18} aria-hidden="true" /> Add to basket
                        </button>
                        <button type="button" className="btn btn-outline" onClick={() => { cart.set(p.id, quantity); navigate('/checkout'); }}>Buy now</button>
                    </div>
                    {p.description && <p className="detail-quote">{p.description}</p>}
                    <div className="detail-meta">
                        <div><strong>Farmer:</strong> {p.farmer.name}</div>
                        {p.harvest_date && <div><strong>Harvested:</strong> {p.harvest_date}</div>}
                        <div><strong>Shop:</strong> {coop?.name}{coop?.ward && `, ward ${coop.ward}`}</div>
                        {coop?.phone && <div><strong>Phone:</strong> <a href={`tel:${coop.phone}`}>{coop.phone}</a></div>}
                        <div><strong>Payment:</strong> cash on delivery</div>
                    </div>
                </div>
            </div>
            {others?.length > 0 && (
                <section className="product-section">
                    <div className="section-head"><span className="kicker">From the same shop</span><h2>Also on sale</h2></div>
                    <div className="product-grid">{others.map((o) => <ProductCard key={o.id} p={o} />)}</div>
                </section>
            )}
        </>
    );
}
