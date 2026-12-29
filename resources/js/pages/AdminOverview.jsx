import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, Cell, Label, Pie, PieChart, XAxis, YAxis } from 'recharts';
import { ArrowRight, Building2, CircleCheck, Clock, ListChecks, ShoppingBasket, Sprout, TrendingDown, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { TableCell, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useFetch } from '../ui';
import { DataTable, Empty, Initials, State, count, number } from '../shared';

const roleNames = { admin: 'Administrator', cooperative: 'Cooperative staff', farmer: 'Farmer', buyer: 'Buyer' };
const day = (value) => new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const month = (key, style = 'short') => new Date(`${key}-01T00:00:00`).toLocaleDateString('en-GB', { month: style });

const accountSeries = {
    farmer: { label: 'Farmers', color: 'var(--color-leaf)' },
    buyer: { label: 'Buyers', color: 'var(--color-marigold)' },
};
const sliceColors = ['var(--color-leaf)', 'var(--color-marigold)', 'var(--color-info)', 'var(--color-clay)', '#8A8F89'];

export default function AdminOverview() {
    const stats = useFetch('/admin/stats');

    return (
        <div className="space-y-4">
            <div>
                <h1 className="text-2xl font-bold">Overview</h1>
                <p className="text-sm text-muted">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
            </div>

            <State request={stats} label="totals">
                {(data) => (
                    <div className="space-y-4">
                        <Pending count={data.pending_cooperatives} />
                        <Stats data={data} />
                        <div className="grid gap-4 xl:grid-cols-3">
                            <AccountsChart rows={data.signups} />
                            <CategoryChart rows={data.categories} />
                        </div>
                        <Records cooperatives={data.cooperative_summary} />
                    </div>
                )}
            </State>
        </div>
    );
}

function Pending({ count: pending }) {
    if (pending === 0) {
        return (
            <Card className="flex-row items-center gap-3 px-4 text-sm">
                <CircleCheck size={20} aria-hidden="true" className="shrink-0 text-leaf" />
                Nothing is waiting for your approval.
            </Card>
        );
    }

    return (
        <section className="flex flex-wrap items-center gap-3 rounded-lg border border-marigold bg-warning-bg p-4 text-warning">
            <span className="grid size-11 shrink-0 place-items-center rounded-md bg-marigold text-ink">
                <Clock size={20} aria-hidden="true" />
            </span>
            <div className="mr-auto min-w-0 flex-1">
                <h2 className="font-bold">{count(pending, 'cooperative')} waiting for approval</h2>
                <p className="text-sm">Their staff cannot list produce until you approve them.</p>
            </div>
            <Button asChild className="w-full sm:w-auto">
                <Link to="/admin/cooperatives">Review {pending === 1 ? 'cooperative' : 'cooperatives'} <ArrowRight aria-hidden="true" /></Link>
            </Button>
        </section>
    );
}

function Stats({ data }) {
    const [previous, current] = data.signups.slice(-2);
    const approved = data.cooperatives - data.pending_cooperatives;
    const allListings = data.listings + data.blocked_listings;

    const growth = (role) => {
        const change = current[role] - previous[role];
        if (change === 0) return { text: 'Same as last month' };
        return { text: `${number.format(Math.abs(change))} ${change > 0 ? 'more' : 'fewer'} than last month`, icon: change > 0 ? TrendingUp : TrendingDown };
    };

    return (
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Stat label="Farmers" value={data.users.farmer ?? 0} to="/admin/users" icon={Sprout} tone="bg-leaf/10 text-leaf"
                badge={`+${number.format(current.farmer)} this month`} trend={growth('farmer')}>
                <Spark rows={data.signups} series="farmer" />
            </Stat>
            <Stat label="Buyers" value={data.users.buyer ?? 0} to="/admin/users" icon={ShoppingBasket} tone="bg-info/10 text-info"
                badge={`+${number.format(current.buyer)} this month`} trend={growth('buyer')}>
                <Spark rows={data.signups} series="buyer" />
            </Stat>
            <Stat label="Cooperatives" value={data.cooperatives} to="/admin/cooperatives" icon={Building2} tone="bg-marigold/25 text-ink"
                badge={`${number.format(data.pending_cooperatives)} pending`}
                trend={{ text: `${number.format(approved)} approved, ${count(data.users.cooperative ?? 0, 'staff account')}` }}>
                <Meter value={approved} total={data.cooperatives} />
            </Stat>
            <Stat label="Listings on sale" value={data.listings} to="/admin/listings" icon={ListChecks} tone="bg-clay/10 text-clay"
                badge={`${number.format(data.blocked_listings)} hidden`}
                trend={{ text: `${count(data.categories.filter((c) => c.total > 0).length, 'category', 'categories')} with produce` }}>
                <Meter value={data.listings} total={allListings} />
            </Stat>
        </div>
    );
}

function Stat({ label, value, to, icon: Icon, tone, badge, trend, children }) {
    return (
        <Card className="relative gap-2 hover:border-leaf has-focus-visible:border-leaf">
            <CardHeader>
                <CardDescription className="flex items-center gap-2">
                    <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded-md ${tone}`}><Icon size={20} /></span>
                    <Link to={to} className="font-medium after:absolute after:inset-0">{label}</Link>
                </CardDescription>
                <CardAction className="hidden sm:block"><Badge variant="outline">{badge}</Badge></CardAction>
            </CardHeader>
            <CardContent className="space-y-2">
                <p className="text-3xl font-bold tabular-nums">{number.format(value)}</p>
                <Badge variant="outline" className="sm:hidden">{badge}</Badge>
                <div className="hidden h-10 items-center sm:flex">{children}</div>
                <p className="flex items-start gap-1 text-sm text-muted">
                    {trend.icon && <trend.icon size={16} aria-hidden="true" className="mt-0.5 shrink-0" />}
                    {trend.text}
                </p>
            </CardContent>
        </Card>
    );
}

function Spark({ rows, series }) {
    return (
        <ChartContainer config={accountSeries} className="aspect-auto h-10 w-full" aria-hidden="true">
            <AreaChart data={rows} margin={{ top: 2, bottom: 0, left: 0, right: 0 }} accessibilityLayer={false}>
                <Area dataKey={series} type="monotone" stroke={`var(--color-${series})`} strokeWidth={2}
                    fill={`var(--color-${series})`} fillOpacity={0.15} isAnimationActive={false} />
            </AreaChart>
        </ChartContainer>
    );
}

function Meter({ value, total }) {
    return (
        <span aria-hidden="true" className="h-2 w-full overflow-hidden rounded-full bg-line">
            <span className="block h-full bg-leaf" style={{ width: `${total ? (value / total) * 100 : 0}%` }} />
        </span>
    );
}

function AccountsChart({ rows }) {
    const [range, setRange] = useState('6');
    const shown = rows.slice(-Number(range));
    const total = shown.reduce((sum, r) => sum + r.farmer + r.buyer, 0);

    return (
        <Card className="min-w-0 xl:col-span-2">
            <CardHeader className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <CardTitle>New farmers and buyers</CardTitle>
                    <CardDescription>{count(total, 'account')} in the last {range} months</CardDescription>
                </div>
                <ToggleGroup type="single" variant="outline" value={range} onValueChange={(v) => v && setRange(v)} aria-label="Months shown">
                    {['3', '6', '12'].map((v) => (
                        <ToggleGroupItem key={v} value={v} className="h-11 px-3 data-[state=on]:bg-leaf data-[state=on]:text-surface">{v} months</ToggleGroupItem>
                    ))}
                </ToggleGroup>
            </CardHeader>
            <CardContent>
                <ChartContainer config={accountSeries} className="aspect-auto h-64 w-full">
                    <AreaChart data={shown} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                        <CartesianGrid vertical={false} stroke="var(--color-line)" />
                        <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} tickFormatter={(v) => month(v)} />
                        <YAxis width={32} tickLine={false} axisLine={false} allowDecimals={false} />
                        <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, items) => month(items[0].payload.month, 'long')} />} />
                        <ChartLegend content={<ChartLegendContent />} />
                        {Object.keys(accountSeries).map((key) => (
                            <Area key={key} dataKey={key} type="monotone" stroke={`var(--color-${key})`} strokeWidth={2}
                                fill={`var(--color-${key})`} fillOpacity={0.15} isAnimationActive={false} />
                        ))}
                    </AreaChart>
                </ChartContainer>
                <table className="sr-only">
                    <caption>New farmers and buyers by month</caption>
                    <thead><tr><th>Month</th><th>Farmers</th><th>Buyers</th></tr></thead>
                    <tbody>{shown.map((r) => <tr key={r.month}><th>{month(r.month, 'long')}</th><td>{r.farmer}</td><td>{r.buyer}</td></tr>)}</tbody>
                </table>
            </CardContent>
        </Card>
    );
}

function CategoryChart({ rows }) {
    // The four largest categories, then everything else together.
    const rest = rows.slice(4).reduce((sum, r) => sum + r.total, 0);
    const slices = [...rows.slice(0, 4), ...(rest ? [{ name: 'Other', total: rest }] : [])].filter((r) => r.total > 0);
    const total = slices.reduce((sum, r) => sum + r.total, 0);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Listings by category</CardTitle>
                <CardDescription>Produce on sale now</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
                {total === 0 ? <p className="text-sm text-muted">Nothing is on sale yet. Listings appear here when farmers add produce.</p> : (
                    <>
                        <ChartContainer config={{ total: { label: 'Listings' } }} className="mx-auto aspect-square h-44">
                            <PieChart>
                                <ChartTooltip content={<ChartTooltipContent nameKey="name" hideLabel />} />
                                <Pie data={slices} dataKey="total" nameKey="name" innerRadius={56} outerRadius={84}
                                    stroke="var(--color-surface)" strokeWidth={2} isAnimationActive={false}>
                                    {slices.map((r, i) => <Cell key={r.name} fill={sliceColors[i]} />)}
                                    <Label position="center" value={number.format(total)} className="fill-ink text-3xl font-bold" />
                                </Pie>
                            </PieChart>
                        </ChartContainer>
                        <ul className="space-y-1 text-sm">
                            {slices.map((r, i) => (
                                <li key={r.name} className="flex items-center gap-2">
                                    <span aria-hidden="true" className="size-3 shrink-0 rounded-sm" style={{ background: sliceColors[i] }} />
                                    <span className="mr-auto">{r.name}</span>
                                    <span className="font-medium tabular-nums">{number.format(r.total)}</span>
                                    <span className="w-10 text-right text-muted tabular-nums">{Math.round((r.total / total) * 100)}%</span>
                                </li>
                            ))}
                        </ul>
                    </>
                )}
            </CardContent>
        </Card>
    );
}

const tabs = [
    ['listings', 'Listings', '/admin/listings'],
    ['cooperatives', 'Cooperatives', '/admin/cooperatives'],
    ['accounts', 'Accounts', '/admin/users'],
];

/** One table area with a tab for each kind of record. */
function Records({ cooperatives }) {
    const [tab, setTab] = useState('listings');
    const listings = useFetch('/admin/products');
    const accounts = useFetch('/admin/users');
    const current = tabs.find(([key]) => key === tab);

    return (
        <Card className="min-w-0 gap-0 py-0">
            <Tabs value={tab} onValueChange={setTab} className="gap-0">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b p-3">
                    <TabsList className="h-auto!">
                        {tabs.map(([key, label]) => <TabsTrigger key={key} value={key} className="h-11 px-3">{label}</TabsTrigger>)}
                    </TabsList>
                    <Button asChild variant="outline">
                        <Link to={current[2]}>View all {current[1].toLowerCase()} <ArrowRight aria-hidden="true" /></Link>
                    </Button>
                </div>
                <TabsContent value="listings">
                    <State request={listings} label="listings">
                        {({ data }) => data.length === 0
                            ? <Empty title="No listings yet">They appear here when a farmer or cooperative adds produce.</Empty>
                            : <ListingTable rows={data.slice(0, 8)} />}
                    </State>
                </TabsContent>
                <TabsContent value="cooperatives">
                    {cooperatives.length === 0
                        ? <Empty title="No cooperatives yet">They appear here after staff register.</Empty>
                        : <CooperativeTable rows={cooperatives} />}
                </TabsContent>
                <TabsContent value="accounts">
                    <State request={accounts} label="accounts">
                        {({ data }) => <AccountTable rows={data.slice(0, 8)} />}
                    </State>
                </TabsContent>
            </Tabs>
        </Card>
    );
}

function ListingTable({ rows }) {
    return (
        <DataTable head={[['Produce'], ['Farmer'], ['Price', 'text-right'], ['Quantity', 'text-right']]}>
            {rows.map((p) => (
                <TableRow key={p.id}>
                    <TableCell className="whitespace-normal">
                        <span className="font-medium">{p.name}</span>
                        {p.blocked_at && <Badge className="ml-2 bg-warning-bg text-warning">Hidden</Badge>}
                        <span className="block text-muted">{p.category.name}</span>
                    </TableCell>
                    <TableCell className="whitespace-normal">{p.farmer.name}<span className="block text-muted">{p.farmer.cooperative?.name}</span></TableCell>
                    <TableCell className="text-right font-medium text-clay tabular-nums">Rs. {number.format(p.price)}<span className="block font-normal text-muted">per {p.unit}</span></TableCell>
                    <TableCell className="text-right tabular-nums">{number.format(p.quantity)} {p.unit}</TableCell>
                </TableRow>
            ))}
        </DataTable>
    );
}

function CooperativeTable({ rows }) {
    return (
        <DataTable head={[['Name'], ['Farmers', 'text-right'], ['Listings', 'text-right'], ['Status']]}>
            {rows.map((c) => (
                <TableRow key={c.id}>
                    <TableCell className="whitespace-normal"><span className="font-medium">{c.name}</span><span className="block text-muted">{c.district}</span></TableCell>
                    <TableCell className="text-right tabular-nums">{number.format(c.farmers)}</TableCell>
                    <TableCell className="text-right tabular-nums">{number.format(c.listings)}</TableCell>
                    <TableCell>
                        <Badge className={c.approved ? 'bg-leaf/10 text-leaf-dark' : 'bg-warning-bg text-warning'}>{c.approved ? 'Approved' : 'Pending'}</Badge>
                    </TableCell>
                </TableRow>
            ))}
        </DataTable>
    );
}

function AccountTable({ rows }) {
    return (
        <DataTable head={[['Name'], ['Role'], ['Joined', 'text-right']]}>
            {rows.map((u) => (
                <TableRow key={u.id}>
                    <TableCell className="whitespace-normal">
                        <span className="flex items-center gap-3">
                            <Initials name={u.name} />
                            <span className="font-medium">{u.name}</span>
                        </span>
                    </TableCell>
                    <TableCell className="whitespace-normal">{roleNames[u.role]}</TableCell>
                    <TableCell className="text-right">{day(u.created_at)}</TableCell>
                </TableRow>
            ))}
        </DataTable>
    );
}
