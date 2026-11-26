export default function ProductList({ products, onEdit, onDelete }) {
    if (products.length === 0) {
        return (
            <div className="empty-state">
                <span className="empty-icon" aria-hidden="true">▤</span>
                <h3>No hay productos en esta página</h3>
                <p>Prueba otros filtros o agrega un producto al inventario.</p>
            </div>
        );
    }

    return (
        <div className="product-list">
            {products.map(product => (
                <article className="product-row" key={product._id}>
                    <div className="product-avatar" aria-hidden="true">
                        {product.name.trim().charAt(0).toUpperCase()}
                    </div>
                    <div className="product-copy">
                        <h3>{product.name}</h3>
                        <p>{product.description || 'Sin descripción'}</p>
                    </div>
                    <div className="product-metric">
                        <span>Precio</span>
                        <strong>{new Intl.NumberFormat('es-MX', {
                            style: 'currency',
                            currency: 'MXN'
                        }).format(product.price)}</strong>
                    </div>
                    <div className="product-metric stock-metric">
                        <span>Existencias</span>
                        <strong className={product.stock === 0 ? 'stock-empty' : ''}>
                            {product.stock}
                        </strong>
                    </div>
                    <div className="product-actions">
                        <button
                            className="button button-quiet button-small"
                            onClick={() => onEdit(product)}
                            aria-label={`Editar ${product.name}`}
                        >
                            Editar
                        </button>
                        <button
                            className="button button-danger button-small"
                            onClick={() => onDelete(product)}
                            aria-label={`Eliminar ${product.name}`}
                        >
                            Eliminar
                        </button>
                    </div>
                </article>
            ))}
        </div>
    );
}
