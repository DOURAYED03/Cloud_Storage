<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Client Portal</title>
</head>
<body>

<h1>Client Portal</h1>
<p>Welcome, <?= esc(session()->get('user_name')) ?></p>
<a href="<?= base_url('logout') ?>">Logout</a>

<?php if (session()->getFlashdata('success')): ?>
    <p style="color:green"><?= session()->getFlashdata('success') ?></p>
<?php endif; ?>

<?php if (session()->getFlashdata('error')): ?>
    <p style="color:red"><?= session()->getFlashdata('error') ?></p>
<?php endif; ?>

<h2>Your Folders</h2>

<?php if (empty($folders)): ?>
    <p>No folders shared with you yet. Contact your admin.</p>
<?php else: ?>
    <table border="1" cellpadding="8">
        <thead>
            <tr>
                <th>Folder</th>
                <th>Can Download</th>
                <th>Actions</th>
            </tr>
        </thead>
        <tbody>
            <?php foreach ($folders as $folder): ?>
            <tr>
                <td><?= esc($folder->name) ?></td>
                <td><?= $folder->can_download ? '✅' : '❌' ?></td>
                <td>
                    <a href="<?= base_url('client/folder/' . $folder->id) ?>">Open</a>
                </td>
            </tr>
            <?php endforeach; ?>
        </tbody>
    </table>
<?php endif; ?>

</body>
</html>