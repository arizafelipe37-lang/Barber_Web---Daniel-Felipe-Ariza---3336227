-- MIGRACIÓN NO DESTRUCTIVA PARA BARBER WEB
-- Ejecutar sobre la base de datos barber_web después de hacer una copia de seguridad.
-- Agrega el vínculo entre usuarios y clientes y habilita el rol cliente.
USE barber_web;

-- Agregar id_cliente solo si todavía no existe.
SET @existe_columna = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='usuarios' AND COLUMN_NAME='id_cliente');
SET @sql = IF(@existe_columna=0, 'ALTER TABLE usuarios ADD COLUMN id_cliente INT(10) UNSIGNED NULL AFTER id_usuario', 'SELECT ''La columna id_cliente ya existe'' AS mensaje');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Permitir el rol cliente sin alterar los roles existentes.
ALTER TABLE usuarios MODIFY rol ENUM('administrador','barbero','cliente') NOT NULL DEFAULT 'barbero';

-- Crear índice único solo si no existe.
SET @existe_indice = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='usuarios' AND INDEX_NAME='uq_usuarios_id_cliente');
SET @sql = IF(@existe_indice=0, 'ALTER TABLE usuarios ADD UNIQUE KEY uq_usuarios_id_cliente (id_cliente)', 'SELECT ''El índice de cliente ya existe'' AS mensaje');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Crear clave foránea solo si no existe.
SET @existe_fk = (SELECT COUNT(*) FROM INFORMATION_SCHEMA.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA=DATABASE() AND TABLE_NAME='usuarios' AND CONSTRAINT_NAME='fk_usuarios_cliente');
SET @sql = IF(@existe_fk=0, 'ALTER TABLE usuarios ADD CONSTRAINT fk_usuarios_cliente FOREIGN KEY (id_cliente) REFERENCES clientes(id_cliente) ON UPDATE CASCADE ON DELETE SET NULL', 'SELECT ''La clave foránea ya existe'' AS mensaje');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Verificación final.
DESCRIBE usuarios;
SELECT id_usuario,id_cliente,nombre,apellido,correo,rol,estado FROM usuarios ORDER BY id_usuario;
