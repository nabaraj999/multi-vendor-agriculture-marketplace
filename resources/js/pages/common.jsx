import { Clock, CircleX } from 'lucide-react';
import { Empty, Panel } from '../shared';
import { useAuth } from '../ui';

export function NotApproved() {
    const { user } = useAuth();
    const coop = user.cooperative;

    return (
        <Panel>
            {coop?.rejected_at ? (
                <Empty icon={CircleX} title="Your application was not approved">
                    Reason: {coop.rejection_reason}. Contact the administrator to have it reviewed again.
                </Empty>
            ) : (
                <Empty icon={Clock} title="Your shop is waiting for administrator approval">
                    You can add farmers and list produce once it is approved.
                </Empty>
            )}
        </Panel>
    );
}

export const orderStatus = {
    pending: 'Waiting for the shop', accepted: 'Accepted', out_for_delivery: 'Out for delivery',
    delivered: 'Delivered', rejected: 'Rejected', cancelled: 'Cancelled',
};

export const when = (date) => new Date(date).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

/** [tone, label] for a listing on the farmer and cooperative pages. */
export function listingStatus(p) {
    if (p.blocked_at) return ['bad', 'Hidden by an administrator'];
    if (p.is_active === false || p.quantity <= 0) return ['plain', 'Not on sale'];
    if (p.farmer.suspended_at) return ['bad', 'Farmer suspended'];
    if (!p.farmer.verified_at) return ['warn', 'Waiting for verification'];
    return ['good', 'On sale'];
}
