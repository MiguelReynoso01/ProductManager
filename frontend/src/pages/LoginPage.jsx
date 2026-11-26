import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

export default function LoginPage() {
    const { token, login, register } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const [mode, setMode] = useState('login');
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [submitting, setSubmitting] = useState(false);

    if (token) {
        return <Navigate to="/products" replace />;
    }

    const isRegister = mode === 'register';

    const submit = async event => {
        event.preventDefault();
        setSubmitting(true);
        setError('');
        setNotice('');

        try {
            if (isRegister) {
                await register({ name, email, password });
                setMode('login');
                setPassword('');
                setNotice('Cuenta creada. Ya puedes iniciar sesión.');
            } else {
                await login({ email, password });
                const destination = location.state?.from?.pathname || '/products';
                navigate(destination, { replace: true });
            }
        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <main className="auth-page">
            <section className="auth-card">
                <Link className="brand auth-brand" to="/login" aria-label="ProductManager">
                    <span className="brand-mark">P</span>
                    <span>Product<span className="brand-light">Manager</span></span>
                </Link>
                <p className="eyebrow">GESTIÓN DE INVENTARIO</p>
                <h1>{isRegister ? 'Crea tu cuenta' : 'Bienvenido de nuevo'}</h1>
                <p className="auth-subtitle">
                    {isRegister
                        ? 'Regístrate para empezar a administrar tus productos.'
                        : 'Inicia sesión para continuar con tu inventario.'}
                </p>

                <form className="auth-form" onSubmit={submit}>
                    {isRegister && (
                        <label>
                            <span>Nombre</span>
                            <input
                                value={name}
                                onChange={event => setName(event.target.value)}
                                autoComplete="name"
                                required
                                minLength="2"
                                maxLength="80"
                                placeholder="Tu nombre"
                            />
                        </label>
                    )}
                    <label>
                        <span>Correo electrónico</span>
                        <input
                            type="email"
                            value={email}
                            onChange={event => setEmail(event.target.value)}
                            autoComplete="email"
                            required
                            placeholder="nombre@correo.com"
                        />
                    </label>
                    <label>
                        <span>Contraseña</span>
                        <input
                            type="password"
                            value={password}
                            onChange={event => setPassword(event.target.value)}
                            autoComplete={isRegister ? 'new-password' : 'current-password'}
                            minLength={isRegister ? 6 : undefined}
                            required
                            placeholder="Tu contraseña"
                        />
                    </label>
                    {error && <p className="message message-error" role="alert">{error}</p>}
                    {notice && <p className="message message-success" role="status">{notice}</p>}
                    <button className="button button-primary auth-submit" disabled={submitting}>
                        {submitting
                            ? 'Procesando…'
                            : isRegister
                                ? 'Crear cuenta'
                                : 'Iniciar sesión'}
                    </button>
                </form>

                <p className="auth-switch">
                    {isRegister ? '¿Ya tienes una cuenta?' : '¿Aún no tienes cuenta?'}
                    {' '}
                    <button
                        className="text-button"
                        onClick={() => {
                            setMode(isRegister ? 'login' : 'register');
                            setError('');
                            setNotice('');
                        }}
                    >
                        {isRegister ? 'Inicia sesión' : 'Regístrate'}
                    </button>
                </p>
            </section>
            <p className="auth-footer">ProductManager · Control claro de tu inventario</p>
        </main>
    );
}
