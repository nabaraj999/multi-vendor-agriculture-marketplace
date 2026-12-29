import { Clock } from 'lucide-react';
import { Empty, Panel } from '../shared';

export function NotApproved() {
    return (
        <Panel>
            <Empty icon={Clock} title="Your cooperative is waiting for administrator approval">
                You can add farmers and list produce once it is approved.
            </Empty>
        </Panel>
    );
}

/** [tone, label] for a listing on the farmer and cooperative pages. */
export function listingStatus(p) {
    if (p.blocked_at) return ['bad', 'Hidden by an administrator'];
    if (p.is_active === false || p.quantity <= 0) return ['plain', 'Not on sale'];
    if (p.farmer.suspended_at) return ['bad', 'Farmer suspended'];
    if (!p.farmer.verified_at) return ['warn', 'Waiting for verification'];
    return ['good', 'On sale'];
}
