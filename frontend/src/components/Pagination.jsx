export default function Pagination({ page, totalPages, totalRecords, onChange }) {
    if (totalPages <= 1) {
        return null;
    }

    return (
        <nav className="pagination" aria-label="Paginación de productos">
            <span className="pagination-total">{totalRecords} productos</span>
            <div className="pagination-controls">
                <button
                    className="button button-quiet"
                    onClick={() => onChange(page - 1)}
                    disabled={page <= 1}
                >
                    Anterior
                </button>
                <span className="pagination-page">Página {page} de {totalPages}</span>
                <button
                    className="button button-quiet"
                    onClick={() => onChange(page + 1)}
                    disabled={page >= totalPages}
                >
                    Siguiente
                </button>
            </div>
        </nav>
    );
}
