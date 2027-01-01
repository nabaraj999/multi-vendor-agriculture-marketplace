import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFetch } from '../ui';
import { Pager } from '../shared';
import VacancyCard, { vacancyTypes } from './VacancyCard';

export default function Vacancies() {
    const [type, setType] = useState('');
    const [page, setPage] = useState(1);
    const vacancies = useFetch('/vacancies', { type: type || undefined, page });
    const list = vacancies.data?.data;

    return (
        <>
            <p className="breadcrumb wrap"><Link to="/">Home</Link><span>/</span>Vacancies</p>
            <div className="page max-w-3xl">
                <h1>Vacancies and opportunities</h1>
                <p>Jobs, training and notices in Godawari Municipality, posted by shops and the administrator.</p>
                <div className="chips" role="group" aria-label="Type">
                    {[['', 'All'], ...Object.entries(vacancyTypes)].map(([value, label]) => (
                        <button key={value} type="button" className={`tag-pill ${type === value ? 'on' : ''}`} aria-pressed={type === value} onClick={() => { setType(value); setPage(1); }}>{label}</button>
                    ))}
                </div>
                {vacancies.error && <p className="error" role="alert">{vacancies.error}</p>}
                {!list && !vacancies.error && <p role="status">Loading…</p>}
                {list?.length === 0 && <p className="empty">Nothing is open right now. Please check again later.</p>}
                {list?.map((v) => <VacancyCard key={v.id} v={v} />)}
                <Pager data={vacancies.data} onPage={setPage} />
            </div>
        </>
    );
}
