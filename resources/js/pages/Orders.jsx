import { useState } from 'react';
import { ClipboardList } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { api } from '../api';
import { ErrorText, useAuth, useFetch } from '../ui';
import { ConfirmDialog, Empty, PageHeader, Pager, Panel, State, Status, count, number, useAction } from '../shared';
import { NotApproved, orderStatus, when } from './common';

const actionNames = { accepted: 'Accept', rejected: 'Reject', out_for_delivery: 'Send for delivery', delivered: 'Mark delivered', cancelled: 'Cancel order' };
const tones = { pending: 'warn', delivered: 'good', rejected: 'bad', cancelled: 'bad' };

/** Orders for a cooperative to accept and deliver. */
export default function Orders() {
    const { user } = useAuth();
    return user.cooperative?.approved_at ? <List /> : <NotApproved />;
}

function List() {
    const [page, setPage] = useState(1);
    const orders = useFetch('/orders', { page });
    const [error, run] = useAction(orders.reload);
    const [confirm, setConfirm] = useState(null);

    function act(o, status) {
        const change = () => run(() => api.post(`/orders/${o.id}/status`, { status }));
        if (status === 'rejected' || status === 'cancelled') {
            setConfirm({ title: `${actionNames[status]} #${o.id}?`, text: 'The buyer will see this and the stock goes back on sale.', label: actionNames[status], run: change });
        } else change();
    }

    return (
        <div className="space-y-4">
            <PageHeader title="Orders" description={orders.data && count(orders.data.total, 'order')} />
            <ErrorText>{error}</ErrorText>
            <State request={orders} label="orders">
                {({ data }) => data.length === 0
                    ? <Panel><Empty icon={ClipboardList} title="No orders yet">Orders from the website appear here.</Empty></Panel>
                    : data.map((o) => (
                        <Panel key={o.id} className="gap-2 p-4">
                            <div className="flex flex-wrap items-center gap-3">
                                <h2 className="mr-auto font-bold">Order #{o.id} · {when(o.created_at)}</h2>
                                <Status tone={tones[o.status] ?? 'plain'}>{orderStatus[o.status]}</Status>
                            </div>
                            <p className="text-sm">{o.customer_name}, <a className="link" href={`tel:${o.phone}`}>{o.phone}</a><br />Ward {o.ward}, {o.address}{o.note && ` (${o.note})`}</p>
                            <ul className="text-sm">
                                {o.items.map((i) => <li key={i.id}>{i.name}: {number.format(i.quantity)} {i.unit} × Rs. {number.format(i.price)}</li>)}
                            </ul>
                            <p className="font-bold text-clay">Collect Rs. {number.format(o.total)} in cash</p>
                            {o.actions.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                    {o.actions.map((a, i) => <Button key={a} variant={i === 0 ? 'default' : 'outline'} onClick={() => act(o, a)}>{actionNames[a]}</Button>)}
                                </div>
                            )}
                        </Panel>
                    ))}
            </State>
            <Pager data={orders.data} onPage={setPage} />
            <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
        </div>
    );
}
