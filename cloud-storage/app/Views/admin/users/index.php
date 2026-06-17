<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Manage Users</title>
</head>
<body>

<h1>Users</h1>
<a href="<?= base_url('admin/users/create') ?>">+ Add New User</a>

<?php if (session()->getFlashdata('success')): ?>
    <p style="color:green"><?= session()->getFlashdata('success') ?></p>
<?php endif; ?>

<?= csrf_field() ?>

<?php if (session()->getFlashdata('error')): ?>
    <p style="color:red"><?= esc(session()->getFlashdata('error')) ?></p>
<?php endif; ?>

<table border="1" cellpadding="8">
    <thead>
        <tr>
            <th>ID</th>
            <th>Name</th>
            <th>Email</th>
            <th>Role</th>
            <th>Created</th>
            <th>Actions</th>
        </tr>
    </thead>
    <tbody>
        <?php foreach ($users as $user): ?>
        <tr>
            <td><?= esc($user->id) ?></td>
            <td><?= esc($user->name) ?></td>
            <td><?= esc($user->email) ?></td>
            <td><?= esc($user->role_name) ?></td>
            <td><?= esc($user->created_at) ?></td>
            <td>
                <a href="<?= base_url('admin/users/edit/' . $user->id) ?>">Edit</a>
                |
                <form action="<?= base_url('admin/users/delete/' . $user->id) ?>" method="post" style="display:inline">
                    <?= csrf_field() ?>
                    <button type="submit" onclick="return confirm('Delete this user?')">Delete</button>
                </form>
            </td>
        </tr>
        <?php endforeach; ?>
    </tbody>
</table>

<?= csrf_field() ?>

</body>
</html>
