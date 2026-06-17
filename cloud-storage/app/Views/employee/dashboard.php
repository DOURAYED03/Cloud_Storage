<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Employee Dashboard</title>
</head>
<body>

<h1>Welcome, <?= esc($user) ?></h1>
<a href="<?= base_url('logout') ?>">Logout</a>

<h2>Your Folders</h2>

<?php if (empty($folders)): ?>
    <p>No folders assigned to you yet. Contact your admin.</p>
<?php else: ?>
    <table border="1" cellpadding="8">
        <thead>
            <tr>
                <th>Folder</th>
                <th>Can Upload</th>
                <th>Can Download</th>
                <th>Actions</th>
            </tr>
        </thead>
        <tbody>
            <?php foreach ($folders as $folder): ?>
            <tr>
                <td><?= esc($folder->name) ?></td>
                <td><?= $folder->can_upload ? '✅' : '❌' ?></td>
                <td><?= $folder->can_download ? '✅' : '❌' ?></td>
                <td>
                    <a href="<?= base_url('employee/folder/' . $folder->id) ?>">Open</a>
                </td>
            </tr>
            <?php endforeach; ?>
        </tbody>
    </table>
<?php endif; ?>

</body>
</html>