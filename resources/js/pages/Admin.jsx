import { useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Building2, Check, ExternalLink, Eye, EyeOff, MapPin, Pencil, Plus, Search, Tags, Trash2, UserCheck, UserX, X, Users as UsersIcon, ListChecks } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TableCell, TableRow } from '@/components/ui/table';
import { api } from '../api';
import { ErrorText, Field, NativeSelect, useFetch } from '../ui';
import { ConfirmDialog, DataTable, Empty, FormDialog, Initials, PageHeader, Pager, Panel, State, Status, count, number, useAction } from '../shared';
import Overview from './AdminOverview';
import ManageVacancies from './ManageVacancies';
import Staff from './Staff';
import LocationMap from '../components/LocationMap';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export default function Admin() {
    return (
        <div className="space-y-4">
            <Routes>
                <Route index element={<Overview />} />
                <Route path="cooperatives" element={<Cooperatives />} />
                <Route path="users" element={<UsersPage />} />
                <Route path="categories" element={<Categories />} />
                <Route path="listings" element={<AdminListings />} />
                <Route path="vacancies" element={<ManageVacancies />} />
                <Route path="staff" element={<Staff />} />
            </Routes>
        </div>
    );
}

function Cooperatives() {
    const list = useFetch('/admin/cooperatives');
    const [reviewing, setReviewing] = useState(null);
    const pending = list.data?.filter((c) => !c.approved_at && !c.rejected_at).length ?? 0;

    return (
        <>
            <PageHeader title="Shops" description={list.data && `${count(list.data.length, 'shop')}, ${number.format(pending)} waiting for approval`} />
            <Panel>
                <State request={list} label="cooperatives">
                    {(rows) => rows.length === 0
                        ? <Empty icon={Building2} title="No shops yet">Applications from the website appear here.</Empty>
                        : (
                            <DataTable head={[['Shop'], ['Contact'], ['Members', 'text-right'], ['Status'], ['Action', 'text-right']]}>
                                {rows.map((c) => (
                                    <TableRow key={c.id}>
                                        <TableCell><span className="font-medium">{c.name}</span><span className="block text-muted">{c.ward ? `Ward ${c.ward}, ${c.address}` : c.district}</span></TableCell>
                                        <TableCell>{c.members[0]?.name}<span className="block text-muted">{c.phone}</span></TableCell>
                                        <TableCell className="text-right tabular-nums">{number.format(c.members_count)}</TableCell>
                                        <TableCell><Status tone={c.approved_at ? 'good' : c.rejected_at ? 'bad' : 'warn'}>{c.approved_at ? 'Approved' : c.rejected_at ? 'Rejected' : 'Pending'}</Status></TableCell>
                                        <TableCell className="text-right">
                                            <Button variant={c.approved_at || c.rejected_at ? 'outline' : 'default'} onClick={() => setReviewing(c)} aria-label={`Review ${c.name}`}>
                                                <Search aria-hidden="true" /> Review
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </DataTable>
                        )}
                </State>
            </Panel>
            <Dialog open={reviewing !== null} onOpenChange={(open) => !open && setReviewing(null)}>
                <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
                    {reviewing && <Review c={reviewing} onDone={() => { setReviewing(null); list.reload(); }} />}
                </DialogContent>
            </Dialog>
        </>
    );
}

const documentNames = {
    registration_certificate: 'Registration certificate', pan_certificate: 'PAN certificate',
    contact_citizenship: 'Contact person citizenship', office_photo: 'Office photo',
};

const checks = [
    ['registration', 'I confirmed the registration number with the municipality.'],
    ['pan', 'I searched the PAN on the Inland Revenue Department website and the name matches.'],
    ['documents', 'The names and numbers on the documents match this form.'],
    ['phone', 'I called the phone number and spoke with the contact person.'],
    ['location', 'The office photo and map location show a real shop.'],
];

/** Everything the administrator needs to accept or refuse one application. */
function Review({ c, onDone }) {
    const [ticked, setTicked] = useState([]);
    const [reason, setReason] = useState('');
    const [error, run] = useAction(onDone);
    const facts = [
        ['Registration number', c.registration_number], ['Applied on', new Date(c.created_at).toLocaleDateString('en-GB', { dateStyle: 'medium' })], ['PAN', c.pan_number],
        ['Address', c.ward && `Ward ${c.ward}, ${c.address}`],
        ['Contact person', c.members[0] && `${c.members[0].name}, ${c.members[0].email}`], ['Phone', c.phone],
    ];

    return (
        <>
            <DialogHeader>
                <DialogTitle className="pr-10">{c.name}</DialogTitle>
                <DialogDescription>{c.rejection_reason ? `Rejected: ${c.rejection_reason}` : c.approved_at ? 'Approved.' : 'Waiting for your decision.'}</DialogDescription>
            </DialogHeader>
            <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
                {facts.map(([label, value]) => <div key={label}><dt className="text-muted">{label}</dt><dd className="font-medium break-words">{value || 'Not given'}</dd></div>)}
            </dl>

            <h3 className="font-bold">Documents</h3>
            {c.documents.length === 0 && <p className="text-sm text-muted">None were sent with this application.</p>}
            <ul className="space-y-2">
                {c.documents.map((d) => (
                    <li key={d.id} className="flex flex-wrap items-center gap-2">
                        <Button asChild variant="outline">
                            <a href={`/api/admin/documents/${d.id}`} target="_blank" rel="noreferrer"><ExternalLink aria-hidden="true" /> {documentNames[d.type]}</a>
                        </Button>
                        {d.repeated && <Status tone="bad">Same file sent by another shop</Status>}
                    </li>
                ))}
            </ul>

            {c.latitude !== null && (
                <>
                    <h3 className="font-bold">Location</h3>
                    <LocationMap value={[c.latitude, c.longitude]} className="h-64" />
                    <div className="flex flex-wrap gap-2">
                        <Button asChild variant="outline">
                            <a href={`https://www.google.com/maps/search/?api=1&query=${c.latitude},${c.longitude}`} target="_blank" rel="noreferrer"><MapPin aria-hidden="true" /> Open pin in Google Maps</a>
                        </Button>
                        {c.map_url && <Button asChild variant="outline"><a href={c.map_url} target="_blank" rel="noreferrer"><ExternalLink aria-hidden="true" /> Their business listing</a></Button>}
                    </div>
                </>
            )}

            {!c.approved_at && (
                <>
                    <fieldset className="space-y-2 border-t pt-3">
                        <legend className="font-bold">Before you approve</legend>
                        {checks.map(([key, label]) => (
                            <label key={key} className="flex min-h-11 items-center gap-3 text-sm">
                                <input type="checkbox" className="size-5 shrink-0 accent-leaf" checked={ticked.includes(key)}
                                    onChange={(e) => setTicked(e.target.checked ? [...ticked, key] : ticked.filter((k) => k !== key))} />
                                {label}
                            </label>
                        ))}
                    </fieldset>
                    <Button disabled={ticked.length < checks.length} onClick={() => run(() => api.post(`/admin/cooperatives/${c.id}/approve`, { checks: ticked }))}>
                        <Check aria-hidden="true" /> Approve
                    </Button>
                    {!c.rejected_at && (
                        <form className="space-y-2 border-t pt-3" onSubmit={(e) => { e.preventDefault(); run(() => api.post(`/admin/cooperatives/${c.id}/reject`, { reason })); }}>
                            <Field label="Or reject, with a reason the applicant will see"><Input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} required /></Field>
                            <Button variant="outline" className="text-danger hover:text-danger"><X aria-hidden="true" /> Reject application</Button>
                        </form>
                    )}
                    <ErrorText>{error}</ErrorText>
                </>
            )}
        </>
    );
}

const roles = { farmer: 'Farmer', cooperative: 'Shop staff', buyer: 'Buyer', admin: 'Admin' };

function UsersPage() {
    const [filters, setFilters] = useState({ q: '', role: '', page: 1 });
    const set = (name) => (e) => setFilters({ ...filters, [name]: e.target.value, page: 1 });
    const list = useFetch('/admin/users', filters);
    const [error, run] = useAction(list.reload);
    const [confirm, setConfirm] = useState(null);

    function toggle(u) {
        const change = () => run(() => api.post(`/admin/users/${u.id}/suspend`, { suspended: !u.suspended_at }));
        if (u.suspended_at) change();
        else setConfirm({ title: `Suspend ${u.name}?`, text: 'They will not be able to log in.', label: 'Suspend', run: change });
    }

    return (
        <>
            <PageHeader title="Users" description={list.data && count(list.data.total, 'account')} />
            <ErrorText>{error}</ErrorText>
            <Panel>
                <div className="grid gap-3 border-b p-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
                    <div className="relative">
                        <Search size={20} aria-hidden="true" className="absolute top-3 left-3 text-muted" />
                        <Input className="pl-10" aria-label="Search users" placeholder="Search name, email or phone" value={filters.q} onChange={set('q')} />
                    </div>
                    <NativeSelect aria-label="Role" value={filters.role} onChange={set('role')}>
                        <option value="">All roles</option>
                        {Object.entries(roles).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </NativeSelect>
                </div>
                <State request={list} label="users">
                    {({ data }) => data.length === 0
                        ? <Empty icon={UsersIcon} title="No users match your search">Try a shorter name, or choose "All roles".</Empty>
                        : (
                            <DataTable head={[['Name'], ['Contact'], ['Shop'], ['Status'], ['Action', 'text-right']]}>
                                {data.map((u) => (
                                    <TableRow key={u.id}>
                                        <TableCell>
                                            <span className="flex items-center gap-3">
                                                <Initials name={u.name} />
                                                <span><span className="block font-medium">{u.name}</span><span className="block text-muted">{roles[u.role]}</span></span>
                                            </span>
                                        </TableCell>
                                        <TableCell>{u.email}<span className="block text-muted">{u.phone}</span></TableCell>
                                        <TableCell>{u.cooperative?.name ?? 'None'}</TableCell>
                                        <TableCell><Status tone={u.suspended_at ? 'bad' : 'good'}>{u.suspended_at ? 'Suspended' : 'Active'}</Status></TableCell>
                                        <TableCell className="text-right">
                                            {u.role !== 'admin' && (
                                                <Button variant="outline" className={u.suspended_at ? '' : 'text-danger hover:text-danger'} onClick={() => toggle(u)}>
                                                    {u.suspended_at ? <UserCheck aria-hidden="true" /> : <UserX aria-hidden="true" />}
                                                    {u.suspended_at ? 'Restore' : 'Suspend'}
                                                </Button>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </DataTable>
                        )}
                </State>
                <Pager data={list.data} onPage={(page) => setFilters({ ...filters, page })} />
            </Panel>
            <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
        </>
    );
}

function Categories() {
    const list = useFetch('/categories');
    const [error, run] = useAction(list.reload);
    const [confirm, setConfirm] = useState(null);
    const [editing, setEditing] = useState(null); // null closed, {} new, a category to rename

    async function save(values) {
        if (editing.id) await api.put(`/admin/categories/${editing.id}`, values);
        else await api.post('/admin/categories', values);
        list.reload();
    }

    function remove(c) {
        setConfirm({
            title: `Delete the category "${c.name}"?`,
            text: 'A category that still has listings cannot be deleted.',
            label: 'Delete',
            run: () => run(() => api.delete(`/admin/categories/${c.id}`)),
        });
    }

    return (
        <>
            <PageHeader title="Categories" description="Farmers choose one of these for each listing.">
                <Button onClick={() => setEditing({})}><Plus aria-hidden="true" /> Add category</Button>
            </PageHeader>
            <ErrorText>{error}</ErrorText>
            <Panel>
                <State request={list} label="categories">
                    {(rows) => rows.length === 0
                        ? <Empty icon={Tags} title="No categories yet">Add one so farmers can list produce.</Empty>
                        : (
                            <ul className="divide-y">
                                {rows.map((c) => (
                                    <li key={c.id} className="flex flex-wrap items-center gap-3 p-3 sm:px-4">
                                        <span className="grid size-10 place-items-center rounded-md bg-leaf/10 text-leaf"><Tags size={20} aria-hidden="true" /></span>
                                        <span className="mr-auto font-medium">{c.name}</span>
                                        <Button variant="outline" onClick={() => setEditing(c)}><Pencil aria-hidden="true" /> Rename</Button>
                                        <Button variant="outline" className="text-danger hover:text-danger" onClick={() => remove(c)}><Trash2 aria-hidden="true" /> Delete</Button>
                                    </li>
                                ))}
                            </ul>
                        )}
                </State>
            </Panel>
            <FormDialog open={editing !== null} onClose={() => setEditing(null)} onSubmit={save}
                title={editing?.id ? 'Rename category' : 'Add category'} submitLabel={editing?.id ? 'Save name' : 'Add category'}>
                <Field label="Name"><Input name="name" maxLength={60} required defaultValue={editing?.name} /></Field>
            </FormDialog>
            <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
        </>
    );
}

function AdminListings() {
    const [page, setPage] = useState(1);
    const list = useFetch('/admin/products', { page });
    const [error, run] = useAction(list.reload);

    return (
        <>
            <PageHeader title="Listings" description="Hide a listing to remove it from the public produce page." />
            <ErrorText>{error}</ErrorText>
            <Panel>
                <State request={list} label="listings">
                    {({ data }) => data.length === 0
                        ? <Empty icon={ListChecks} title="No listings yet">They appear here when a farmer or shop adds produce.</Empty>
                        : (
                            <DataTable head={[['Produce'], ['Farmer'], ['Price', 'text-right'], ['Quantity', 'text-right'], ['Status'], ['Action', 'text-right']]}>
                                {data.map((p) => (
                                    <TableRow key={p.id}>
                                        <TableCell><span className="font-medium">{p.name}</span><span className="block text-muted">{p.category.name}</span></TableCell>
                                        <TableCell>{p.farmer.name}<span className="block text-muted">{p.farmer.cooperative?.name}</span></TableCell>
                                        <TableCell className="text-right font-medium text-clay tabular-nums">Rs. {number.format(p.price)}<span className="block font-normal text-muted">per {p.unit}</span></TableCell>
                                        <TableCell className="text-right tabular-nums">{number.format(p.quantity)} {p.unit}</TableCell>
                                        <TableCell><Status tone={p.blocked_at ? 'warn' : 'plain'}>{p.blocked_at ? 'Hidden' : 'Not hidden'}</Status></TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="outline" onClick={() => run(() => api.post(`/admin/products/${p.id}/block`, { blocked: !p.blocked_at }))}>
                                                {p.blocked_at ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
                                                {p.blocked_at ? 'Show again' : 'Hide'}
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </DataTable>
                        )}
                </State>
                <Pager data={list.data} onPage={setPage} />
            </Panel>
        </>
    );
}
