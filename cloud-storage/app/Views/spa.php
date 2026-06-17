<?php
$manifestPath = FCPATH . 'build/.vite/manifest.json';
$entry = 'resources/js/main.tsx';
$manifest = is_file($manifestPath)
    ? json_decode(file_get_contents($manifestPath), true)
    : null;
$asset = $manifest[$entry] ?? null;
$csrfHash = csrf_hash();
?>
<!doctype html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="<?= esc($csrfHash) ?>">
    <title>Cloud Storage</title>
    <?php if ($asset): ?>
        <?php foreach (($asset['css'] ?? []) as $css): ?>
            <link rel="stylesheet" href="<?= base_url('build/' . $css) ?>">
        <?php endforeach; ?>
    <?php elseif (ENVIRONMENT === 'development'): ?>
        <script type="module" src="http://localhost:5173/@vite/client"></script>
    <?php endif; ?>
</head>
<body>
    <div id="root"></div>
    <?php if ($asset): ?>
        <script type="module" src="<?= base_url('build/' . $asset['file']) ?>"></script>
    <?php elseif (ENVIRONMENT === 'development'): ?>
        <script type="module" src="http://localhost:5173/<?= esc($entry) ?>"></script>
    <?php else: ?>
        <p>Frontend assets are missing. Run the React build before loading this page.</p>
    <?php endif; ?>
</body>
</html>
