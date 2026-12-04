<?php
/** Inicialización común y segura de los servicios de Barber Web. */
if (session_status() !== PHP_SESSION_ACTIVE) {
    session_name('BARBERWEBSESSID');
    $projectPath = rtrim(dirname(dirname($_SERVER['SCRIPT_NAME'] ?? '/Barber_Web/api/')), '/') . '/';
    $sessionLifetime = !empty($_POST['keep-session']) ? 60 * 60 * 24 * 30 : 0;
    session_set_cookie_params([
        'lifetime' => $sessionLifetime,
        'path' => $projectPath,
        'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        'httponly' => true,
        'samesite' => 'Lax'
    ]);
    ini_set('session.use_strict_mode', '1');
    session_start();
}
date_default_timezone_set('America/Bogota');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
require_once dirname(__DIR__) . '/Config/Conexion.php';

function respuesta_api(bool $exito, string $mensaje = '', $datos = [], int $codigo = 200): void
{
    http_response_code($codigo);
    echo json_encode(['exito' => $exito, 'mensaje' => $mensaje, 'datos' => $datos], JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function metodo_api(string $metodo): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== $metodo) {
        respuesta_api(false, 'Método de solicitud no permitido.', [], 405);
    }
}

function cliente_autenticado(): array
{
    $usuario = $_SESSION['usuario'] ?? null;
    if (!$usuario || ($usuario['rol'] ?? '') !== 'cliente' || empty($usuario['id_cliente'])) {
        respuesta_api(false, 'Debes iniciar sesión con una cuenta de cliente para continuar.', [], 401);
    }
    return $usuario;
}

function json_entrada(): array
{
    $datos = json_decode(file_get_contents('php://input'), true);
    return is_array($datos) ? $datos : [];
}
