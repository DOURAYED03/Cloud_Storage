<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title><?= esc($pageTitle) ?></title>
</head>
<body>

<h1>Permissions for: <?= esc($user->name) ?></h1>
<p>Email: <?= esc($user->email) ?></p>

<?php if (session()->getFlashdata('success')): ?>
    <p style="color:green"><?= session()->getFlashdata('success') ?></p>
<?php endif; ?>

<?php if (session()->getFlashdata('error')): ?>
    <p style="color:red"><?= session()->getFlashdata('error') ?></p>
<?php endif; ?>

<a href="<?= base_url('admin/permissions/' . $user->id . '/assign') ?>">+ Assign New Permission</a>
&nbsp;|&nbsp;
<a href="<?= base_url('admin/users') ?>">← Back to Users</a>

<h2>Current Permissions</h2>

<?php if (empty($permissions)): ?>
    <p>No permissions assigned yet.</p>
<?php else: ?>
    <table border="1" cellpadding="8">
        <thead>
            <tr>
                <th>Folder</th>
                <th>Can View</th>
                <th>Can Upload</th>
                <th>Can Download</th>
                <th>Actions</th>
            </tr>
        </thead>
        <tbody>
            <?php foreach ($permissions as $perm): ?>
            <tr>
                <td><?= esc($perm->folder_name ?? $perm->folder_id) ?></td>
                <td><?= $perm->can_view ? '✅' : '❌' ?></td>
                <td><?= $perm->can_upload ? '✅' : '❌' ?></td>
                <td><?= $perm->can_download ? '✅' : '❌' ?></td>
                <td>
                    <a href="<?= base_url('admin/permissions/' . $user->id . '/assign?folder_id=' . $perm->folder_id) ?>">Edit</a>
                    |
                    <form action="<?= base_url('admin/permissions/' . $user->id . '/revoke/' . $perm->folder_id) ?>" method="post" style="display:inline">
                        <?= csrf_field() ?>
                        <button type="submit" onclick="return confirm('Revoke this permission?')">Revoke</button>
                    </form>
                </td>
            </tr>
            <?php endforeach; ?>
        </tbody>
    </table>
<?php endif; ?>

</body>
</html>
