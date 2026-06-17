<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Admin Dashboard — Cloud Storage</title>
    <style>
        body { font-family: Arial, Helvetica, sans-serif; background:#0f172a; color:#e2e8f0; padding:40px; }
        .container { max-width: 900px; margin: 0 auto; background: rgba(30,41,59,.85); border:1px solid rgba(148,163,184,.12); padding: 24px; border-radius: 12px; }
        a { color:#a5b4fc; }
    </style>
</head>
<body>
<div class="container">
    <h1>Admin Dashboard</h1>

    <?php if (session()->getFlashdata('success')): ?>
        <p style="color: #4ade80;"><?= esc(session()->getFlashdata('success')) ?></p>
    <?php endif; ?>
    <?php if (session()->getFlashdata('error')): ?>
        <p style="color: #f87171;"><?= esc(session()->getFlashdata('error')) ?></p>
    <?php endif; ?>

    <ul>
        <li><a href="<?= base_url('admin/users') ?>">Manage Users</a></li>
        <li><a href="<?= base_url('admin/folders') ?>">Manage Folders</a></li>
        <li><a href="<?= base_url('admin/logs') ?>">Activity Logs</a></li>
    </ul>
</div>
</body>
</html>

