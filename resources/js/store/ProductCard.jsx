import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ShoppingBasket } from 'lucide-react';
import { number } from '../shared';
import { useCart } from './cartState';

const art = [
    [/tomato|टमाटर|golbheda/i, 'tomato'],
    [/cauli|broccoli|काउली/i, 'cauliflower'],
    [/potato|आलु/i, 'potato'],
    [/spinach|saag|mustard|cabbage|lettuce|coriander|साग/i, 'greens'],
    [/carrot|radish|गाजर/i, 'carrot'],
    [/onion|garlic|प्याज/i, 'onion'],
    [/orange|mandarin|lemon|सुन्तला/i, 'orange'],
    [/rice|wheat|maize|millet|lentil|धान|चामल/i, 'grain'],
];

/** The uploaded photo, or an illustration chosen from the name when there is none. */
export function imageOf(p) {
    if (p.image_url) return p.image_url;
    const match = art.find(([pattern]) => pattern.test(p.name));
    const fallback = { Vegetables: 'greens', Grains: 'grain' }[p.category?.name] ?? 'basket';
    return `/images/produce/${match ? match[1] : fallback}.svg`;
}

export function AddButton({ product }) {
    const cart = useCart();
    const [added, setAdded] = useState(false);
    const full = (cart.items[product.id] ?? 0) >= product.quantity;

    useEffect(() => {
        if (!added) return;
        const timer = setTimeout(() => setAdded(false), 1200);
        return () => clearTimeout(timer);
    }, [added]);

    return (
        <button type="button" className="add-btn" disabled={full && !added} aria-label={`Add ${product.name} to basket`}
            onClick={() => { cart.add(product); setAdded(true); }}>
            {added ? <Check size={18} aria-hidden="true" /> : <ShoppingBasket size={18} aria-hidden="true" />}
            <span aria-live="polite">{added ? 'Added' : full ? 'All in basket' : 'Add to basket'}</span>
        </button>
    );
}

export default function ProductCard({ p }) {
    return (
        <article className="product-card">
            <Link to={`/product/${p.id}`} className="product-image" aria-hidden="true" tabIndex={-1}>
                <img src={imageOf(p)} alt="" loading="lazy" />
                <span className="price-sticker">Rs. {number.format(p.price)}/{p.unit}</span>
            </Link>
            <div className="product-body">
                <p className="product-vendor"><Link to={`/shops/${p.farmer.cooperative?.id}`}>{p.farmer.cooperative?.name}</Link></p>
                <h3><Link to={`/product/${p.id}`}>{p.name}</Link></h3>
                <p className="unit">{number.format(p.quantity)} {p.unit} available</p>
                <AddButton product={p} />
            </div>
        </article>
    );
}
