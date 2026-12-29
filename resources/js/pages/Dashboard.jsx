import { Link } from 'react-router-dom';
import { ArrowRight, CircleCheck, Clock, EyeOff, ListChecks, ShoppingBasket, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card';
import { TableCell, TableRow } from '@/components/ui/table';
import { useAuth, useFetch } from '../ui';
import { DataTable, Empty, PageHeader, Panel, State, Status, count, number } from '../shared';
import { NotApproved, listingStatus } from './common';

/** Overview for farmers and cooperative staff, built from the lists they already use. */
export default function Dashboard() {
    const { user } = useAuth();

    if (user.role === 'cooperative') {
        return user.cooperative?.approved_at ? <Staff /> : <NotApproved />;
    }
    return <Farmer />;
}

function Staff() {
    const farmers = useFetch('/farmers');
    const listings = useFetch('/my-products');
    const waiting = farmers.data?.filter((f) => !f.verified_at).length;

    return (
        <Overview listings={listings} showFarmer
            notice={waiting === undefined ? null : waiting > 0
                ? <Notice title={`${count(waiting, 'farmer')} waiting for verification`} to="/farmers" action="Review farmers" />
                : <Calm>No farmers are waiting for verification.</Calm>}
            extra={<Stat label="Farmer members" value={farmers.data?.length} to="/farmers" icon={UserRound} />} />
    );
}

function Farmer() {
    const { user } = useAuth();
    const listings = useFetch('/my-products');

    return (
        <Overview listings={listings}
            notice={user.verified_at
                ? <Calm>You are verified. Buyers can see your produce.</Calm>
                : <Notice title="Your cooperative has not verified you yet" />} />
    );
}

function Overview({ listings, notice, extra, showFarmer = false }) {
    const { user } = useAuth();
    const rows = listings.data;
    const tally = (label) => rows?.filter((p) => listingStatus(p)[1] === label).length;

    return (
        <div className="space-y-4">
            <PageHeader title="Overview" description={user.cooperative?.name}>
                <Button asChild><Link to="/listings">Manage listings <ArrowRight aria-hidden="true" /></Link></Button>
            </PageHeader>
            {notice}
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                {extra}
                <Stat label="All listings" value={rows?.length} to="/listings" icon={ListChecks} />
                <Stat label="On sale" value={tally('On sale')} to="/listings" icon={ShoppingBasket} />
                <Stat label="Hidden by admin" value={tally('Hidden by an administrator')} to="/listings" icon={EyeOff} />
            </div>
            <Panel>
                <h2 className="border-b p-4 font-bold">Newest listings</h2>
                <State request={listings} label="listings">
                    {(all) => all.length === 0
                        ? <Empty icon={ShoppingBasket} title="No listings yet">Open "Manage listings" to put produce on sale.</Empty>
                        : (
                            <DataTable head={[['Produce'], ['Price', 'text-right'], ['Status']]}>
                                {all.slice(0, 5).map((p) => {
                                    const [tone, label] = listingStatus(p);
                                    return (
                                        <TableRow key={p.id}>
                                            <TableCell>
                                                <span className="font-medium">{p.name}</span>
                                                <span className="block text-muted">{number.format(p.quantity)} {p.unit}{showFarmer && `, ${p.farmer.name}`}</span>
                                            </TableCell>
                                            <TableCell className="text-right font-medium text-clay tabular-nums">Rs. {number.format(p.price)}<span className="block font-normal text-muted">per {p.unit}</span></TableCell>
                                            <TableCell className="whitespace-normal"><Status tone={tone}>{label}</Status></TableCell>
                                        </TableRow>
                                    );
                                })}
                            </DataTable>
                        )}
                </State>
            </Panel>
        </div>
    );
}

function Stat({ label, value, to, icon: Icon }) {
    return (
        <Card className="relative gap-2 hover:border-leaf has-focus-visible:border-leaf">
            <CardHeader>
                <CardDescription className="flex items-center gap-2">
                    <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-md bg-leaf/10 text-leaf"><Icon size={20} /></span>
                    <Link to={to} className="font-medium after:absolute after:inset-0">{label}</Link>
                </CardDescription>
            </CardHeader>
            <CardContent>
                <p className="text-3xl font-bold tabular-nums">{value === undefined ? '…' : number.format(value)}</p>
            </CardContent>
        </Card>
    );
}

function Notice({ title, to, action }) {
    return (
        <section className="flex flex-wrap items-center gap-3 rounded-lg border border-marigold bg-warning-bg p-4 text-warning">
            <span className="grid size-11 shrink-0 place-items-center rounded-md bg-marigold text-ink"><Clock size={20} aria-hidden="true" /></span>
            <h2 className="mr-auto min-w-0 flex-1 font-bold">{title}</h2>
            {to && <Button asChild variant="outline" className="w-full sm:w-auto"><Link to={to}>{action}</Link></Button>}
        </section>
    );
}

function Calm({ children }) {
    return (
        <Card className="flex-row items-center gap-3 px-4 text-sm">
            <CircleCheck size={20} aria-hidden="true" className="shrink-0 text-leaf" />
            {children}
        </Card>
    );
}
