import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../api';
import { PhoneInput, useAuth } from '../ui';
import { number } from '../shared';
import { useCart } from './cartState';
import { useBasket } from './useBasket';

export default function Checkout() {
    const { user } = useAuth();
    const cart = useCart();

    if (!user) return <Navigate to="/login" replace state={{ from: '/checkout' }} />;
    if (user.role !== 'buyer') return <p className="empty">Ordering needs a buyer account. Log out and register as a buyer.</p>;
    if (cart.count === 0) return <Navigate to="/cart" replace />;

    return <Form />;
}

function Form() {
    const { user } = useAuth();
    const cart = useCart();
    const navigate = useNavigate();
    const { lines, ready, total, request } = useBasket();
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    async function submit(e) {
        e.preventDefault();
        setBusy(true);
        try {
            const { data } = await api.post('/orders', {
                ...Object.fromEntries(new FormData(e.target)),
                items: lines.map((l) => ({ product_id: l.product.id, quantity: l.quantity, price: l.product.price })),
            });
            navigate('/account', { state: { placed: data.length } });
            cart.clear();
        } catch (err) {
            setError(errorMessage(err));
            request.reload();
            setBusy(false);
        }
    }

    return (
        <form className="checkout-layout" onSubmit={submit}>
            <div>
                <h1>Checkout</h1>
                <div className="form-section">
                    <h3>Delivery address in Godawari</h3>
                    <div className="form-grid">
                        <div className="field"><label htmlFor="c-name">Full name</label><input id="c-name" name="customer_name" defaultValue={user.name} maxLength={100} required /></div>
                        <div className="field"><label htmlFor="c-phone">Phone number</label><PhoneInput id="c-phone" defaultValue={user.phone} required /></div>
                        <div className="field"><label htmlFor="c-ward">Ward</label>
                            <select id="c-ward" name="ward" required defaultValue="">
                                <option value="" disabled>Choose a ward</option>
                                {Array.from({ length: 14 }, (_, i) => <option key={i} value={i + 1}>Ward {i + 1}</option>)}
                            </select>
                        </div>
                        <div className="field"><label htmlFor="c-address">Tole or street</label><input id="c-address" name="address" maxLength={150} required /></div>
                        <div className="field full"><label htmlFor="c-note">Delivery note (optional)</label><textarea id="c-note" name="note" maxLength={300} placeholder="Landmark or preferred time" /></div>
                    </div>
                </div>
                <div className="form-section">
                    <h3>Payment</h3>
                    <p><strong>Cash on delivery.</strong> Pay when your order arrives.</p>
                </div>
            </div>
            <aside className="checkout-summary">
                <h3>Order summary</h3>
                {lines.map((l) => l.product && (
                    <div key={l.id} className="mini-item"><span>{l.product.name} × {number.format(l.quantity)} {l.product.unit}</span><strong>Rs. {number.format(l.product.price * l.quantity)}</strong></div>
                ))}
                <div className="summary-line total"><span>Total</span><span>Rs. {number.format(total)}</span></div>
                {error && <p className="error" role="alert">{error}</p>}
                {request.data && !ready && <p className="error">Something changed. <Link to="/cart" className="underline">Check your basket</Link>.</p>}
                <button type="submit" className="btn btn-solid btn-block" disabled={!ready || busy}>Place order</button>
            </aside>
        </form>
    );
}
