<?php
require_once __DIR__ . '/_init.php';
metodo_api('POST');

$correo = strtolower(trim($_POST['correo'] ?? ''));
$password = (string)($_POST['password'] ?? '');
if (!filter_var($correo, FILTER_VALIDATE_EMAIL) || $password === '') {
    respuesta_api(false, 'Ingresa un correo electrónico y una contraseña válidos.', [], 400);
}

try {
    $consulta = $conexion->prepare("SELECT id_usuario, id_cliente, nombre, apellido, correo, password, rol, estado FROM usuarios WHERE correo = :correo LIMIT 1");
    $consulta->execute([':correo' => $correo]);
    $usuario = $consulta->fetch();

    if (!$usuario || $usuario['estado'] !== 'activo' || !password_verify($password, $usuario['password'])) {
        respuesta_api(false, 'Correo o contraseña incorrectos, o cuenta inactiva.', [], 401);
    }
    if ($usuario['rol'] !== 'cliente') {
        respuesta_api(false, 'El acceso de esta página está destinado a cuentas de clientes.', [], 403);
    }
    if (empty($usuario['id_cliente'])) {
        respuesta_api(false, 'La cuenta no está vinculada a un perfil de cliente. Contacta a la barbería.', [], 409);
    }

    session_regenerate_id(true);
    
    unset($usuario['password']);
    $_SESSION['usuario'] = $usuario;
    respuesta_api(true, 'Inicio de sesión correcto.', [
        'usuario' => [
            'id_usuario' => (int)$usuario['id_usuario'],
            'id_cliente' => $usuario['id_cliente'] ? (int)$usuario['id_cliente'] : null,
            'nombre' => $usuario['nombre'],
            'apellido' => $usuario['apellido'],
            'correo' => $usuario['correo'],
            'rol' => $usuario['rol']
        ]
    ]);
} catch (PDOException $error) {
    error_log('Error de inicio de sesión Barber Web: ' . $error->getMessage());
    respuesta_api(false, 'No fue posible iniciar sesión en este momento.', [], 500);
}
