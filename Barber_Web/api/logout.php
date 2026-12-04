<?php
require_once __DIR__ . '/_init.php';
metodo_api('POST');
$_SESSION = [];
if (ini_get('session.use_cookies')) {
    $parametros = session_get_cookie_params();
    setcookie(session_name(), '', time() - 42000, $parametros['path'], $parametros['domain'], $parametros['secure'], $parametros['httponly']);
}
session_destroy();
respuesta_api(true, 'Sesión cerrada correctamente.');
