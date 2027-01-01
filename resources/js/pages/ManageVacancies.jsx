import { useState } from 'react';
import { Megaphone, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { TableCell, TableRow } from '@/components/ui/table';
import { api } from '../api';
import { ErrorText, Field, NativeSelect, PhoneInput, useAuth, useFetch } from '../ui';
import { ConfirmDialog, DataTable, Empty, FormDialog, PageHeader, Panel, State, Status, useAction } from '../shared';
import { day, vacancyTypes } from '../store/VacancyCard';
import { NotApproved } from './common';

/** Vacancy posting for shop staff and the administrator. */
export default function ManageVacancies() {
    const { user } = useAuth();
    if (user.role === 'cooperative' && !user.cooperative?.approved_at) return <NotApproved />;

    return <Manage />;
}

const today = () => new Date().toLocaleDateString('en-CA');

function Manage() {
    const { user } = useAuth();
    const isAdmin = user.role === 'admin';
    const list = useFetch('/my-vacancies');
    const [error, run] = useAction(list.reload);
    const [editing, setEditing] = useState(null); // null closed, {} new
    const [confirm, setConfirm] = useState(null);

    async function save(values) {
        if (editing.id) await api.put(`/my-vacancies/${editing.id}`, values);
        else await api.post('/my-vacancies', values);
        list.reload();
    }

    const remove = (v) => setConfirm({
        title: `Delete "${v.title}"?`, text: 'It will be removed from the website.', label: 'Delete',
        run: () => run(() => api.delete(`/my-vacancies/${v.id}`)),
    });

    return (
        <div className="space-y-4">
            <PageHeader title="Vacancies" description={isAdmin ? 'Everything posted by you and by shops.' : 'Jobs, training and notices shown on the website.'}>
                <Button onClick={() => setEditing({})}><Plus aria-hidden="true" /> Add vacancy</Button>
            </PageHeader>
            <ErrorText>{error}</ErrorText>
            <Panel>
                <State request={list} label="vacancies">
                    {(rows) => rows.length === 0
                        ? <Empty icon={Megaphone} title="Nothing posted yet">Press "Add vacancy" to publish one.</Empty>
                        : (
                            <DataTable head={[['Vacancy'], ['Last date'], ['Status'], ['Actions', 'text-right']]}>
                                {rows.map((v) => {
                                    const open = v.deadline >= today();
                                    return (
                                        <TableRow key={v.id}>
                                            <TableCell className="whitespace-normal"><span className="font-medium">{v.title}</span><span className="block text-muted">{vacancyTypes[v.type]}{isAdmin && `, ${v.cooperative?.name ?? 'Administrator'}`}</span></TableCell>
                                            <TableCell>{day(v.deadline)}</TableCell>
                                            <TableCell><Status tone={open ? 'good' : 'plain'}>{open ? 'Open' : 'Closed'}</Status></TableCell>
                                            <TableCell className="text-right">
                                                <span className="inline-flex gap-2">
                                                    <Button variant="outline" aria-label={`Edit ${v.title}`} onClick={() => setEditing(v)}><Pencil aria-hidden="true" /> Edit</Button>
                                                    <Button variant="outline" className="text-danger hover:text-danger" aria-label={`Delete ${v.title}`} onClick={() => remove(v)}><Trash2 aria-hidden="true" /> Delete</Button>
                                                </span>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </DataTable>
                        )}
                </State>
            </Panel>
            <FormDialog open={editing !== null} onClose={() => setEditing(null)} onSubmit={save}
                title={editing?.id ? 'Edit vacancy' : 'Add vacancy'} submitLabel={editing?.id ? 'Save changes' : 'Publish'}>
                <div className="max-h-[60dvh] space-y-3 overflow-y-auto px-1">
                    <Field label="Type">
                        <NativeSelect name="type" defaultValue={editing?.type ?? 'job'}>
                            {Object.entries(vacancyTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                        </NativeSelect>
                    </Field>
                    <Field label="Title"><Input name="title" maxLength={120} required defaultValue={editing?.title} /></Field>
                    <Field label="Details: work, qualification, pay and how to apply"><Textarea name="description" rows="5" maxLength={2000} required defaultValue={editing?.description} /></Field>
                    <div className="grid grid-cols-2 gap-3">
                        <Field label="Positions (optional)"><Input type="number" name="openings" min="1" max="1000" defaultValue={editing?.openings ?? ''} /></Field>
                        <Field label="Last date"><Input type="date" name="deadline" min={today()} required defaultValue={editing?.deadline} /></Field>
                    </div>
                    <Field label="Place (optional)"><Input name="location" maxLength={150} defaultValue={editing?.location ?? ''} placeholder="Ward and tole" /></Field>
                    <Field label="Contact phone"><PhoneInput name="contact_phone" required defaultValue={editing?.contact_phone ?? user.phone} /></Field>
                </div>
            </FormDialog>
            <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
        </div>
    );
}
