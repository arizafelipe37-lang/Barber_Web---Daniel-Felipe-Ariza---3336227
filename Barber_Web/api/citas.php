<?php
require_once __DIR__ . '/_init.php';
$usuario = cliente_autenticado();

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $q = $conexion->prepare("SELECT c.id_cita, c.fecha, TIME_FORMAT(c.hora, '%H:%i') AS hora, c.estado, c.observaciones, s.id_servicio, s.nombre AS servicio, s.precio, s.duracion_minutos FROM citas c INNER JOIN servicios s ON s.id_servicio = c.id_servicio WHERE c.id_cliente = :cliente ORDER BY c.fecha DESC, c.hora DESC");
        $q->execute([':cliente' => $usuario['id_cliente']]);
        respuesta_api(true, '', ['citas' => $q->fetchAll()]);
    }

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $servicio = (int)($_POST['id_servicio'] ?? 0);
        $fecha = trim($_POST['fecha'] ?? '');
        $hora = trim($_POST['hora'] ?? '');
        $observaciones = trim($_POST['observaciones'] ?? '');
        $acepta = ($_POST['acepta_privacidad'] ?? '') === '1';

        $fechaObj = DateTime::createFromFormat('!Y-m-d', $fecha);
        $horaObj = DateTime::createFromFormat('!H:i', $hora);
        if (!$servicio || !$fechaObj || $fechaObj->format('Y-m-d') !== $fecha || !$horaObj || $horaObj->format('H:i') !== $hora || !$acepta) {
            respuesta_api(false, 'Completa el servicio, la fecha, la hora y la autorización de datos.', [], 400);
        }
        if (strlen($observaciones) > 500) {
            respuesta_api(false, 'Las observaciones no pueden superar 500 caracteres.', [], 400);
        }
        $ahora = new DateTime('now');
        $fechaHora = DateTime::createFromFormat('!Y-m-d H:i', $fecha . ' ' . $hora);
        if (!$fechaHora || $fechaHora <= $ahora) {
            respuesta_api(false, 'Selecciona una fecha y hora futuras.', [], 400);
        }

        $s = $conexion->prepare("SELECT id_servicio FROM servicios WHERE id_servicio = :id AND estado = 'activo' LIMIT 1");
        $s->execute([':id' => $servicio]);
        if (!$s->fetch()) respuesta_api(false, 'El servicio seleccionado no está disponible.', [], 404);

        $ocupada = $conexion->prepare("SELECT id_cita FROM citas WHERE fecha = :fecha AND hora = :hora AND estado IN ('pendiente', 'confirmada') LIMIT 1");
        $ocupada->execute([':fecha' => $fecha, ':hora' => $hora . ':00']);
        if ($ocupada->fetch()) respuesta_api(false, 'Ese horario ya tiene una solicitud. Elige otra hora.', [], 409);

        $conexion->beginTransaction();
        $ins = $conexion->prepare("INSERT INTO citas (id_cliente, id_servicio, fecha, hora, estado, observaciones) VALUES (:cliente, :servicio, :fecha, :hora, 'pendiente', :observaciones)");
        $ins->execute([
            ':cliente' => $usuario['id_cliente'],
            ':servicio' => $servicio,
            ':fecha' => $fecha,
            ':hora' => $hora . ':00',
            ':observaciones' => $observaciones !== '' ? $observaciones : null
        ]);
        $idCita = (int)$conexion->lastInsertId();
        $notificacion = $conexion->prepare("INSERT INTO notificaciones (id_cita, mensaje, estado) VALUES (:cita, :mensaje, 'pendiente')");
        $notificacion->execute([':cita' => $idCita, ':mensaje' => 'Nueva solicitud de cita recibida. Pendiente de confirmación.']);
        $conexion->commit();
        respuesta_api(true, 'Tu solicitud de cita quedó registrada y está pendiente de confirmación.', ['id_cita' => $idCita], 201);
    }

    if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
        parse_str(file_get_contents('php://input'), $datos);
        $id = (int)($datos['id_cita'] ?? 0);
        if (!$id) respuesta_api(false, 'Identificador de cita no válido.', [], 400);
        $q = $conexion->prepare("UPDATE citas SET estado = 'cancelada' WHERE id_cita = :id AND id_cliente = :cliente AND estado = 'pendiente'");
        $q->execute([':id' => $id, ':cliente' => $usuario['id_cliente']]);
        if (!$q->rowCount()) respuesta_api(false, 'Solo puedes cancelar tus solicitudes que estén pendientes.', [], 404);
        respuesta_api(true, 'La solicitud fue cancelada.');
    }
    respuesta_api(false, 'Método de solicitud no permitido.', [], 405);
} catch (Throwable $error) {
    if ($conexion->inTransaction()) $conexion->rollBack();
    error_log('Error en módulo de citas Barber Web: ' . $error->getMessage());
    respuesta_api(false, 'No fue posible procesar la solicitud de cita.', [], 500);
}
