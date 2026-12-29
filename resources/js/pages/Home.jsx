import { useState } from 'react';
import { MapPin, Phone, Search, ShoppingBasket } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { NativeSelect, useFetch } from '../ui';
import { Empty, Pager, Panel, State, Status, count, number } from '../shared';

export default function Home() {
    const [filters, setFilters] = useState({ q: '', category_id: '', sort: 'newest', page: 1 });
    const set = (name) => (e) => setFilters({ ...filters, [name]: e.target.value, page: 1 });
    const categories = useFetch('/categories');
    const products = useFetch('/products', filters);

    return (
        <div className="space-y-4">
            <section className="rounded-lg bg-forest p-5 text-forest-text sm:p-8">
                <h1 className="text-2xl font-bold text-surface sm:text-3xl">Fresh produce from cooperatives</h1>
                <p className="mt-1 max-w-xl">Call the cooperative to buy. Every farmer listed here has been verified.</p>
                <div className="mt-4 grid gap-3 text-ink sm:grid-cols-[2fr_1fr_1fr]">
                    <div className="relative">
                        <Search size={20} aria-hidden="true" className="absolute top-3 left-3 text-muted" />
                        <Input className="pl-10" aria-label="Search produce" placeholder="Search produce" value={filters.q} onChange={set('q')} />
                    </div>
                    <NativeSelect aria-label="Category" value={filters.category_id} onChange={set('category_id')}>
                        <option value="">All categories</option>
                        {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </NativeSelect>
                    <NativeSelect aria-label="Sort by" value={filters.sort} onChange={set('sort')}>
                        <option value="newest">Newest</option>
                        <option value="price_asc">Price: low to high</option>
                        <option value="price_desc">Price: high to low</option>
                    </NativeSelect>
                </div>
            </section>

            <State request={products} label="produce">
                {(page) => page.data.length === 0
                    ? <Panel><Empty icon={ShoppingBasket} title="No produce matches your search">Try another word or choose "All categories".</Empty></Panel>
                    : (
                        <>
                            <p role="status" className="text-sm text-muted">{count(page.total, 'listing')}</p>
                            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                {page.data.map((p) => <Produce key={p.id} p={p} />)}
                            </ul>
                            {page.last_page > 1 && <Panel className="[&_nav]:border-0"><Pager data={page} onPage={(n) => setFilters({ ...filters, page: n })} /></Panel>}
                        </>
                    )}
            </State>
        </div>
    );
}

function Produce({ p }) {
    const coop = p.farmer.cooperative;

    return (
        <li>
            <Card className="h-full gap-3 px-4">
                <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-bold">{p.name}</h2>
                    <Status tone="good">{p.category.name}</Status>
                </div>
                <p><span className="text-3xl font-bold text-clay tabular-nums">Rs. {number.format(p.price)}</span> <span className="text-muted">per {p.unit}</span></p>
                <p className="text-sm font-medium">{number.format(p.quantity)} {p.unit} available</p>
                <div className="mt-auto border-t pt-3 text-sm text-muted">
                    <p className="font-medium text-ink">{p.farmer.name}</p>
                    <p>{coop?.name}</p>
                    <p className="flex items-center gap-1"><MapPin size={16} aria-hidden="true" /> {coop?.district}</p>
                </div>
                {coop?.phone && (
                    <Button asChild variant="outline">
                        <a href={`tel:${coop.phone}`}><Phone aria-hidden="true" /> Call {coop.phone}</a>
                    </Button>
                )}
            </Card>
        </li>
    );
}
