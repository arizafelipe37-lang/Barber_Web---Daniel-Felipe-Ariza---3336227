// Catálogo de productos y carrito conectado con MariaDB.
function readProductCart() {
    try {
        const cart = JSON.parse(localStorage.getItem('barberCart') || '[]');
        return Array.isArray(cart) ? cart.map(item => ({ id_producto: Number(item.id_producto ?? item.id), cantidad: Number(item.cantidad ?? item.qty ?? 0) })).filter(item => item.id_producto > 0 && item.cantidad > 0) : [];
    } catch (error) {
        console.error('No se pudo leer el carrito:', error);
        return [];
    }
}
function escapeProductHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
}
document.addEventListener('DOMContentLoaded', async () => {
    const grid = document.getElementById('products-grid');
    if (!grid) return;
    const base = window.BARBER_BASE_URL || '/Barber_Web/';
    const search = document.getElementById('product-search');
    const filters = document.getElementById('product-filters');
    const cartContent = document.getElementById('cart-content');
    const checkoutButton = document.getElementById('checkout-button');
    let products = [];
    let category = 'Todos';
    const money = n => Number(n).toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
    const imageFor = id => `${base}assets/images/${({1:'herramientas.jpg',2:'herramientas.jpg',3:'herramientas.jpg',4:'arreglo-barba.jpg'})[id] || 'herramientas.jpg'}`;
    const showCart = () => {
        const cart = readProductCart();
        const total = cart.reduce((sum, item) => {
            const product = products.find(p => p.id_producto === Number(item.id_producto));
            return sum + (product ? Number(product.precio) * Number(item.cantidad) : 0);
        }, 0);
        cartContent.innerHTML = cart.length ? cart.map(item => {
            const product = products.find(p => p.id_producto === Number(item.id_producto));
            if (!product) return '';
            return `<div class="d-flex justify-content-between align-items-center border-bottom py-2"><span>${escapeProductHTML(product.nombre)} × ${Number(item.cantidad)}<small class="d-block text-secondary">${money(Number(product.precio) * Number(item.cantidad))}</small></span><button type="button" class="btn btn-sm btn-link text-danger" data-remove="${product.id_producto}">Quitar</button></div>`;
        }).join('') + `<div class="d-flex justify-content-between fw-bold pt-3"><span>Total</span><span>${money(total)}</span></div>` : 'Tu carrito está vacío.';
        checkoutButton.disabled = !cart.length;
        document.querySelectorAll('[data-cart-count]').forEach(node => node.textContent = cart.reduce((sum, item) => sum + Number(item.cantidad || 0), 0));
    };
    function render() {
        const q = (search?.value || '').toLowerCase().trim();
        const items = products.filter(p => (category === 'Todos' || p.categoria === category) && `${p.nombre} ${p.descripcion || ''}`.toLowerCase().includes(q));
        grid.innerHTML = items.length ? items.map(p => `
            <div class="col"><article class="product-card h-100">
                <img class="product-img" src="${imageFor(Number(p.id_producto))}" alt="${escapeProductHTML(p.nombre)}" loading="lazy">
                <div class="card-body">
                    <span class="badge badge-soft mb-2">${escapeProductHTML(p.categoria || 'Productos')}</span>
                    <h3 class="h6 fw-bold">${escapeProductHTML(p.nombre)}</h3>
                    ${p.descripcion ? `<p class="small text-secondary">${escapeProductHTML(p.descripcion)}</p>` : ''}
                    <p class="service-price mb-2">${money(p.precio)}</p>
                    <p class="small text-secondary">Disponibles: ${Number(p.cantidad)}</p>
                    <button class="btn btn-gold w-100" type="button" data-add="${Number(p.id_producto)}" ${Number(p.cantidad) < 1 ? 'disabled' : ''}><i class="bi bi-cart-plus me-2"></i>Agregar al carrito</button>
                </div></article></div>`).join('') : '<div class="col-12 empty-state">No encontramos productos disponibles.</div>';
    }
    try {
        const response = await fetch(`${base}api/productos.php`, { credentials: 'same-origin', cache: 'no-store' });
        const result = await response.json();
        if (!response.ok || !result.exito) throw new Error(result.mensaje || 'No fue posible cargar los productos.');
        products = (result.datos.productos || []).map(p => ({ ...p, id_producto: Number(p.id_producto), cantidad: Number(p.cantidad), precio: Number(p.precio) }));
        render();
        showCart();
    } catch (error) {
        grid.innerHTML = `<div class="col-12 alert alert-danger">${escapeProductHTML(error.message)}</div>`;
        return;
    }
    search?.addEventListener('input', render);
    filters?.addEventListener('click', event => {
        const button = event.target.closest('[data-category]');
        if (!button) return;
        filters.querySelectorAll('button').forEach(item => item.classList.remove('active'));
        button.classList.add('active');
        category = button.dataset.category;
        render();
    });
    grid.addEventListener('click', event => {
        const button = event.target.closest('[data-add]');
        if (!button) return;
        const product = products.find(p => p.id_producto === Number(button.dataset.add));
        if (!product) return;
        const cart = readProductCart();
        const item = cart.find(x => Number(x.id_producto) === product.id_producto);
        const nextQty = (item ? Number(item.cantidad) : 0) + 1;
        if (nextQty > product.cantidad) { showMessage('No hay existencias suficientes de este producto.'); return; }
        if (item) item.cantidad = nextQty;
        else cart.push({ id_producto: product.id_producto, cantidad: 1 });
        localStorage.setItem('barberCart', JSON.stringify(cart));
        showCart();
        showMessage('Producto agregado al carrito.');
    });
    cartContent.addEventListener('click', event => {
        const button = event.target.closest('[data-remove]');
        if (!button) return;
        const cart = readProductCart().filter(item => Number(item.id_producto) !== Number(button.dataset.remove));
        localStorage.setItem('barberCart', JSON.stringify(cart));
        showCart();
    });
    checkoutButton.addEventListener('click', async () => {
        const cart = readProductCart();
        if (!cart.length) return;
        checkoutButton.disabled = true;
        const original = checkoutButton.textContent;
        checkoutButton.textContent = 'Registrando pedido...';
        try {
            const response = await fetch(`${base}api/productos.php`, {
                method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify({ carrito: cart.map(item => ({ id_producto: Number(item.id_producto), cantidad: Number(item.cantidad) })) })
            });
            const result = await response.json();
            if (response.status === 401) {
                const redirect = 'views/cliente/productos.html';
                window.location.href = `${base}views/seguridad/login.html?redirect=${encodeURIComponent(redirect)}`;
                return;
            }
            if (!response.ok || !result.exito) throw new Error(result.mensaje || 'No fue posible registrar el pedido.');
            localStorage.removeItem('barberCart');
            showCart();
            bootstrap.Modal.getOrCreateInstance(document.getElementById('cartModal')).hide();
            showMessage(`${result.mensaje} Número de pedido: ${result.datos.id_venta}. Total: ${money(result.datos.total)}.`);
            const refreshed = await fetch(`${base}api/productos.php`, { credentials: 'same-origin', cache: 'no-store' });
            const refreshedData = await refreshed.json();
            if (refreshedData.exito) { products = refreshedData.datos.productos || []; render(); }
        } catch (error) {
            showMessage(error.message || 'Error al confirmar el pedido.');
        } finally {
            checkoutButton.disabled = false;
            checkoutButton.textContent = original;
        }
    });
});
