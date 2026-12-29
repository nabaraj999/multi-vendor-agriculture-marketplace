import { Link } from 'react-router-dom';
import { Sprout } from 'lucide-react';
import { Card } from '@/components/ui/card';

export default function AuthCard({ title, description, footer, children }) {
    return (
        <Card className="mx-auto max-w-md gap-4 px-5 py-6">
            <div className="text-center">
                <span className="mx-auto grid size-12 place-items-center rounded-md bg-marigold text-ink"><Sprout size={24} aria-hidden="true" /></span>
                <h1 className="mt-3 text-2xl font-bold">{title}</h1>
                <p className="text-sm text-muted">{description}</p>
            </div>
            {children}
            <p className="text-center text-sm text-muted">
                {footer.text} <Link to={footer.to} className="link">{footer.action}</Link>
            </p>
        </Card>
    );
}
