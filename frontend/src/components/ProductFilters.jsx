export default function ProductFilters({ values, onChange, onApply, onReset }) {
    const update = event => {
        onChange({ ...values, [event.target.name]: event.target.value });
    };

    return (
        <form className="filter-form" onSubmit={onApply}>
            <label className="filter-search">
                <span>Nombre</span>
                <input
                    name="name"
                    value={values.name}
                    onChange={update}
                    placeholder="Buscar productos"
                />
            </label>
            <label>
                <span>Precio mínimo</span>
                <input
                    name="minPrice"
                    type="number"
                    min="0"
                    step="0.01"
                    value={values.minPrice}
                    onChange={update}
                    placeholder="Desde"
                />
            </label>
            <label>
                <span>Precio máximo</span>
                <input
                    name="maxPrice"
                    type="number"
                    min="0"
                    step="0.01"
                    value={values.maxPrice}
                    onChange={update}
                    placeholder="Hasta"
                />
            </label>
            <label>
                <span>Stock mínimo</span>
                <input
                    name="minStock"
                    type="number"
                    min="0"
                    step="1"
                    value={values.minStock}
                    onChange={update}
                    placeholder="Desde"
                />
            </label>
            <label>
                <span>Stock máximo</span>
                <input
                    name="maxStock"
                    type="number"
                    min="0"
                    step="1"
                    value={values.maxStock}
                    onChange={update}
                    placeholder="Hasta"
                />
            </label>
            <div className="filter-actions">
                <button className="button button-primary" type="submit">Aplicar</button>
                <button className="button button-quiet" type="button" onClick={onReset}>
                    Limpiar
                </button>
            </div>
        </form>
    );
}
