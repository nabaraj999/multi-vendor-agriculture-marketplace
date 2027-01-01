import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api, errorMessage } from '../api';
import { ErrorText, PhoneInput, useAuth, useFetch } from '../ui';
import { ConfirmDialog, Pager, number, useAction } from '../shared';
import { orderStatus, when } from '../pages/common';
import { imageOf } from './ProductCard';

export default function Account() {
    const { user, setUser } = useAuth();
    const { state } = useLocation();
    const [page, setPage] = useState(1);
    const orders = useFetch('/orders', { page });
    const [error, run] = useAction(orders.reload);
    const [confirm, setConfirm] = useState(null);
    const [saved, setSaved] = useState('');

    async function save(e) {
        e.preventDefault();
        try {
            const { data } = await api.put('/profile', Object.fromEntries(new FormData(e.target)));
            setUser(data.user);
            setSaved('Saved.');
        } catch (err) {
            setSaved(errorMessage(err));
        }
    }

    const cancel = (o) => setConfirm({
        title: `Cancel order #${o.id}?`, text: 'The shop will not deliver it.', label: 'Cancel order',
        run: () => run(() => api.post(`/orders/${o.id}/status`, { status: 'cancelled' })),
    });

    return (
        <div className="page">
            <div className="account-header">
                <div className="avatar-ring" aria-hidden="true" />
                <div><h1>{user.name}</h1><p>{user.email}</p></div>
            </div>
            {state?.placed && <p role="status" className="note-card mb-4">Order placed. {state.placed > 1 && `It was split into ${state.placed} orders, one for each shop.`} You pay in cash on delivery.</p>}
            <h2>Your orders</h2>
            <ErrorText>{error || orders.error}</ErrorText>
            {!orders.data && !orders.error && <p role="status">Loading orders…</p>}
            {orders.data?.data.length === 0 && <p>You have not ordered anything yet.</p>}
            {orders.data?.data.map((o) => (
                <article key={o.id} className="order-card">
                    <div className="order-card-top">
                        <div><span>Order</span><strong>#{o.id}</strong></div>
                        <div><span>Shop</span><strong>{o.cooperative.name}</strong></div>
                        <div><span>Total</span><strong>Rs. {number.format(o.total)}</strong></div>
                        <span className={`status-chip ${o.status === 'delivered' ? '' : 'out'}`}>{orderStatus[o.status]}</span>
                    </div>
                    <ul>
                        {o.items.map((i) => (
                            <li key={i.id} className="mb-2 flex items-center gap-3">
                                <span className="mini-thumb size-12 rounded-lg"><img className="photo" src={imageOf({ ...i.product, name: i.name })} alt="" /></span>
                                <span>{i.name}, {number.format(i.quantity)} {i.unit} at Rs. {number.format(i.price)}</span>
                            </li>
                        ))}
                    </ul>
                    <ol aria-label="Order progress" className="text-sm">
                        {o.events.map((e) => <li key={e.id}>{orderStatus[e.status]}: {when(e.created_at)}</li>)}
                    </ol>
                    <p className="mt-2 text-sm">Deliver to ward {o.ward}, {o.address}. Shop phone: <a href={`tel:${o.cooperative.phone}`}>{o.cooperative.phone}</a></p>
                    {o.actions.includes('cancelled') && <button type="button" className="btn btn-outline btn-small" onClick={() => cancel(o)}>Cancel order</button>}
                </article>
            ))}
            <Pager data={orders.data} onPage={setPage} />

            <h2 className="mt-8">Account settings</h2>
            <form className="form-section settings-form max-w-md" onSubmit={save}>
                <div className="field"><label htmlFor="a-name">Full name</label><input id="a-name" name="name" defaultValue={user.name} required /></div>
                <div className="field"><label htmlFor="a-phone">Phone</label><PhoneInput id="a-phone" defaultValue={user.phone} required /></div>
                <button type="submit" className="btn btn-solid">Save changes</button>
                <p role="status">{saved}</p>
            </form>
            <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
        </div>
    );
}
