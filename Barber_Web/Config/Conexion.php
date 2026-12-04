
<?php
/*
|--------------------------------------------------------------------------
| CONEXIÓN A LA BASE DE DATOS - BARBER WEB
|--------------------------------------------------------------------------
| Este archivo establece la conexión entre PHP y MariaDB.
*/

// Configuración del servidor
$servidor = "localhost";
$base_datos = "barber_web";
$usuario = "root";
$contrasena = ""; // En XAMPP normalmente está vacía por defecto.

// Crear conexión mediante PDO
try {
    $conexion = new PDO(
        "mysql:host=$servidor;dbname=$base_datos;charset=utf8mb4",
        $usuario,
        $contrasena
    );

    // Activar errores de PDO
    $conexion->setAttribute(
        PDO::ATTR_ERRMODE,
        PDO::ERRMODE_EXCEPTION
    );

    // Configurar resultados como arreglos asociativos
    $conexion->setAttribute(
        PDO::ATTR_DEFAULT_FETCH_MODE,
        PDO::FETCH_ASSOC
    );

} catch (PDOException $error) {

    // Registrar el error sin mostrar detalles sensibles al usuario
    error_log("Error de conexión Barber Web: " . $error->getMessage());

    die("No fue posible conectar con la base de datos.");
}
?>
