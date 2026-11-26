import { Link } from 'react-router-dom';

export default function NotFoundPage() {
    return (
        <main className="not-found">
            <p className="eyebrow">ERROR 404</p>
            <h1>Esta página no existe</h1>
            <p>La dirección solicitada no está disponible.</p>
            <Link className="button button-primary" to="/products">Ir al inventario</Link>
        </main>
    );
}
