import { useCallback, useEffect, useState } from 'react';
import AppLayout from '../components/AppLayout.jsx';
import Pagination from '../components/Pagination.jsx';
import ProductFilters from '../components/ProductFilters.jsx';
import ProductForm from '../components/ProductForm.jsx';
import ProductList from '../components/ProductList.jsx';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../auth/AuthContext.jsx';

const initialFilters = {
    name: '',
    minPrice: '',
    maxPrice: '',
    minStock: '',
    maxStock: ''
};

export default function ProductsPage() {
    const { token, user, logout } = useAuth();
    const [products, setProducts] = useState([]);
    const [filters, setFilters] = useState(initialFilters);
    const [draftFilters, setDraftFilters] = useState(initialFilters);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);
    const [totalRecords, setTotalRecords] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [editingProduct, setEditingProduct] = useState(null);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        const params = new URLSearchParams({ page: String(page), limit: '10' });
        Object.entries(filters).forEach(([key, value]) => {
            if (value.trim()) {
                params.set(key, value.trim());
            }
        });

        const load = async () => {
            setLoading(true);
            setError('');
            try {
                const data = await apiRequest(`/products?${params.toString()}`, {
                    token,
                    signal: controller.signal
                });
                if (
                    data.results.length === 0 &&
                    data.totalRecords > 0 &&
                    page > data.totalPages
                ) {
                    setPage(data.totalPages);
                    return;
                }

                setProducts(data.results);
                setTotalPages(data.totalPages);
                setTotalRecords(data.totalRecords);
            } catch (requestError) {
                if (requestError.name === 'AbortError') {
                    return;
                }
                if (requestError.status === 401) {
                    logout();
                    return;
                }
                setError(requestError.message);
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        load();
        return () => controller.abort();
    }, [filters, logout, page, reloadKey, token]);

    const handleUnauthorized = useCallback(() => logout(), [logout]);

    const applyFilters = event => {
        event.preventDefault();
        setPage(1);
        setFilters({ ...draftFilters });
    };

    const resetFilters = () => {
        setDraftFilters(initialFilters);
        setFilters(initialFilters);
        setPage(1);
    };

    const savedProduct = message => {
        setEditingProduct(null);
        setPage(1);
        setNotice(message);
        setReloadKey(current => current + 1);
    };

    const deleteProduct = async product => {
        if (!window.confirm(`¿Eliminar "${product.name}"? Esta acción no se puede deshacer.`)) {
            return;
        }

        setNotice('');
        try {
            await apiRequest(`/products/${product._id}`, {
                method: 'DELETE',
                token
            });
            setNotice('Producto eliminado.');
            setReloadKey(current => current + 1);
        } catch (requestError) {
            if (requestError.status === 401) {
                logout();
            } else {
                setError(requestError.message);
            }
        }
    };

    return (
        <AppLayout>
            <section className="page-heading">
                <div>
                    <p className="eyebrow">PANEL DE CONTROL</p>
                    <h1>Inventario de productos</h1>
                    <p>
                        {user?.role === 'admin'
                            ? 'Vista de administrador: puedes gestionar productos de todas las cuentas.'
                            : 'Administra y encuentra rápidamente tus productos.'}
                    </p>
                </div>
                <div className="summary-card">
                    <span>Productos encontrados</span>
                    <strong>{totalRecords}</strong>
                </div>
            </section>

            {notice && <p className="message message-success page-message" role="status">{notice}</p>}

            <div className="workspace-grid">
                <div className="workspace-main">
                    <section className="panel">
                        <div className="panel-heading">
                            <div>
                                <p className="eyebrow">CATÁLOGO</p>
                                <h2>Productos</h2>
                            </div>
                        </div>
                        <ProductFilters
                            values={draftFilters}
                            onChange={setDraftFilters}
                            onApply={applyFilters}
                            onReset={resetFilters}
                        />
                        {error && <p className="message message-error" role="alert">{error}</p>}
                        {loading ? (
                            <div className="loading-state" role="status">
                                <span className="spinner" />
                                <span>Cargando productos…</span>
                            </div>
                        ) : (
                            <>
                                <ProductList
                                    products={products}
                                    onEdit={setEditingProduct}
                                    onDelete={deleteProduct}
                                />
                                <Pagination
                                    page={page}
                                    totalPages={totalPages}
                                    totalRecords={totalRecords}
                                    onChange={setPage}
                                />
                            </>
                        )}
                    </section>
                </div>
                <aside>
                    <ProductForm
                        token={token}
                        editingProduct={editingProduct}
                        onCancel={() => setEditingProduct(null)}
                        onSaved={savedProduct}
                        onUnauthorized={handleUnauthorized}
                    />
                </aside>
            </div>
        </AppLayout>
    );
}
