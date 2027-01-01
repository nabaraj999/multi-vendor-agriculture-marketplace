import { useState } from 'react';
import { Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { TableCell, TableRow } from '@/components/ui/table';
import { api } from '../api';
import { EmailInput, ErrorText, Field, NativeSelect, PhoneInput, useAuth, useFetch } from '../ui';
import { ConfirmDialog, DataTable, Empty, FormDialog, Initials, PageHeader, Panel, State, Status, count, number, useAction } from '../shared';
import { NotApproved } from './common';

const positions = { manager: 'Manager', sales: 'Sales', packing: 'Packing', delivery: 'Delivery', accountant: 'Accountant', other: 'Other' };

/** Staff records for a shop, or for the administrator's own team. */
export default function Staff() {
    const { user } = useAuth();
    if (user.role === 'cooperative' && !user.cooperative?.approved_at) return <NotApproved />;

    return <Manage />;
}

function Manage() {
    const list = useFetch('/staff');
    const [error, run] = useAction(list.reload);
    const [editing, setEditing] = useState(null); // null closed, {} new
    const [confirm, setConfirm] = useState(null);
    const [q, setQ] = useState('');
    const working = list.data?.filter((m) => m.is_active).length ?? 0;

    async function save(values) {
        if (editing.id) await api.put(`/staff/${editing.id}`, values);
        else await api.post('/staff', values);
        list.reload();
    }

    const remove = (m) => setConfirm({
        title: `Delete ${m.name}?`, text: 'The record is removed for good. To keep it, edit it and mark the person as left.', label: 'Delete',
        run: () => run(() => api.delete(`/staff/${m.id}`)),
    });

    return (
        <div className="space-y-4">
            <PageHeader title="Staff" description={list.data && `${count(list.data.length, 'record')}, ${number.format(working)} working now`}>
                <Button onClick={() => setEditing({})}><Plus aria-hidden="true" /> Add staff</Button>
            </PageHeader>
            <ErrorText>{error}</ErrorText>
            <Panel>
                <div className="relative border-b p-3">
                    <Search size={20} aria-hidden="true" className="absolute top-6 left-6 text-muted" />
                    <Input className="pl-10" aria-label="Search staff" placeholder="Search name, phone or position" value={q} onChange={(e) => setQ(e.target.value)} />
                </div>
                <State request={list} label="staff">
                    {(all) => {
                        const rows = all.filter((m) => `${m.name} ${m.phone} ${positions[m.position]}`.toLowerCase().includes(q.trim().toLowerCase()));
                        if (all.length === 0) return <Empty icon={Users} title="No staff added yet">Press "Add staff" to add the first person.</Empty>;
                        if (rows.length === 0) return <Empty icon={Search} title="No staff match your search" />;
                        return (
                            <DataTable head={[['Name'], ['Contact'], ['Joined'], ['Salary', 'text-right'], ['Status'], ['Actions', 'text-right']]}>
                                {rows.map((m) => (
                                    <TableRow key={m.id}>
                                        <TableCell>
                                            <span className="flex items-center gap-3">
                                                <Initials name={m.name} />
                                                <span><span className="block font-medium">{m.name}</span><span className="block text-muted">{positions[m.position]}</span></span>
                                            </span>
                                        </TableCell>
                                        <TableCell>{m.phone}<span className="block text-muted">{m.address}</span></TableCell>
                                        <TableCell>{m.joined_on ?? 'Not given'}</TableCell>
                                        <TableCell className="text-right tabular-nums">{m.salary === null ? 'Not given' : `Rs. ${number.format(m.salary)}`}</TableCell>
                                        <TableCell><Status tone={m.is_active ? 'good' : 'plain'}>{m.is_active ? 'Working' : 'Left'}</Status></TableCell>
                                        <TableCell className="text-right">
                                            <span className="inline-flex gap-2">
                                                <Button variant="outline" aria-label={`Edit ${m.name}`} onClick={() => setEditing(m)}><Pencil aria-hidden="true" /> Edit</Button>
                                                <Button variant="outline" className="text-danger hover:text-danger" aria-label={`Delete ${m.name}`} onClick={() => remove(m)}><Trash2 aria-hidden="true" /> Delete</Button>
                                            </span>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </DataTable>
                        );
                    }}
                </State>
            </Panel>
            <FormDialog open={editing !== null} onClose={() => setEditing(null)} onSubmit={save}
                title={editing?.id ? `Edit ${editing.name}` : 'Add staff'} submitLabel={editing?.id ? 'Save changes' : 'Add staff'}>
                <Fields m={editing ?? {}} />
            </FormDialog>
            <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
        </div>
    );
}

function Fields({ m }) {
    return (
        <div className="grid max-h-[60dvh] gap-3 overflow-y-auto px-1 sm:grid-cols-2">
            <Field label="Full name"><Input name="name" maxLength={100} required defaultValue={m.name} /></Field>
            <Field label="Position">
                <NativeSelect name="position" defaultValue={m.position ?? 'sales'}>
                    {Object.entries(positions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </NativeSelect>
            </Field>
            <Field label="Phone"><PhoneInput required defaultValue={m.phone} /></Field>
            <Field label="Email (optional)"><EmailInput defaultValue={m.email ?? ''} /></Field>
            <Field label="Address"><Input name="address" maxLength={150} required defaultValue={m.address} /></Field>
            <Field label="Citizenship number (optional)"><Input name="citizenship_number" maxLength={30} defaultValue={m.citizenship_number ?? ''} /></Field>
            <Field label="Joined on (optional)"><Input type="date" name="joined_on" max={new Date().toLocaleDateString('en-CA')} defaultValue={m.joined_on ?? ''} /></Field>
            <Field label="Monthly salary, Rs. (optional)"><Input type="number" name="salary" min="0" step="0.01" defaultValue={m.salary ?? ''} /></Field>
            <Field label="Emergency contact (optional)"><PhoneInput name="emergency_phone" defaultValue={m.emergency_phone ?? ''} /></Field>
            <Field label="Status">
                <NativeSelect name="is_active" defaultValue={m.is_active === false ? '0' : '1'}>
                    <option value="1">Working</option>
                    <option value="0">Left</option>
                </NativeSelect>
            </Field>
            <div className="sm:col-span-2">
                <Field label="Note (optional)"><Textarea name="note" rows="2" maxLength={300} defaultValue={m.note ?? ''} /></Field>
            </div>
        </div>
    );
}
