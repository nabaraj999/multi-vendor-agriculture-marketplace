import { useState } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Building2, Check, Eye, EyeOff, Pencil, Plus, Search, Tags, Trash2, UserCheck, UserX, Users as UsersIcon, ListChecks } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TableCell, TableRow } from '@/components/ui/table';
import { api } from '../api';
import { ErrorText, Field, NativeSelect, useFetch } from '../ui';
import { ConfirmDialog, DataTable, Empty, FormDialog, Initials, PageHeader, Pager, Panel, State, Status, count, number, useAction } from '../shared';
import Overview from './AdminOverview';

export default function Admin() {
    return (
        <div className="space-y-4">
            <Routes>
                <Route index element={<Overview />} />
                <Route path="cooperatives" element={<Cooperatives />} />
                <Route path="users" element={<UsersPage />} />
                <Route path="categories" element={<Categories />} />
                <Route path="listings" element={<AdminListings />} />
            </Routes>
        </div>
    );
}

function Cooperatives() {
    const list = useFetch('/admin/cooperatives');
    const [error, run] = useAction(list.reload);
    const pending = list.data?.filter((c) => !c.approved_at).length ?? 0;

    return (
        <>
            <PageHeader title="Cooperatives" description={list.data && `${count(list.data.length, 'cooperative')}, ${number.format(pending)} waiting for approval`} />
            <ErrorText>{error}</ErrorText>
            <Panel>
                <State request={list} label="cooperatives">
                    {(rows) => rows.length === 0
                        ? <Empty icon={Building2} title="No cooperatives yet">They appear here after cooperative staff register.</Empty>
                        : (
                            <DataTable head={[['Cooperative'], ['Phone'], ['Members', 'text-right'], ['Status'], ['Action', 'text-right']]}>
                                {rows.map((c) => (
                                    <TableRow key={c.id}>
                                        <TableCell><span className="font-medium">{c.name}</span><span className="block text-muted">{c.district}</span></TableCell>
                                        <TableCell>{c.phone}</TableCell>
                                        <TableCell className="text-right tabular-nums">{number.format(c.members_count)}</TableCell>
                                        <TableCell><Status tone={c.approved_at ? 'good' : 'warn'}>{c.approved_at ? 'Approved' : 'Pending'}</Status></TableCell>
                                        <TableCell className="text-right">
                                            {!c.approved_at && (
                                                <Button onClick={() => run(() => api.post(`/admin/cooperatives/${c.id}/approve`))}>
                                                    <Check aria-hidden="true" /> Approve
                                                </Button>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </DataTable>
                        )}
                </State>
            </Panel>
        </>
    );
}

const roles = { farmer: 'Farmer', cooperative: 'Cooperative staff', buyer: 'Buyer', admin: 'Admin' };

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
                            <DataTable head={[['Name'], ['Contact'], ['Cooperative'], ['Status'], ['Action', 'text-right']]}>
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
                        ? <Empty icon={ListChecks} title="No listings yet">They appear here when a farmer or cooperative adds produce.</Empty>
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
