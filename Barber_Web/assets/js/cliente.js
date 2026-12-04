// Gestión de citas del cliente. La identidad y el id_cliente se obtienen de la sesión PHP.
document.addEventListener('DOMContentLoaded', async () => {
    const form = document.getElementById('appointment-form');
    const list = document.getElementById('appointments-list');
    if (!form || !list) return;

    const base = window.BARBER_BASE_URL || '/Barber_Web/';
    const feedback = document.getElementById('appointment-feedback');
    const serviceSelect = document.getElementById('appointment-service');
    const nameInput = document.getElementById('client-name');
    const emailInput = document.getElementById('client-email');
    const dateInput = document.getElementById('appointment-date');
    const notesInput = document.getElementById('appointment-notes');

    const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
    const money = value => Number(value).toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
    const showFeedback = (message, ok = false) => {
        if (feedback) {
            feedback.textContent = message;
            feedback.className = `alert ${ok ? 'alert-success' : 'alert-danger'}`;
        } else if (window.showMessage) showMessage(message);
    };

    try {
        const sessionResponse = await fetch(`${base}api/sesion.php`, { credentials: 'same-origin', cache: 'no-store' });
        const sessionResult = await sessionResponse.json();
        if (!sessionResult.datos?.autenticado || sessionResult.datos.usuario?.rol !== 'cliente') {
            const redirect = `views/cliente/detalleclientes.html${window.location.search || ''}`;
            window.location.href = `${base}views/seguridad/login.html?redirect=${encodeURIComponent(redirect)}`;
            return;
        }
        const user = sessionResult.datos.usuario;
        nameInput.value = `${user.nombre} ${user.apellido}`;
        emailInput.value = user.correo;

        const preferredStyle = localStorage.getItem('barberPreferredStyle');
        if (preferredStyle && notesInput) {
            notesInput.value = `Estilo de referencia seleccionado: ${preferredStyle}`;
            localStorage.removeItem('barberPreferredStyle');
        }

        const catalogResponse = await fetch(`${base}api/catalogo.php?tipo=servicios`, { credentials: 'same-origin' });
        const catalogResult = await catalogResponse.json();
        if (!catalogResponse.ok || !catalogResult.exito) throw new Error(catalogResult.mensaje || 'No se pudieron cargar los servicios.');
        const services = catalogResult.datos.servicios || [];
        serviceSelect.innerHTML = '<option value="">Selecciona un servicio</option>' + services.map(service => `<option value="${Number(service.id_servicio)}">${escapeHTML(service.nombre)} — ${money(service.precio)} (${Number(service.duracion_minutos)} min)</option>`).join('');
        if (!services.length) serviceSelect.innerHTML = '<option value="">No hay servicios disponibles</option>';

        const today = new Date();
        dateInput.min = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

        async function loadAppointments() {
            const response = await fetch(`${base}api/citas.php`, { credentials: 'same-origin', cache: 'no-store' });
            const result = await response.json();
            if (!response.ok || !result.exito) throw new Error(result.mensaje || 'No se pudieron consultar tus citas.');
            const appointments = result.datos.citas || [];
            list.innerHTML = appointments.length ? appointments.map(item => `
                <div class="border rounded-3 p-3 mb-3 bg-white">
                    <div class="d-flex flex-wrap justify-content-between gap-2">
                        <div>
                            <span class="badge ${item.estado === 'confirmada' ? 'text-bg-success' : item.estado === 'cancelada' ? 'text-bg-secondary' : 'text-bg-warning'} mb-2">${escapeHTML(item.estado)}</span>
                            <h3 class="h6 fw-bold mb-1">${escapeHTML(item.servicio)}</h3>
                            <div class="small text-secondary">${escapeHTML(item.fecha)} · ${escapeHTML(String(item.hora).slice(0,5))}</div>
                            ${item.observaciones ? `<div class="small text-secondary mt-1">${escapeHTML(item.observaciones)}</div>` : ''}
                        </div>
                        ${item.estado === 'pendiente' ? `<button type="button" class="btn btn-sm btn-outline-danger align-self-start" data-cancel="${Number(item.id_cita)}">Cancelar solicitud</button>` : ''}
                    </div>
                </div>`).join('') : '<div class="empty-state bg-white rounded-3"><i class="bi bi-calendar2-x fs-1 d-block mb-2"></i>Aún no tienes solicitudes de cita. Usa el formulario para reservar.</div>';
        }

        await loadAppointments();

        list.addEventListener('click', async event => {
            const button = event.target.closest('[data-cancel]');
            if (!button) return;
            if (!confirm('¿Deseas cancelar esta solicitud de cita?')) return;
            button.disabled = true;
            try {
                const body = new URLSearchParams({ id_cita: button.dataset.cancel });
                const response = await fetch(`${base}api/citas.php`, { method: 'DELETE', body, credentials: 'same-origin' });
                const result = await response.json();
                if (!response.ok || !result.exito) throw new Error(result.mensaje || 'No fue posible cancelar la cita.');
                showFeedback(result.mensaje, true);
                await loadAppointments();
            } catch (error) {
                showFeedback(error.message);
                button.disabled = false;
            }
        });

        form.addEventListener('submit', async event => {
            event.preventDefault();
            if (!form.reportValidity()) return;
            const button = form.querySelector('button[type="submit"]');
            const original = button.innerHTML;
            button.disabled = true;
            button.textContent = 'Enviando solicitud...';
            if (feedback) feedback.className = 'alert d-none';
            try {
                const response = await fetch(`${base}api/citas.php`, { method: 'POST', body: new FormData(form), credentials: 'same-origin', headers: { Accept: 'application/json' } });
                const result = await response.json();
                if (!response.ok || !result.exito) throw new Error(result.mensaje || 'No fue posible registrar la cita.');
                form.reset();
                nameInput.value = `${user.nombre} ${user.apellido}`;
                emailInput.value = user.correo;
                showFeedback(result.mensaje, true);
                await loadAppointments();
            } catch (error) {
                showFeedback(error.message);
            } finally {
                button.disabled = false;
                button.innerHTML = original;
            }
        });
    } catch (error) {
        showFeedback(error.message || 'No fue posible cargar el módulo de citas.');
    }
});
