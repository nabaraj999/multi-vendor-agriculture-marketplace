import { useState } from 'react';
import { Check, Plus, Search, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TableCell, TableRow } from '@/components/ui/table';
import { api } from '../api';
import { ErrorText, Field, useAuth, useFetch } from '../ui';
import { DataTable, Empty, FormDialog, Initials, PageHeader, Panel, State, Status, count, number, useAction } from '../shared';
import { NotApproved } from './common';

export default function Farmers() {
    const { user } = useAuth();

    if (!user.cooperative?.approved_at) return <NotApproved />;

    return <Members />;
}

function Members() {
    const farmers = useFetch('/farmers');
    const [error, run] = useAction(farmers.reload);
    const [adding, setAdding] = useState(false);
    const [q, setQ] = useState('');
    const waiting = farmers.data?.filter((f) => !f.verified_at).length ?? 0;

    async function add(values) {
        await api.post('/farmers', values);
        farmers.reload();
    }

    return (
        <div className="space-y-4">
            <PageHeader title="Farmer members" description={farmers.data && `${count(farmers.data.length, 'farmer')}, ${number.format(waiting)} waiting for verification`}>
                <Button onClick={() => setAdding(true)}><Plus aria-hidden="true" /> Add farmer</Button>
            </PageHeader>
            <ErrorText>{error}</ErrorText>
            <Panel>
                <div className="relative border-b p-3">
                    <Search size={20} aria-hidden="true" className="absolute top-6 left-6 text-muted" />
                    <Input className="pl-10" aria-label="Search farmers" placeholder="Search name or phone" value={q} onChange={(e) => setQ(e.target.value)} />
                </div>
                <State request={farmers} label="farmers">
                    {(all) => {
                        const rows = all.filter((f) => `${f.name} ${f.phone}`.toLowerCase().includes(q.trim().toLowerCase()));
                        if (all.length === 0) return <Empty icon={UserRound} title="No farmers yet">Press "Add farmer" to add your first member.</Empty>;
                        if (rows.length === 0) return <Empty icon={Search} title="No farmers match your search" />;
                        return (
                            <DataTable head={[['Farmer'], ['Status'], ['Action', 'text-right']]}>
                                {rows.map((f) => (
                                    <TableRow key={f.id}>
                                        <TableCell>
                                            <span className="flex items-center gap-3">
                                                <Initials name={f.name} />
                                                <span><span className="block font-medium">{f.name}</span><span className="block text-muted">{f.phone}</span></span>
                                            </span>
                                        </TableCell>
                                        <TableCell><Status tone={f.verified_at ? 'good' : 'warn'}>{f.verified_at ? 'Verified' : 'Waiting'}</Status></TableCell>
                                        <TableCell className="text-right">
                                            {!f.verified_at && (
                                                <Button onClick={() => run(() => api.post(`/farmers/${f.id}/verify`))}><Check aria-hidden="true" /> Verify</Button>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </DataTable>
                        );
                    }}
                </State>
            </Panel>
            <FormDialog open={adding} onClose={() => setAdding(false)} onSubmit={add} title="Add a farmer" submitLabel="Add farmer"
                description="For members who do not use a smartphone. You list produce for them.">
                <Field label="Full name"><Input name="name" required /></Field>
                <Field label="Phone"><Input type="tel" name="phone" required /></Field>
            </FormDialog>
        </div>
    );
}
