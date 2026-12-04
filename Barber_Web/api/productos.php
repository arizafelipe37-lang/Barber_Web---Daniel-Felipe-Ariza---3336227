<?php
require_once __DIR__ . '/_init.php';

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $q = $conexion->query("SELECT id_producto, nombre, descripcion, categoria, cantidad, precio FROM productos WHERE estado = 'activo' AND cantidad > 0 ORDER BY nombre");
        respuesta_api(true, '', ['productos' => $q->fetchAll()]);
    }

    metodo_api('POST');
    $usuario = cliente_autenticado();
    $datos = json_entrada();
    $carrito = $datos['carrito'] ?? [];
    if (!is_array($carrito) || count($carrito) < 1 || count($carrito) > 30) {
        respuesta_api(false, 'El carrito está vacío o contiene demasiados productos.', [], 400);
    }

    // Consolidar IDs repetidos y validar cantidades enviadas por el navegador.
    $cantidades = [];
    foreach ($carrito as $item) {
        $id = (int)($item['id_producto'] ?? 0);
        $cantidad = (int)($item['cantidad'] ?? 0);
        if ($id < 1 || $cantidad < 1 || $cantidad > 50) respuesta_api(false, 'Hay un producto o una cantidad no válida.', [], 400);
        $cantidades[$id] = ($cantidades[$id] ?? 0) + $cantidad;
        if ($cantidades[$id] > 50) respuesta_api(false, 'La cantidad solicitada supera el límite permitido.', [], 400);
    }

    $conexion->beginTransaction();
    $productos = [];
    $total = 0.0;
    $buscar = $conexion->prepare("SELECT id_producto, nombre, cantidad, precio FROM productos WHERE id_producto = :id AND estado = 'activo' FOR UPDATE");
    foreach ($cantidades as $id => $cantidad) {
        $buscar->execute([':id' => $id]);
        $producto = $buscar->fetch();
        if (!$producto) throw new RuntimeException('Uno de los productos ya no está disponible.');
        if ((int)$producto['cantidad'] < $cantidad) throw new RuntimeException('No hay existencias suficientes de ' . $producto['nombre'] . '.');
        $producto['cantidad_pedida'] = $cantidad;
        $producto['subtotal'] = round((float)$producto['precio'] * $cantidad, 2);
        $total += $producto['subtotal'];
        $productos[] = $producto;
    }

    // La venta queda registrada como pedido pendiente de pago; no se procesa un pago en línea.
    $venta = $conexion->prepare("INSERT INTO ventas (id_cliente, id_usuario, total, metodo_pago, estado) VALUES (:cliente, :usuario, :total, 'otro', 'registrada')");
    $venta->execute([':cliente' => $usuario['id_cliente'], ':usuario' => $usuario['id_usuario'], ':total' => $total]);
    $idVenta = (int)$conexion->lastInsertId();

    $detalle = $conexion->prepare("INSERT INTO detalle_ventas (id_venta, id_producto, cantidad, precio_unitario, subtotal) VALUES (:venta, :producto, :cantidad, :precio, :subtotal)");
    $actualizar = $conexion->prepare("UPDATE productos SET cantidad = cantidad - :cantidad_restar WHERE id_producto = :id AND cantidad >= :cantidad_minima");
    $movimiento = $conexion->prepare("INSERT INTO movimientos_inventario (id_producto, id_usuario, tipo_movimiento, cantidad, observaciones) VALUES (:producto, :usuario, 'salida', :cantidad, :observaciones)");

    foreach ($productos as $producto) {
        $detalle->execute([
            ':venta' => $idVenta,
            ':producto' => $producto['id_producto'],
            ':cantidad' => $producto['cantidad_pedida'],
            ':precio' => $producto['precio'],
            ':subtotal' => $producto['subtotal']
        ]);
        $actualizar->execute([':cantidad_restar' => $producto['cantidad_pedida'], ':cantidad_minima' => $producto['cantidad_pedida'], ':id' => $producto['id_producto']]);
        if (!$actualizar->rowCount()) throw new RuntimeException('No fue posible reservar el inventario de ' . $producto['nombre'] . '.');
        $movimiento->execute([
            ':producto' => $producto['id_producto'],
            ':usuario' => $usuario['id_usuario'],
            ':cantidad' => $producto['cantidad_pedida'],
            ':observaciones' => 'Salida por pedido web #' . $idVenta
        ]);
    }
    $conexion->commit();
    respuesta_api(true, 'Tu pedido fue registrado correctamente. El pago se coordina con la barbería.', ['id_venta' => $idVenta, 'total' => number_format($total, 2, '.', '')], 201);
} catch (RuntimeException $error) {
    if ($conexion->inTransaction()) $conexion->rollBack();
    respuesta_api(false, $error->getMessage(), [], 409);
} catch (Throwable $error) {
    if ($conexion->inTransaction()) $conexion->rollBack();
    error_log('Error en módulo de productos Barber Web: ' . $error->getMessage());
    respuesta_api(false, 'No fue posible registrar el pedido.', [], 500);
}
