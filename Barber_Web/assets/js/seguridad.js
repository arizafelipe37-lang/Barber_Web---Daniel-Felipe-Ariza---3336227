// Seguridad de formularios: registro e inicio de sesión contra PHP/MariaDB.
document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-toggle-password]').forEach(button => {
        button.addEventListener('click', () => {
            const input = document.getElementById(button.dataset.togglePassword);
            if (!input) return;
            input.type = input.type === 'password' ? 'text' : 'password';
            const icon = button.querySelector('i');
            if (icon) icon.className = input.type === 'password' ? 'bi bi-eye' : 'bi bi-eye-slash';
        });
    });

    const pairs = [
        { password: 'reg-password', confirm: 'reg-confirm', message: 'password-match' },
        { password: 'recover-password', confirm: 'recover-confirm', message: 'recover-match' }
    ];
    pairs.forEach(pair => {
        const password = document.getElementById(pair.password);
        const confirm = document.getElementById(pair.confirm);
        const message = document.getElementById(pair.message);
        if (!password || !confirm || !message) return;
        const validate = () => {
            const match = confirm.value !== '' && password.value === confirm.value;
            message.textContent = confirm.value === '' ? 'Las contraseñas deben coincidir.' : (match ? 'Las contraseñas coinciden.' : 'Las contraseñas no coinciden.');
            message.className = confirm.value === '' ? 'form-text' : (match ? 'form-text text-success' : 'form-text text-danger');
            confirm.setCustomValidity(confirm.value !== '' && !match ? 'Las contraseñas no coinciden.' : '');
        };
        password.addEventListener('input', validate);
        confirm.addEventListener('input', validate);
    });

    const recoverPassword = document.getElementById('recover-password');
    const recoverRequirement = document.getElementById('recover-requirement');
    if (recoverPassword && recoverRequirement) {
        recoverPassword.addEventListener('input', () => {
            const valid = recoverPassword.value.length >= 8;
            recoverRequirement.className = valid ? 'password-requirement mt-2 text-success' : 'password-requirement mt-2';
            recoverRequirement.innerHTML = `<i class="bi ${valid ? 'bi-check-circle-fill' : 'bi-circle'} me-2"></i>Mínimo 8 caracteres`;
        });
    }

    const base = window.BARBER_BASE_URL || '/Barber_Web/';
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', async event => {
            event.preventDefault();
            if (!registerForm.reportValidity()) return;
            const feedback = document.getElementById('register-feedback');
            const button = registerForm.querySelector('button[type="submit"]');
            button.disabled = true;
            const original = button.innerHTML;
            button.textContent = 'Creando cuenta...';
            feedback.className = 'alert d-none';
            try {
                const response = await fetch(registerForm.action, { method: 'POST', body: new FormData(registerForm), headers: { Accept: 'application/json' } });
                const result = await response.json();
                feedback.textContent = result.mensaje || 'No fue posible completar el registro.';
                feedback.className = result.exito ? 'alert alert-success' : 'alert alert-danger';
                if (result.exito) {
                    window.location.href = `${base}views/seguridad/registro-exitoso.html`;
                    return;
                }
            } catch (error) {
                feedback.textContent = 'No fue posible comunicarse con el servidor. Verifica que Apache y MySQL estén activos.';
                feedback.className = 'alert alert-danger';
                console.error('Error de registro:', error);
            } finally {
                button.disabled = false;
                button.innerHTML = original;
            }
        });
    }

    const recoverForm = document.getElementById('recover-form');
    if (recoverForm) {
        recoverForm.addEventListener('submit', event => {
            event.preventDefault();
            const feedback = document.getElementById('recover-feedback');
            feedback.textContent = 'La recuperación automática aún no está configurada porque requiere un servicio de correo para verificar la identidad. Contacta con la barbería para restablecer tu contraseña.';
            feedback.className = 'alert alert-warning';
        });
    }

    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async event => {
            event.preventDefault();
            if (!loginForm.reportValidity()) return;
            const feedback = document.getElementById('login-feedback');
            const button = loginForm.querySelector('button[type="submit"]');
            const original = button.innerHTML;
            button.disabled = true;
            button.textContent = 'Ingresando...';
            feedback.className = 'alert d-none';
            try {
                const response = await fetch(`${base}api/login.php`, { method: 'POST', body: new FormData(loginForm), headers: { Accept: 'application/json' } });
                const result = await response.json();
                if (!response.ok || !result.exito) throw new Error(result.mensaje || 'No fue posible iniciar sesión.');
                const params = new URLSearchParams(window.location.search);
                const destination = params.get('redirect') || 'index.html';
                const safeDestination = destination.startsWith('views/') || destination === 'index.html' ? destination : 'index.html';
                window.location.href = `${base}${safeDestination}`;
            } catch (error) {
                feedback.textContent = error.message || 'Error de conexión con el servidor.';
                feedback.className = 'alert alert-danger';
            } finally {
                button.disabled = false;
                button.innerHTML = original;
            }
        });
    }
});
