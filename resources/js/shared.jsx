import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AvatarFallback, Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { errorMessage } from './api';
import { ErrorText } from './ui';

export const number = new Intl.NumberFormat('en-IN');
export const count = (n, one, many = `${one}s`) => `${number.format(n)} ${n === 1 ? one : many}`;

export function PageHeader({ title, description, children }) {
    return (
        <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
                <h1 className="text-2xl font-bold">{title}</h1>
                {description && <p className="text-sm text-muted">{description}</p>}
            </div>
            {children}
        </div>
    );
}

/** Loading, error (with retry) and loaded states for one useFetch result. */
export function State({ request, label, children }) {
    if (request.error) {
        return (
            <div role="alert" className="flex flex-wrap items-center gap-3 p-4 text-sm text-danger">
                <p>Could not load {label}. {request.error}</p>
                <Button variant="outline" onClick={request.reload}>Try again</Button>
            </div>
        );
    }
    if (!request.data) {
        return (
            <div role="status" className="space-y-3 p-4">
                <span className="sr-only">Loading {label}…</span>
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-2/3" />
            </div>
        );
    }
    return children(request.data);
}

export function Empty({ icon: Icon, title, children }) {
    return (
        <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
            {Icon && <span className="grid size-12 place-items-center rounded-full bg-leaf/10 text-leaf"><Icon size={24} aria-hidden="true" /></span>}
            <p className="font-bold">{title}</p>
            {children && <p className="max-w-sm text-sm text-muted">{children}</p>}
        </div>
    );
}

export function Panel({ className = '', children }) {
    return <Card className={`min-w-0 gap-0 overflow-hidden py-0 ${className}`}>{children}</Card>;
}

/** A table that scrolls sideways on phones. head is a list of [label, className]. */
export function DataTable({ head, children }) {
    return (
        <Table>
            <TableHeader className="bg-paper">
                <TableRow>
                    {head.map(([label, className]) => <TableHead key={label} className={`px-3 sm:px-4 ${className ?? ''}`}>{label}</TableHead>)}
                </TableRow>
            </TableHeader>
            <TableBody className="[&_td]:px-3 [&_td]:py-3 sm:[&_td]:px-4">{children}</TableBody>
        </Table>
    );
}

export function Initials({ name }) {
    const letters = name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
    return (
        <Avatar aria-hidden="true" className="size-10">
            <AvatarFallback className="bg-leaf/10 font-bold text-leaf">{letters}</AvatarFallback>
        </Avatar>
    );
}

const tones = { good: 'bg-leaf/10 text-leaf-dark', warn: 'bg-warning-bg text-warning', bad: 'bg-danger/10 text-danger', plain: 'bg-paper text-muted' };

/** Status is always written out, never colour alone. */
export function Status({ tone = 'plain', children }) {
    return <Badge className={`text-sm ${tones[tone]}`}>{children}</Badge>;
}

export function Pager({ data, onPage }) {
    if (!data || data.last_page < 2) return null;
    return (
        <nav aria-label="Pages" className="flex items-center justify-between gap-3 border-t p-3 text-sm">
            <Button variant="outline" disabled={data.current_page === 1} onClick={() => onPage(data.current_page - 1)}>
                <ChevronLeft aria-hidden="true" /> Previous
            </Button>
            <span>Page {data.current_page} of {data.last_page}</span>
            <Button variant="outline" disabled={data.current_page === data.last_page} onClick={() => onPage(data.current_page + 1)}>
                Next <ChevronRight aria-hidden="true" />
            </Button>
        </nav>
    );
}

/** Runs a change, reloads the list and keeps any error message. */
export function useAction(reload) {
    const [error, setError] = useState('');

    async function run(action) {
        try {
            await action();
            setError('');
            reload();
            return true;
        } catch (err) {
            setError(errorMessage(err));
            return false;
        }
    }

    return [error, run];
}

/** In-page confirmation before delete or suspend. request is null or { title, text, label, run }. */
export function ConfirmDialog({ request, onClose }) {
    return (
        <Dialog open={request !== null} onOpenChange={(open) => !open && onClose()}>
            <DialogContent role="alertdialog" showCloseButton={false}>
                <DialogHeader>
                    <DialogTitle>{request?.title}</DialogTitle>
                    <DialogDescription>{request?.text}</DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>Cancel</Button>
                    <Button variant="destructive" onClick={() => { request.run(); onClose(); }}>{request?.label}</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

/** A form in a dialog. onSubmit receives the field values; the dialog closes when it succeeds. */
export function FormDialog({ open, onClose, title, description, submitLabel, onSubmit, children }) {
    return (
        <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
            <DialogContent {...(description ? {} : { 'aria-describedby': undefined })}>
                <DialogHeader>
                    <DialogTitle className="pr-10">{title}</DialogTitle>
                    {description && <DialogDescription>{description}</DialogDescription>}
                </DialogHeader>
                <DialogForm onClose={onClose} onSubmit={onSubmit} submitLabel={submitLabel}>{children}</DialogForm>
            </DialogContent>
        </Dialog>
    );
}

/** Mounted with the dialog, so an old error never shows the next time it opens. */
function DialogForm({ onClose, onSubmit, submitLabel, children }) {
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    async function submit(e) {
        e.preventDefault();
        setBusy(true);
        try {
            await onSubmit(Object.fromEntries(new FormData(e.target)));
            onClose();
        } catch (err) {
            setError(errorMessage(err));
            setBusy(false);
        }
    }

    return (
        <form onSubmit={submit} className="space-y-3">
            {children}
            <ErrorText>{error}</ErrorText>
            <DialogFooter>
                <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
                <Button disabled={busy}>{submitLabel}</Button>
            </DialogFooter>
        </form>
    );
}
