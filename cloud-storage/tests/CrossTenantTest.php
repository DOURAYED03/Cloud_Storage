<?php
// Cross‑Tenant validation script (run via CLI)
// Requires PHP with curl extension enabled.
// Adjust credentials below if different.

$baseUrl = 'http://localhost:8081';
$adminA = ['email' => 'admin_a@example.com', 'password' => 'Secret123'];
$adminB = ['email' => 'admin_b@example.com', 'password' => 'Secret123'];

function curlRequest($method, $url, $data = null, $cookieFile = null) {
    $ch = curl_init();
    curl_setopt($ch, CURLOPT_URL, $url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);
    if ($data) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($data));
    }
    if ($cookieFile) {
        curl_setopt($ch, CURLOPT_COOKIEJAR, $cookieFile);
        curl_setopt($ch, CURLOPT_COOKIEFILE, $cookieFile);
    }
    // For API JSON responses
    curl_setopt($ch, CURLOPT_HTTPHEADER, ['Accept: application/json']);
    $response = curl_exec($ch);
    $info = curl_getinfo($ch);
    curl_close($ch);
    return ['body' => $response, 'code' => $info['http_code']];
}

function loginAdmin($admin, $cookieFile) {
    // Use API login endpoint which returns JSON and sets session
    $url = $GLOBALS['baseUrl'] . '/api/login';
    $payload = json_encode(['email' => $admin['email'], 'password' => $admin['password']]);
    $ch = curl_init();
    curl_setopt($ch, CURLOPT_URL, $url);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, $payload);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_COOKIEJAR, $cookieFile);
    curl_setopt($ch, CURLOPT_COOKIEFILE, $cookieFile);
    curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json', 'Accept: application/json']);
    $response = curl_exec($ch);
    $info = curl_getinfo($ch);
    curl_close($ch);
    echo "Login response ({$admin['email']}): {$info['http_code']}\n";
    return $info['http_code'];
}

function createFolder($cookieFile, $name) {
    $url = $GLOBALS['baseUrl'] . '/api/admin/folders';
    $payload = json_encode(['name' => $name]);
    $ch = curl_init();
    curl_setopt($ch, CURLOPT_URL, $url);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, $payload);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_COOKIEJAR, $cookieFile);
    curl_setopt($ch, CURLOPT_COOKIEFILE, $cookieFile);
    curl_setopt($ch, CURLOPT_HTTPHEADER, ['Content-Type: application/json', 'Accept: application/json']);
    $response = curl_exec($ch);
    $info = curl_getinfo($ch);
    curl_close($ch);
    echo "Create folder '{$name}' response: {$info['http_code']} | Body: {$response}\n";
    $json = json_decode($response, true);
    return $json['data']['id'] ?? null;
}

function uploadFile($cookieFile, $folderId, $filePath) {
    $url = $GLOBALS['baseUrl'] . "/api/admin/files/upload/{$folderId}";
    $cfile = new CURLFile($filePath);
    $data = ['file' => $cfile];
    $ch = curl_init();
    curl_setopt($ch, CURLOPT_URL, $url);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, $data);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_COOKIEFILE, $cookieFile);
    curl_setopt($ch, CURLOPT_COOKIEJAR, $cookieFile);
    curl_setopt($ch, CURLOPT_HTTPHEADER, ['Accept: application/json']);
    $response = curl_exec($ch);
    $info = curl_getinfo($ch);
    curl_close($ch);
    echo "Upload file response: {$info['http_code']} | Body: {$response}\n";
    $json = json_decode($response, true);
    return $json['data']['id'] ?? null;
}

function apiDownload($cookieFile, $fileId, $preview = false) {
    $url = $GLOBALS['baseUrl'] . "/api/files/download/{$fileId}";
    if ($preview) $url .= '?preview=1';
    $res = curlRequest('GET', $url, null, $cookieFile);
    echo "API download (preview={$preview}) response: {$res['code']}\n";
    return $res['code'];
}

function apiDelete($cookieFile, $fileId) {
    $url = $GLOBALS['baseUrl'] . "/api/admin/files/delete/{$fileId}";
    $res = curlRequest('POST', $url, null, $cookieFile);
    echo "API delete response: {$res['code']}\n";
    return $res['code'];
}

// -------------------------------------------------
// 1. Admin A creates a folder and uploads a file
$cookieA = __DIR__ . '/cookieA.txt';
loginAdmin($adminA, $cookieA);
$folderA = createFolder($cookieA, 'A_folder');
if (!$folderA) { echo "Failed to create folder for Admin A\n"; exit(1); }
$fileId = uploadFile($cookieA, $folderA, __DIR__ . '/sample.pdf'); // ensure sample.pdf exists

// 2. Admin B attempts cross‑tenant actions
$cookieB = __DIR__ . '/cookieB.txt';
loginAdmin($adminB, $cookieB);
// Attempt to view folder (web) – will get a redirect or 403 page – we just request the URL
$folderUrl = $GLOBALS['baseUrl'] . "/admin/folders/show/{$folderA}";
$res = curlRequest('GET', $folderUrl, null, $cookieB);
echo "Admin B view folder response: {$res['code']}\n";
// Attempt to download file via API
apiDownload($cookieB, $fileId);
// Attempt direct URL access (should 404)
$directUrl = $GLOBALS['baseUrl'] . "/storage/uploads/{$folderA}/"; // path not publicly reachable, but we try
$res = curlRequest('GET', $directUrl, null, $cookieB);
echo "Direct URL access response: {$res['code']}\n";
// Attempt to delete file via API
apiDelete($cookieB, $fileId);

// 3. Admin A deletes the file – should succeed
apiDelete($cookieA, $fileId);

echo "Cross‑tenant test completed.\n";
?>
