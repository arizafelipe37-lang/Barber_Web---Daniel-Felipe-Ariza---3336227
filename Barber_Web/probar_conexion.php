
<?php
/*
|--------------------------------------------------------------------------
| PRUEBA DE CONEXIÓN - BARBER WEB
|--------------------------------------------------------------------------
*/

// Incluir el archivo de conexión
require_once __DIR__ . "/Config/Conexion.php";

// Si llegamos hasta aquí, PDO consiguió conectarse
echo "<h2 style='color:green;'>¡CONEXIÓN EXITOSA!</h2>";

echo "<p>PHP se conectó correctamente con MariaDB.</p>";

// Consultar las tablas existentes
$consulta = $conexion->query("SHOW TABLES");

echo "<h3>Tablas encontradas:</h3>";

echo "<ul>";

while ($tabla = $consulta->fetch(PDO::FETCH_NUM)) {
    echo "<li>" . htmlspecialchars($tabla[0]) . "</li>";
}

echo "</ul>";

?>
