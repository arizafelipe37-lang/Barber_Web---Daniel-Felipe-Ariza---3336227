// Catálogo de estilos y servicios consultado desde MariaDB.
const IMAGE_BASE = '../../assets/images/';
const FALLBACK_IMAGE = `${IMAGE_BASE}logo.svg`;
const escapeCatalogHTML = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
function handleImageError(img) {
    if (img.dataset.fallbackApplied === 'true') { img.style.display = 'none'; return; }
    img.dataset.fallbackApplied = 'true';
    img.src = FALLBACK_IMAGE;
}
document.addEventListener('DOMContentLoaded', async () => {
    const base = window.BARBER_BASE_URL || '/Barber_Web/';
    const grid = document.getElementById('styles-grid');
    const search = document.getElementById('style-search');
    const chips = document.getElementById('style-filters');
    const count = document.getElementById('styles-count');
    if (!grid) return;
    let styles = [];
    let selectedCategory = 'Todos';
    let selectedDetailStyle = null;
    const categoryFor = name => /fade|degradado/i.test(name) ? 'Degradados' : (/crew|buzz|corto/i.test(name) ? 'Cortes cortos' : 'Clásicos');
    const imageFor = style => {
        const name = String(style.nombre || '').toLowerCase();
        if (name.includes('fade')) return `${IMAGE_BASE}fade-bajo.jpg`;
        if (name.includes('crew') || name.includes('buzz')) return `${IMAGE_BASE}crew-cut.jpg`;
        if (name.includes('pompadour')) return `${IMAGE_BASE}corte-moderno.jpg`;
        if (name.includes('clásico') || name.includes('clasico')) return `${IMAGE_BASE}corte-clasico.jpg`;
        const file = String(style.imagen || '').split('/').pop();
        return file && !file.includes('..') ? `${IMAGE_BASE}${encodeURIComponent(file)}` : FALLBACK_IMAGE;
    };
    const money = value => Number(value).toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });

    function renderStyles() {
        const query = (search?.value || '').trim().toLowerCase();
        const filtered = styles.filter(style => {
            const category = categoryFor(style.nombre);
            return (selectedCategory === 'Todos' || category === selectedCategory) && `${style.nombre} ${style.descripcion || ''} ${category}`.toLowerCase().includes(query);
        });
        if (count) count.textContent = `${filtered.length} ${filtered.length === 1 ? 'estilo disponible' : 'estilos disponibles'}`;
        grid.innerHTML = filtered.length ? filtered.map(style => `
            <div class="col"><article class="style-card h-100">
                <img class="style-img" src="${imageFor(style)}" alt="Referencia visual: ${escapeCatalogHTML(style.nombre)}" loading="lazy" onerror="handleImageError(this)">
                <div class="card-body d-flex flex-column">
                    <span class="badge badge-soft mb-2 align-self-start">${categoryFor(style.nombre)}</span>
                    <h3 class="h5 fw-bold">${escapeCatalogHTML(style.nombre)}</h3>
                    <p class="text-secondary small flex-grow-1">${escapeCatalogHTML(style.descripcion || 'Consulta este estilo con nuestros barberos.')}</p>
                    <div class="d-grid gap-2">
                        <button type="button" class="btn btn-outline-dark" data-detail-style="${Number(style.id_estilo)}"><i class="bi bi-eye me-2"></i>Ver detalle</button>
                        <button type="button" class="btn btn-gold" data-book-style="${Number(style.id_estilo)}"><i class="bi bi-calendar-check me-2"></i>Solicitar este estilo</button>
                    </div>
                </div>
            </article></div>`).join('') : '<div class="col-12 empty-state"><i class="bi bi-search display-6 d-block mb-3"></i>No encontramos estilos con esa búsqueda. Prueba con otra palabra.</div>';
    }

    function renderServices(services) {
        const container = document.querySelector('section.mt-5 .row.g-3');
        if (!container) return;
        container.innerHTML = services.length ? services.map(service => `
            <div class="col-md-6 col-lg-3"><article class="service-card">
                <h3 class="h6 fw-bold">${escapeCatalogHTML(service.nombre)}</h3>
                <p class="small text-secondary">${escapeCatalogHTML(service.descripcion || 'Servicio profesional de barbería.')}</p>
                <div class="service-price">${money(service.precio)}</div>
                <small class="text-secondary">${Number(service.duracion_minutos)} minutos aprox.</small>
            </article></div>`).join('') : '<div class="col-12">No hay servicios disponibles en este momento.</div>';
    }

    function showDetail(id) {
        const style = styles.find(item => Number(item.id_estilo) === Number(id));
        if (!style) return;
        const modalElement = document.getElementById('styleDetailModal');
        const title = document.getElementById('styleDetailTitle');
        const content = document.getElementById('style-detail-content');
        if (!modalElement || !title || !content) return;
        title.textContent = style.nombre;
        content.innerHTML = `<img src="${imageFor(style)}" alt="Referencia visual: ${escapeCatalogHTML(style.nombre)}" class="w-100 rounded-3 mb-3" style="max-height:280px; object-fit:cover;" onerror="handleImageError(this)"><span class="badge badge-soft mb-2">${categoryFor(style.nombre)}</span><p>${escapeCatalogHTML(style.descripcion || 'Consulta este estilo con nuestros barberos.')}</p><div class="info-strip"><i class="bi bi-lightbulb me-2"></i>El barbero puede orientarte según tu tipo de cabello y el resultado que deseas.</div>`;
        selectedDetailStyle = style.nombre;
        bootstrap.Modal.getOrCreateInstance(modalElement).show();
    }

    function bookStyle(id) {
        const style = styles.find(item => Number(item.id_estilo) === Number(id));
        if (!style) return;
        localStorage.setItem('barberPreferredStyle', style.nombre);
        window.location.href = `${base}views/cliente/detalleclientes.html?reservar=1`;
    }

    try {
        const response = await fetch(`${base}api/catalogo.php?tipo=todo`, { cache: 'no-store' });
        const result = await response.json();
        if (!response.ok || !result.exito) throw new Error(result.mensaje || 'No fue posible cargar el catálogo.');
        styles = result.datos.estilos || [];
        renderStyles();
        renderServices(result.datos.servicios || []);
    } catch (error) {
        grid.innerHTML = `<div class="col-12 alert alert-danger">${escapeCatalogHTML(error.message)}</div>`;
    }

    search?.addEventListener('input', renderStyles);
    chips?.addEventListener('click', event => {
        const button = event.target.closest('[data-category]');
        if (!button) return;
        chips.querySelectorAll('button').forEach(item => item.classList.remove('active'));
        button.classList.add('active');
        selectedCategory = button.dataset.category;
        renderStyles();
    });
    grid.addEventListener('click', event => {
        const book = event.target.closest('[data-book-style]');
        if (book) { bookStyle(book.dataset.bookStyle); return; }
        const detail = event.target.closest('[data-detail-style]');
        if (detail) showDetail(detail.dataset.detailStyle);
    });
    document.getElementById('style-detail-book')?.addEventListener('click', () => {
        if (selectedDetailStyle) localStorage.setItem('barberPreferredStyle', selectedDetailStyle);
    });
});
