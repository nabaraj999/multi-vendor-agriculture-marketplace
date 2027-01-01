import { Link } from 'react-router-dom';

const answers = [
    ['Who sells here?', 'Vegetable shops in Godawari Municipality. The administrator checks each shop before it can sell.'],
    ['How do I pay?', 'In cash, when your order is delivered. Nothing is paid online.'],
    ['Where do you deliver?', 'Wards 1 to 14 of Godawari Municipality. The service is not available outside it yet.'],
    ['Can I order from two shops?', 'Yes. Each shop receives its own order and delivers separately, so you pay each one.'],
    ['Can I cancel?', 'Yes, from My account, until the shop accepts the order.'],
    ['How do I sell here?', 'Register your shop with its registration certificate, PAN and location. You can start after approval.'],
];

export default function HowItWorks() {
    return (
        <>
            <p className="breadcrumb wrap"><Link to="/">Home</Link><span>/</span>How it works</p>
            <div className="page max-w-3xl">
                <h1>How it works</h1>
                {answers.map(([question, answer]) => (
                    <section key={question} className="note-card mb-3">
                        <h3>{question}</h3>
                        <p>{answer}</p>
                    </section>
                ))}
                <p className="mt-6 flex flex-wrap gap-3">
                    <Link to="/shop" className="btn btn-solid">Browse produce</Link>
                    <Link to="/join" className="btn btn-outline">Register your shop</Link>
                </p>
            </div>
        </>
    );
}
