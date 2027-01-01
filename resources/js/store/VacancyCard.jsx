import { Link } from 'react-router-dom';
import { CalendarClock, MapPin, Phone } from 'lucide-react';

export const vacancyTypes = { job: 'Job', training: 'Training', notice: 'Notice' };
export const day = (date) => new Date(date).toLocaleDateString('en-GB', { dateStyle: 'medium' });

export default function VacancyCard({ v }) {
    return (
        <article className="note-card mb-3">
            <p className="vacancy-meta">
                <span className="status-chip">{vacancyTypes[v.type]}</span>
                {v.cooperative ? <Link to={`/shops/${v.cooperative.id}`}>{v.cooperative.name}</Link> : <span>Krishi Bazaar</span>}
            </p>
            <h3>{v.title}</h3>
            <p className="whitespace-pre-line">{v.description}</p>
            <p className="vacancy-meta">
                {v.openings && <span>Positions: {v.openings}</span>}
                {v.location && <span><MapPin size={16} aria-hidden="true" className="inline" /> {v.location}</span>}
                <span><CalendarClock size={16} aria-hidden="true" className="inline" /> Last date: {day(v.deadline)}</span>
            </p>
            <a href={`tel:${v.contact_phone}`} className="btn btn-outline btn-small"><Phone size={16} aria-hidden="true" /> Call {v.contact_phone}</a>
        </article>
    );
}
