// ======================================================
// CONFIGURACIÓN DE LA RUTA BASE DEL PROYECTO
// Detecta automáticamente la carpeta donde está instalado
// Barber Web. Así funcionan las rutas tanto en localhost
// como cuando el proyecto está dentro de una subcarpeta.
// ======================================================

(() => {
    const currentScript = document.currentScript;
    const scriptUrl = currentScript
        ? new URL(currentScript.src, document.baseURI)
        : new URL('assets/js/main.js', document.baseURI);

    const projectPath = scriptUrl.pathname.replace(/\/assets\/js\/main\.js$/, '');

    window.BARBER_BASE_URL = `${projectPath.replace(/\/$/, '')}/`;
})();


// ======================================================
// INICIO DEL DOCUMENTO
// Se ejecuta cuando el HTML termina de cargarse.
// ======================================================

document.addEventListener('DOMContentLoaded', () => {

    // Carga el encabezado y activa el enlace de la página actual.
    loadComponent(
        'header-container',
        `${window.BARBER_BASE_URL}components/header.html`,
        () => {
            setActiveNav();
            updateHeaderSession();
        }
    );

    // Carga el pie de página.
    loadComponent(
        'footer-container',
        `${window.BARBER_BASE_URL}components/footer.html`
    );

    // Actualiza el número de productos del carrito.
    updateCartCount();

});


// ======================================================
// NORMALIZAR RUTAS DE COMPONENTES
// Convierte las rutas que comienzan por "/" en rutas
// relativas a la carpeta real del proyecto.
// ======================================================

function normalizeComponentPaths(container) {

    container.querySelectorAll('[href], [src]').forEach(element => {

        ['href', 'src'].forEach(attribute => {

            const value = element.getAttribute(attribute);

            // No modifica enlaces externos ni rutas relativas.
            if (!value || !value.startsWith('/') || value.startsWith('//')) {
                return;
            }

            element.setAttribute(
                attribute,
                `${window.BARBER_BASE_URL}${value.replace(/^\/+/, '')}`
            );

        });

    });

}


// ======================================================
// CARGAR COMPONENTES HTML
// Inserta el encabezado o el pie de página en la página.
// ======================================================

async function loadComponent(id, url, callback) {

    // Busca el contenedor donde se insertará el componente.
    const target = document.getElementById(id);

    if (!target) return;

    try {

        // Solicita el archivo HTML.
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Error HTTP ${response.status}`);
        }

        // Crea una plantilla temporal para preparar el contenido.
        const template = document.createElement('template');
        template.innerHTML = await response.text();

        // Corrige las rutas absolutas del encabezado y del footer.
        normalizeComponentPaths(template.content);

        // Inserta el contenido preparado.
        target.replaceChildren(template.content);

        // Ejecuta una función adicional cuando se solicita.
        if (callback) callback();

    } catch (error) {

        console.error(`No se pudo cargar el componente ${url}:`, error);

    }

}


// ======================================================
// SINCRONIZAR EL MENÚ CON LA SESIÓN DEL CLIENTE
// Permite mostrar acceso a la cuenta o cerrar sesión.
// ======================================================

async function updateHeaderSession() {
    try {
        const response = await fetch(`${window.BARBER_BASE_URL}api/sesion.php`, { credentials: 'same-origin', cache: 'no-store' });
        const result = await response.json();
        const registerLink = document.querySelector('[data-auth-register]');
        const loginLink = document.querySelector('[data-auth-login]');
        if (result.exito && result.datos?.autenticado) {
            const user = result.datos.usuario;
            if (registerLink) {
                registerLink.textContent = 'Cerrar sesión';
                registerLink.href = '#cerrar-sesion';
                registerLink.addEventListener('click', async event => {
                    event.preventDefault();
                    try {
                        await fetch(`${window.BARBER_BASE_URL}api/logout.php`, { method: 'POST', credentials: 'same-origin' });
                    } finally {
                        window.location.href = `${window.BARBER_BASE_URL}index.html`;
                    }
                }, { once: true });
            }
            if (loginLink) {
                loginLink.href = `${window.BARBER_BASE_URL}views/cliente/detalleclientes.html`;
                loginLink.innerHTML = `<i class="bi bi-person-circle me-1"></i> ${String(user.nombre || 'Mi cuenta').replace(/[&<>"']/g, '')}`;
            }
        }
    } catch (error) {
        console.warn('No fue posible consultar la sesión del usuario:', error);
    }
}


// ======================================================
// ACTIVAR EL ENLACE DE NAVEGACIÓN
// Compara la ruta real del enlace con la página actual.
// ======================================================

function setActiveNav() {

    document.querySelectorAll('#mainNav .nav-link').forEach(link => {

        const linkUrl = new URL(link.href, window.location.href);

        if (linkUrl.pathname === window.location.pathname) {
            link.classList.add('active');
            link.setAttribute('aria-current', 'page');
        } else {
            link.classList.remove('active');
            link.removeAttribute('aria-current');
        }

    });

}


// ======================================================
// MOSTRAR MENSAJES AL USUARIO
// Crea una notificación temporal en pantalla.
// ======================================================

function showMessage(message) {

    let element = document.getElementById('app-toast');

    if (!element) {

        element = document.createElement('div');
        element.id = 'app-toast';
        element.className = 'alert alert-dark toast-message shadow';
        element.setAttribute('role', 'status');

        document.body.appendChild(element);

    }

    element.textContent = message;
    element.classList.remove('d-none');

    clearTimeout(window.barberToastTimer);

    window.barberToastTimer = setTimeout(() => {
        element.classList.add('d-none');
    }, 3200);

}


// ======================================================
// LEER EL CARRITO DE FORMA SEGURA
// Evita que datos dañados en localStorage interrumpan
// la carga de las páginas.
// ======================================================

function readBarberCart() {

    try {

        const cart = JSON.parse(
            localStorage.getItem('barberCart') || '[]'
        );

        return Array.isArray(cart) ? cart : [];

    } catch (error) {

        console.error('No se pudo leer el carrito:', error);
        return [];

    }

}


// ======================================================
// ACTUALIZAR CONTADOR DEL CARRITO
// Suma las cantidades y actualiza todos los contadores.
// ======================================================

function updateCartCount() {

    const count = readBarberCart().reduce((total, item) => {

        const quantity = Number(item.qty);

        return total + (
            Number.isFinite(quantity) && quantity > 0
                ? quantity
                : 0
        );

    }, 0);

    document.querySelectorAll('[data-cart-count]').forEach(element => {
        element.textContent = count;
    });

}
