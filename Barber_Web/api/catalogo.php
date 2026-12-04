<?php
require_once __DIR__ . '/_init.php';
metodo_api('GET');
$tipo = $_GET['tipo'] ?? 'todo';
try {
    if ($tipo === 'estilos') {
        $q = $conexion->query("SELECT id_estilo, nombre, descripcion, imagen FROM estilos WHERE estado = 'activo' ORDER BY nombre");
        respuesta_api(true, '', ['estilos' => $q->fetchAll()]);
    }
    if ($tipo === 'servicios') {
        $q = $conexion->query("SELECT id_servicio, nombre, descripcion, precio, duracion_minutos FROM servicios WHERE estado = 'activo' ORDER BY nombre");
        respuesta_api(true, '', ['servicios' => $q->fetchAll()]);
    }
    $estilos = $conexion->query("SELECT id_estilo, nombre, descripcion, imagen FROM estilos WHERE estado = 'activo' ORDER BY nombre")->fetchAll();
    $servicios = $conexion->query("SELECT id_servicio, nombre, descripcion, precio, duracion_minutos FROM servicios WHERE estado = 'activo' ORDER BY nombre")->fetchAll();
    respuesta_api(true, '', ['estilos' => $estilos, 'servicios' => $servicios]);
} catch (PDOException $error) {
    error_log('Error al consultar catálogo Barber Web: ' . $error->getMessage());
    respuesta_api(false, 'No fue posible cargar el catálogo.', [], 500);
}
