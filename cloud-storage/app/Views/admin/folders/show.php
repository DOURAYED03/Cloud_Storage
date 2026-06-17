<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title><?= esc($pageTitle) ?> — Folders</title>
</head>
<body>

<h1><?= esc($folder->name) ?></h1>

<!-- Breadcrumb -->
<nav>
    <a href="<?= base_url('admin/folders') ?>">Root</a>
    <?php foreach ($breadcrumb as $crumb): ?>
        &rsaquo; <a href="<?= base_url('admin/folders/show/' . $crumb['id']) ?>">
            <?= esc($crumb['name']) ?>
        </a>
    <?php endforeach; ?>
</nav>

<?php if (session()->getFlashdata('success')): ?>
    <p style="color:green"><?= session()->getFlashdata('success') ?></p>
<?php endif; ?>

<?php if (session()->getFlashdata('error')): ?>
    <p style="color:red"><?= session()->getFlashdata('error') ?></p>
<?php endif; ?>

<!-- Create subfolder -->
<a href="<?= base_url('admin/folders/create?parent=' . $folder->id) ?>">+ New Subfolder</a>
&nbsp;|&nbsp;
<a href="<?= base_url('admin/files/upload/' . $folder->id) ?>">+ Upload File</a>

<!-- Subfolders -->
<h2>Subfolders</h2>
<?php if (empty($subfolders)): ?>
    <p>No subfolders.</p>
<?php else: ?>
    <ul>
        <?php foreach ($subfolders as $sub): ?>
            <li>
                <a href="<?= base_url('admin/folders/show/' . $sub->id) ?>">
                    📁 <?= esc($sub->name) ?>
                </a>
                &nbsp;
                <form action="<?= base_url('admin/folders/delete/' . $sub->id) ?>" method="post" style="display:inline">
                    <?= csrf_field() ?>
                    <button type="submit" onclick="return confirm('Delete this folder?')">Delete</button>
                </form>
            </li>
        <?php endforeach; ?>
    </ul>
<?php endif; ?>

<!-- Files -->
<h2>Files</h2>
<?php if (empty($files ?? [])): ?>
    <p>No files in this folder.</p>
<?php else: ?>
    <table border="1" cellpadding="8">
        <thead>
            <tr>
                <th>Name</th>
                <th>Size</th>
                <th>Uploaded</th>
                <th>Actions</th>
            </tr>
        </thead>
        <tbody>
            <?php foreach ($files as $file): ?>
            <tr>
                <td><?= esc($file->filename) ?></td>
                <td><?= number_format($file->size / 1024, 2) ?> KB</td>
                <td><?= esc($file->created_at) ?></td>
                <td>
                    <a href="<?= base_url('admin/files/download/' . $file->id) ?>">Download</a>
                </td>
            </tr>
            <?php endforeach; ?>
        </tbody>
    </table>
<?php endif; ?>

<br>
<a href="<?= base_url('admin/folders') ?>">← Back to folders</a>

</body>
</html>