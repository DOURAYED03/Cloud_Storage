<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title><?= esc($folder->name) ?></title>
</head>
<body>

<h1><?= esc($folder->name) ?></h1>
<a href="<?= base_url('client/portal') ?>">← Back to Portal</a>
<a href="<?= base_url('logout') ?>">Logout</a>

<?php if (session()->getFlashdata('error')): ?>
    <p style="color:red"><?= session()->getFlashdata('error') ?></p>
<?php endif; ?>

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
                        <a href="<?= base_url('client/download/' . $file->id) ?>">Download</a>
                    </td>
                <?php endif; ?>
            </tr>
            <?php endforeach; ?>
        </tbody>
    </table>
<?php endif; ?>

</body>
</html>