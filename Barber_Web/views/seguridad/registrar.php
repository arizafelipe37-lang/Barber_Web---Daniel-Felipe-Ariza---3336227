
<?php
/*
|--------------------------------------------------------------------------
| REGISTRO DE CLIENTES - BARBER WEB
|--------------------------------------------------------------------------
| Guarda la información personal en clientes y crea la cuenta
| de acceso correspondiente en usuarios.
*/

header('Content-Type: application/json; charset=utf-8');

// Función para responder al navegador en formato JSON.
function responder($exito, $mensaje, $codigo = 200)
{
    http_response_code($codigo);

    echo json_encode([
        'exito' => $exito,
        'mensaje' => $mensaje
    ], JSON_UNESCAPED_UNICODE);

    exit;
}

// Solo se permite recibir solicitudes POST.
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    responder(false, 'Método de solicitud no permitido.', 405);
}

// Conexión a la base de datos.
require_once dirname(__DIR__, 2) . '/Config/Conexion.php';

// Recibir y limpiar los datos.
$tipoDocumento = trim($_POST['tipo_documento'] ?? '');
$numeroDocumento = trim($_POST['numero_documento'] ?? '');
$nombres = trim($_POST['nombres'] ?? '');
$apellidos = trim($_POST['apellidos'] ?? '');
$telefono = trim($_POST['telefono'] ?? '');
$direccion = trim($_POST['direccion'] ?? '');
$correo = strtolower(trim($_POST['correo'] ?? ''));

$password = $_POST['password'] ?? '';
$confirmar = $_POST['confirm_password'] ?? '';
$privacidad = $_POST['acepta_privacidad'] ?? '';

// Validar campos obligatorios.
if (
    $tipoDocumento === '' ||
    $numeroDocumento === '' ||
    $nombres === '' ||
    $apellidos === '' ||
    $telefono === '' ||
    $direccion === '' ||
    $correo === '' ||
    $password === '' ||
    $confirmar === ''
) {
    responder(false, 'Debes completar todos los campos obligatorios.', 400);
}

// Validar longitudes según los límites establecidos.
if (
    strlen($tipoDocumento) > 30 ||
    strlen($numeroDocumento) > 30 ||
    strlen($nombres) > 100 ||
    strlen($apellidos) > 100 ||
    strlen($telefono) > 20 ||
    strlen($direccion) > 200 ||
    strlen($correo) > 150
) {
    responder(false, 'Uno de los campos supera la longitud permitida.', 400);
}

// Validar que el tipo de documento coincida con las opciones del formulario.
$tiposDocumentoPermitidos = ['CC', 'CE', 'TI', 'PAS', 'PPT'];

if (
    !in_array($tipoDocumento, $tiposDocumentoPermitidos, true) ||
    !preg_match('/^[A-Za-z0-9.-]{5,30}$/', $numeroDocumento)
) {
    responder(false, 'Selecciona un tipo de documento e ingresa un número válido.', 400);
}

// Validar correo electrónico.
if (!filter_var($correo, FILTER_VALIDATE_EMAIL)) {
    responder(false, 'Ingresa un correo electrónico válido.', 400);
}

// Validar contraseña.
if (strlen($password) < 8) {
    responder(false, 'La contraseña debe tener mínimo 8 caracteres.', 400);
}

// Comprobar que las contraseñas coincidan.
if ($password !== $confirmar) {
    responder(false, 'Las contraseñas no coinciden.', 400);
}

// Comprobar aceptación de tratamiento de datos.
if ($privacidad !== '1') {
    responder(false, 'Debes aceptar el uso de tus datos personales.', 400);
}

try {

    // Comprobar si el correo ya está registrado.
    $consulta = $conexion->prepare(
        "SELECT id_usuario
         FROM usuarios
         WHERE correo = :correo
         LIMIT 1"
    );

    $consulta->execute([
        ':correo' => $correo
    ]);

    if ($consulta->fetch()) {
        responder(false, 'Este correo ya tiene una cuenta registrada.', 409);
    }

    // Comprobar si el número de documento ya está registrado.
    $consultaDocumento = $conexion->prepare(
        "SELECT id_cliente
         FROM clientes
         WHERE numero_documento = :documento
         LIMIT 1"
    );

    $consultaDocumento->execute([
        ':documento' => $numeroDocumento
    ]);

    if ($consultaDocumento->fetch()) {
        responder(false, 'Este número de documento ya está registrado.', 409);
    }

    // Crear un hash seguro de la contraseña.
    $passwordHash = password_hash($password, PASSWORD_DEFAULT);

    // Iniciar transacción.
    $conexion->beginTransaction();

    // 1. Guardar información personal del cliente.
    $sqlCliente = "
        INSERT INTO clientes (
            tipo_documento,
            numero_documento,
            nombres,
            apellidos,
            telefono,
            correo,
            direccion
        ) VALUES (
            :tipo_documento,
            :numero_documento,
            :nombres,
            :apellidos,
            :telefono,
            :correo,
            :direccion
        )
    ";

    $insertarCliente = $conexion->prepare($sqlCliente);

    $insertarCliente->execute([
        ':tipo_documento' => $tipoDocumento,
        ':numero_documento' => $numeroDocumento,
        ':nombres' => $nombres,
        ':apellidos' => $apellidos,
        ':telefono' => $telefono,
        ':correo' => $correo,
        ':direccion' => $direccion
    ]);

    // Obtener el identificador del cliente recién creado.
    $idCliente = $conexion->lastInsertId();

    // 2. Crear la cuenta de acceso del cliente.
    $sqlUsuario = "
        INSERT INTO usuarios (
            id_cliente,
            nombre,
            apellido,
            correo,
            password,
            rol,
            estado
        ) VALUES (
            :id_cliente,
            :nombre,
            :apellido,
            :correo,
            :password,
            'cliente',
            'activo'
        )
    ";

    $insertarUsuario = $conexion->prepare($sqlUsuario);

    $insertarUsuario->execute([
        ':id_cliente' => $idCliente,
        ':nombre' => $nombres,
        ':apellido' => $apellidos,
        ':correo' => $correo,
        ':password' => $passwordHash
    ]);

    // Confirmar las dos operaciones.
    $conexion->commit();

    responder(
        true,
        '¡Tu cuenta fue creada correctamente! Ya puedes iniciar sesión.'
    );

} catch (PDOException $error) {

    // Deshacer las operaciones si algo falla.
    if ($conexion->inTransaction()) {
        $conexion->rollBack();
    }

    // No mostrar detalles internos de la base de datos.
    error_log('Error en registro Barber Web: ' . $error->getMessage());

    // Detectar posibles registros duplicados.
    if ($error->getCode() === '23000') {
        responder(
            false,
            'El correo o el número de documento ya están registrados.',
            409
        );
    }

    responder(
        false,
        'No fue posible completar el registro. Inténtalo nuevamente.',
        500
    );
}
