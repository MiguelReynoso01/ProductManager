import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';

const emptyProduct = {
    name: '',
    description: '',
    price: '',
    stock: ''
};

export default function ProductForm({
    token,
    editingProduct,
    onCancel,
    onSaved,
    onUnauthorized
}) {
    const [product, setProduct] = useState(emptyProduct);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        setProduct(editingProduct ? {
            name: editingProduct.name,
            description: editingProduct.description || '',
            price: String(editingProduct.price),
            stock: String(editingProduct.stock ?? 0)
        } : emptyProduct);
        setError('');
    }, [editingProduct]);

    const update = event => {
        setProduct(current => ({ ...current, [event.target.name]: event.target.value }));
    };

    const submit = async event => {
        event.preventDefault();
        setSaving(true);
        setError('');

        const body = {
            name: product.name,
            description: product.description,
            price: Number(product.price),
            stock: product.stock === '' ? 0 : Number(product.stock)
        };
        const isEditing = Boolean(editingProduct);

        try {
            await apiRequest(
                isEditing ? `/products/${editingProduct._id}` : '/products',
                {
                    method: isEditing ? 'PUT' : 'POST',
                    token,
                    body: JSON.stringify(body)
                }
            );
            setProduct(emptyProduct);
            onSaved(isEditing ? 'Producto actualizado.' : 'Producto creado.');
        } catch (requestError) {
            if (requestError.status === 401) {
                onUnauthorized();
            } else {
                setError(requestError.message);
            }
        } finally {
            setSaving(false);
        }
    };

    return (
        <section className="panel product-form-panel">
            <div className="panel-heading">
                <div>
                    <p className="eyebrow">{editingProduct ? 'EDICIÓN' : 'INVENTARIO'}</p>
                    <h2>{editingProduct ? 'Editar producto' : 'Agregar producto'}</h2>
                </div>
            </div>
            <form className="product-form" onSubmit={submit}>
                <label>
                    <span>Nombre del producto</span>
                    <input
                        name="name"
                        value={product.name}
                        onChange={update}
                        maxLength="120"
                        required
                        placeholder="Ej. Audífonos inalámbricos"
                    />
                </label>
                <label>
                    <span>Descripción <small>Opcional</small></span>
                    <textarea
                        name="description"
                        value={product.description}
                        onChange={update}
                        maxLength="1000"
                        rows="3"
                        placeholder="Detalles del producto"
                    />
                </label>
                <div className="form-row">
                    <label>
                        <span>Precio</span>
                        <input
                            name="price"
                            type="number"
                            value={product.price}
                            onChange={update}
                            min="0"
                            step="0.01"
                            required
                            placeholder="0.00"
                        />
                    </label>
                    <label>
                        <span>Existencias</span>
                        <input
                            name="stock"
                            type="number"
                            value={product.stock}
                            onChange={update}
                            min="0"
                            step="1"
                            placeholder="0"
                        />
                    </label>
                </div>
                {error && <p className="message message-error" role="alert">{error}</p>}
                <div className="form-actions">
                    {editingProduct && (
                        <button className="button button-quiet" type="button" onClick={onCancel}>
                            Cancelar
                        </button>
                    )}
                    <button className="button button-primary" type="submit" disabled={saving}>
                        {saving ? 'Guardando…' : editingProduct ? 'Guardar cambios' : 'Crear producto'}
                    </button>
                </div>
            </form>
        </section>
    );
}
