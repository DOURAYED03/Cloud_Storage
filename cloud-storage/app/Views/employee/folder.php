<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title><?= esc($folder->name) ?></title>
</head>
<body>

<h1><?= esc($folder->name) ?></h1>
<a href="<?= base_url('employee/dashboard') ?>">← Back to Dashboard</a>
<a href="<?= base_url('logout') ?>">Logout</a>

<?php if (session()->getFlashdata('success')): ?>
    <p style="color:green"><?= session()->getFlashdata('success') ?></p>
<?php endif; ?>

<?php if (session()->getFlashdata('error')): ?>
    <p style="color:red"><?= session()->getFlashdata('error') ?></p>
<?php endif; ?>

<!-- Upload form (only if employee has upload permission) -->
<?php if ($can_upload): ?>
    <h2>Upload File</h2>
    <form action="<?= base_url('employee/upload/' . $folder->id) ?>" method="post" enctype="multipart/form-data">
        <?= csrf_field() ?>
        <input type="file" name="file" required>
        <button type="submit">Upload</button>
    </form>
<?php endif; ?>

<!-- Files list -->
<h2>Files</h2>
<?php if (empty($files)): ?>
    <p>No files in this folder.</p>
<?php else: ?>
    <table border="1" cellpadding="8">
        <thead>
            <tr>
                <th>Filename</th>
                <th>Size</th>
                <th>Uploaded</th>
                <?php if ($can_download): ?>
                    <th>Download</th>
                <?php endif; ?>
            </tr>
        </thead>
        <tbody>
            <?php foreach ($files as $file): ?>
            <tr>
                <td><?= esc($file->filename) ?></td>
                <td><?= number_format($file->size / 1024, 2) ?> KB</td>
                <td><?= esc($file->created_at) ?></td>
                <?php if ($can_download): ?>
                    <td>
                        <a href="<?= base_url('employee/download/' . $file->id) ?>">Download</a>
                    </td>
                <?php endif; ?>
            </tr>
            <?php endforeach; ?>
        </tbody>
    </table>
<?php endif; ?>

</body>
</html>