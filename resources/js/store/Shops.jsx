import { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { LocateFixed } from 'lucide-react';
import { useFetch } from '../ui';
import { useNearest } from './near';
import ShopCard from './ShopCard';

const LocationMap = lazy(() => import('../components/LocationMap'));

export default function Shops() {
    const shops = useFetch('/cooperatives');
    const { sorted, message, find } = useNearest(shops.data);
    const points = shops.data?.filter((s) => s.latitude !== null)
        .map((s) => ({ position: [s.latitude, s.longitude], label: s.name, href: `/shops/${s.id}` }));

    return (
        <>
            <p className="breadcrumb wrap"><Link to="/">Home</Link><span>/</span>Shops</p>
            <div className="page">
                <div className="page-head">
                    <div>
                        <h1>Shops in Godawari</h1>
                        <p>Every shop here has been checked by the administrator.</p>
                    </div>
                    <button type="button" className="btn btn-solid" onClick={find}><LocateFixed size={18} aria-hidden="true" /> Show nearest first</button>
                </div>
                <p role="status">{message}</p>
                {shops.error && <p className="error" role="alert">{shops.error}</p>}
                {!shops.data && !shops.error && <p role="status">Loading shops…</p>}
                {shops.data?.length === 0 && <p className="empty">No shop has joined yet.</p>}
                <div className="shop-grid">{sorted?.map((s) => <ShopCard key={s.id} shop={s} />)}</div>
                {points?.length > 0 && (
                    <>
                        <h2 className="mt-8">On the map</h2>
                        <Suspense fallback={<p role="status">Loading map…</p>}><LocationMap points={points} className="h-96" /></Suspense>
                    </>
                )}
            </div>
        </>
    );
}
