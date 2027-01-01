import { useState } from 'react';
import { Pencil, Plus, ShoppingBasket, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { TableCell, TableRow } from '@/components/ui/table';
import { api } from '../api';
import { ErrorText, Field, NativeSelect, useAuth, useFetch } from '../ui';
import { ConfirmDialog, DataTable, Empty, FormDialog, PageHeader, Panel, State, Status, count, number, useAction } from '../shared';
import { NotApproved, listingStatus } from './common';

const units = ['kg', 'quintal', 'dozen', 'bundle', 'piece', 'litre'];

export default function Listings() {
    const { user } = useAuth();
    const isStaff = user.role === 'cooperative';

    if (isStaff && !user.cooperative?.approved_at) return <NotApproved />;

    return <Manage isStaff={isStaff} />;
}

function Manage({ isStaff }) {
    const { user } = useAuth();
    const listings = useFetch('/my-products');
    const [error, run] = useAction(listings.reload);
    const [editing, setEditing] = useState(null); // null closed, {} new, a listing to edit
    const [confirm, setConfirm] = useState(null);

    async function save(values) {
        // Sent as form data so a photo can go with it.
        const body = new FormData();
        Object.entries(values).forEach(([name, value]) => {
            if (name !== 'image' || value.size > 0) body.append(name, value);
        });
        if (editing.id) body.append('_method', 'PUT');
        await api.post(editing.id ? `/my-products/${editing.id}` : '/my-products', body);
        listings.reload();
    }

    function remove(p) {
        setConfirm({
            title: `Delete the listing "${p.name}"?`,
            text: 'Buyers will no longer see it. This cannot be undone.',
            label: 'Delete',
            run: () => run(() => api.delete(`/my-products/${p.id}`)),
        });
    }

    return (
        <div className="space-y-4">
            <PageHeader title={isStaff ? 'Member listings' : 'My listings'} description={listings.data && count(listings.data.length, 'listing')}>
                <Button onClick={() => setEditing({})}><Plus aria-hidden="true" /> Add listing</Button>
            </PageHeader>
            {!isStaff && !user.verified_at && (
                <p className="rounded-lg border border-marigold bg-warning-bg p-4 text-sm text-warning">Buyers will see your listings after your shop verifies you.</p>
            )}
            <ErrorText>{error}</ErrorText>
            <Panel>
                <State request={listings} label="listings">
                    {(rows) => rows.length === 0
                        ? <Empty icon={ShoppingBasket} title="No listings yet">Press "Add listing" to put produce on sale.</Empty>
                        : (
                            <DataTable head={[['Produce'], ...(isStaff ? [['Farmer']] : []), ['Price', 'text-right'], ['Quantity', 'text-right'], ['Status'], ['Actions', 'text-right']]}>
                                {rows.map((p) => {
                                    const [tone, label] = listingStatus(p);
                                    return (
                                        <TableRow key={p.id}>
                                            <TableCell><span className="font-medium">{p.name}</span><span className="block text-muted">{p.category.name}</span></TableCell>
                                            {isStaff && <TableCell>{p.farmer.name}</TableCell>}
                                            <TableCell className="text-right font-medium text-clay tabular-nums">Rs. {number.format(p.price)}<span className="block font-normal text-muted">per {p.unit}</span></TableCell>
                                            <TableCell className="text-right tabular-nums">{number.format(p.quantity)} {p.unit}</TableCell>
                                            <TableCell><Status tone={tone}>{label}</Status></TableCell>
                                            <TableCell className="text-right">
                                                <span className="inline-flex gap-2">
                                                    <Button variant="outline" aria-label={`Edit ${p.name}`} onClick={() => setEditing(p)}><Pencil aria-hidden="true" /> Edit</Button>
                                                    <Button variant="outline" className="text-danger hover:text-danger" aria-label={`Delete ${p.name}`} onClick={() => remove(p)}><Trash2 aria-hidden="true" /> Delete</Button>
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
                title={editing?.id ? `Edit ${editing.name}` : 'Add produce'} submitLabel={editing?.id ? 'Save changes' : 'Add listing'}>
                <ListingFields listing={editing ?? {}} isStaff={isStaff} />
            </FormDialog>
            <ConfirmDialog request={confirm} onClose={() => setConfirm(null)} />
        </div>
    );
}

function ListingFields({ listing, isStaff }) {
    const categories = useFetch('/categories');

    return (
        <>
            {isStaff && !listing.id && <FarmerSelect />}
            <Field label="Name"><Input name="name" required defaultValue={listing.name} /></Field>
            <Field label="Category">
                {categories.data ? (
                    <NativeSelect name="category_id" required defaultValue={listing.category_id ?? ''}>
                        <option value="" disabled>Choose a category</option>
                        {categories.data.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </NativeSelect>
                ) : <span className="block text-muted">{categories.error || 'Loading categories…'}</span>}
            </Field>
            <div className="grid grid-cols-2 gap-3">
                <Field label="Quantity"><Input type="number" step="0.01" min="0" name="quantity" required defaultValue={listing.quantity} /></Field>
                <Field label="Unit">
                    <NativeSelect name="unit" defaultValue={listing.unit ?? 'kg'}>
                        {units.map((u) => <option key={u}>{u}</option>)}
                    </NativeSelect>
                </Field>
            </div>
            <Field label="Price per unit (Rs.)"><Input type="number" step="0.01" min="0.01" name="price" required defaultValue={listing.price} /></Field>
            <Field label={listing.image_url ? 'Replace photo (JPG, PNG or WebP, up to 2 MB)' : 'Photo (JPG, PNG or WebP, up to 2 MB)'}>
                {listing.image_url && <img src={listing.image_url} alt="Current photo" className="mb-2 size-20 rounded-md object-cover" />}
                <Input type="file" name="image" accept="image/jpeg,image/png,image/webp" />
            </Field>
            <Field label="Harvest date"><Input type="date" name="harvest_date" defaultValue={listing.harvest_date ?? ''} /></Field>
            <Field label="Description"><Textarea name="description" rows="3" defaultValue={listing.description ?? ''} /></Field>
        </>
    );
}

function FarmerSelect() {
    const farmers = useFetch('/farmers');

    return (
        <Field label="Farmer">
            <NativeSelect name="farmer_id" required defaultValue="">
                <option value="" disabled>Choose a verified farmer</option>
                {farmers.data?.filter((f) => f.verified_at).map((f) => <option key={f.id} value={f.id}>{f.name} ({f.phone})</option>)}
            </NativeSelect>
        </Field>
    );
}
