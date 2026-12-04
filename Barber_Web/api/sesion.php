<?php
require_once __DIR__ . '/_init.php';
$usuario = $_SESSION['usuario'] ?? null;
if (!$usuario) {
    respuesta_api(true, 'No hay una sesión iniciada.', ['autenticado' => false]);
}
respuesta_api(true, 'Sesión activa.', [
    'autenticado' => true,
    'usuario' => [
        'id_usuario' => (int)$usuario['id_usuario'],
        'id_cliente' => isset($usuario['id_cliente']) ? (int)$usuario['id_cliente'] : null,
        'nombre' => $usuario['nombre'],
        'apellido' => $usuario['apellido'],
        'correo' => $usuario['correo'],
        'rol' => $usuario['rol']
    ]
]);
