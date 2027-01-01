import { Link } from 'react-router-dom';
import { MapPin, Phone, Store } from 'lucide-react';
import { count } from '../shared';

export const shopAddress = (s) => (s.ward ? `Ward ${s.ward}, ${s.address}` : s.district);

export default function ShopCard({ shop }) {
    return (
        <article className="note-card shop-card">
            <span className="shop-icon"><Store size={22} aria-hidden="true" /></span>
            <h3><Link to={`/shops/${shop.id}`}>{shop.name}</Link></h3>
            <p><MapPin size={16} aria-hidden="true" className="inline" /> {shopAddress(shop)}{shop.km != null && ` · ${shop.km.toFixed(1)} km away`}</p>
            <p><Phone size={16} aria-hidden="true" className="inline" /> <a href={`tel:${shop.phone}`}>{shop.phone}</a></p>
            <p>{count(shop.products_count, 'item')} on sale</p>
            <Link to={`/shops/${shop.id}`} className="btn btn-outline btn-block btn-small">Visit shop</Link>
        </article>
    );
}
