<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Create User — Cloud Storage</title>
</head>
<body>

<h1>Create User</h1>

<?php if (session()->getFlashdata('success')): ?>
    <p style="color: #4ade80;"><?= esc(session()->getFlashdata('success')) ?></p>
<?php endif; ?>

<?php if (session()->getFlashdata('error')): ?>
    <p style="color: #f87171;"><?= esc(session()->getFlashdata('error')) ?></p>
<?php endif; ?>

<?php if (! empty(session()->getFlashdata('errors'))): ?>
    <ul style="color:#f87171;">
        <?php foreach (session()->getFlashdata('errors') as $err): ?>
            <li><?= esc($err) ?></li>
        <?php endforeach; ?>
    </ul>
<?php endif; ?>

<form action="<?= base_url('admin/users/store') ?>" method="post">
    <?= csrf_field() ?>

    <div>
        <label>Name</label>
        <input type="text" name="name" value="<?= esc(old('name')) ?>" required>
    </div>

    <div>
        <label>Email</label>
        <input type="email" name="email" value="<?= esc(old('email')) ?>" required>
    </div>

    <div>
        <label>Password</label>
        <input type="password" name="password" required minlength="8">
    </div>

    <div>
        <label>Role</label>
        <select name="role_id" required>
            <option value="">Select role</option>
            <?php foreach ($roles as $role): ?>
                <option value="<?= esc($role->id) ?>" <?= old('role_id') == $role->id ? 'selected' : '' ?>>
                    <?= esc($role->name) ?>
                </option>
            <?php endforeach; ?>
        </select>
    </div>

    <button type="submit">Create</button>
</form>

<p><a href="<?= base_url('admin/users') ?>">Back to users</a></p>

</body>
</html>

