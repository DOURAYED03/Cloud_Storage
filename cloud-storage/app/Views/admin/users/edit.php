<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Edit User — Cloud Storage</title>
</head>
<body>

<h1>Edit User</h1>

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

<?php if (! isset($user)): ?>
    <p>User not found.</p>
<?php else: ?>

    <form action="<?= base_url('admin/users/update/' . $user->id) ?>" method="post">
        <?= csrf_field() ?>

        <div>
            <label>Name</label>
            <input type="text" name="name" value="<?= esc(old('name', $user->name)) ?>" required>
        </div>

        <div>
            <label>Email</label>
            <input type="email" name="email" value="<?= esc(old('email', $user->email)) ?>" required>
        </div>

        <div>
            <label>Role</label>
            <select name="role_id" required>
                <option value="">Select role</option>
                <?php if (isset($roles) && is_iterable($roles)): ?>
                    <?php foreach ($roles as $role): ?>
                        <option value="<?= esc($role->id) ?>" <?= (string)old('role_id', $user->role_id) === (string)$role->id ? 'selected' : '' ?>>
                            <?= esc($role->name) ?>
                        </option>
                    <?php endforeach; ?>
                <?php endif; ?>
            </select>
        </div>

        <div>
            <label>New Password (optional)</label>
            <input type="password" name="password" minlength="8" placeholder="Leave blank to keep current password">
        </div>

        <button type="submit">Save</button>
    </form>

<?php endif; ?>

<p><a href="<?= base_url('admin/users') ?>">Back to users</a></p>

</body>
</html>

