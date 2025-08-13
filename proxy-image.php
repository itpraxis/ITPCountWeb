<?php
// proxy-image.php

// Permitir CORS desde cualquier origen (ajusta si es necesario)
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET");
header("Content-Type: image/jpeg");
header("Cache-Control: public, max-age=3600");

// URL de la imagen desde el parámetro GET
$imageUrl = $_GET['url'] ?? '';

// Validar que la URL sea de Firebase
if (empty($imageUrl) || strpos($imageUrl, 'firebasestorage.googleapis.com') === false) {
    http_response_code(400);
    exit('Invalid image URL');
}

// Descargar la imagen desde Firebase
$context = stream_context_create([
    'http' => [
        'method' => 'GET',
        'header' => "User-Agent: Mozilla/5.0 (compatible; ITPCountProxy)\r\n"
    ]
]);

$imageData = file_get_contents($imageUrl, false, $context);

if ($imageData === false) {
    http_response_code(500);
    exit('Failed to load image from Firebase');
}

// Enviar la imagen al navegador
echo $imageData;
exit();
?>