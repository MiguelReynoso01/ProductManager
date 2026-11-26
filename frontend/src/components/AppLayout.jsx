import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

export default function AppLayout({ children }) {
    const { user, logout } = useAuth();

    return (
        <div className="app-shell">
            <header className="topbar">
                <Link className="brand" to="/products" aria-label="ProductManager, inicio">
                    <span className="brand-mark">P</span>
                    <span>Product<span className="brand-light">Manager</span></span>
                </Link>
                <div className="account">
                    <div className="account-copy">
                        <span className="account-name">{user?.name || 'Usuario'}</span>
                        <span className="account-role">
                            {user?.role === 'admin' ? 'Administrador' : 'Usuario'}
                        </span>
                    </div>
                    <button className="button button-quiet" onClick={logout}>
                        Cerrar sesión
                    </button>
                </div>
            </header>
            <main className="page-content">{children}</main>
        </div>
    );
}
