USE barber_web;

-- Verificar la relación usuarios-clientes y los roles disponibles.
DESCRIBE usuarios;

SELECT u.id_usuario, u.id_cliente, u.nombre, u.apellido, u.correo, u.rol, u.estado,
       c.tipo_documento, c.numero_documento
FROM usuarios AS u
LEFT JOIN clientes AS c ON c.id_cliente = u.id_cliente
ORDER BY u.id_usuario;

-- Verificar datos que alimentan los módulos de cliente.
SELECT id_servicio, nombre, precio, duracion_minutos, estado FROM servicios ORDER BY id_servicio;
SELECT id_estilo, nombre, descripcion, imagen, estado FROM estilos ORDER BY id_estilo;
SELECT id_producto, nombre, categoria, cantidad, precio, estado FROM productos ORDER BY id_producto;
