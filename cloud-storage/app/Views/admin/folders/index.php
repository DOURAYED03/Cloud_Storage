<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Folders — Cloud Storage</title>
</head>
<body>

<h1>Folders</h1>

<?php if (session()->getFlashdata('success')): ?>
  <p style="color: #4ade80;"><?= esc(session()->getFlashdata('success')) ?></p>
<?php endif; ?>

<?php if (session()->getFlashdata('error')): ?>
  <p style="color: #f87171;"><?= esc(session()->getFlashdata('error')) ?></p>
<?php endif; ?>

<p><a href="<?= base_url('admin/folders/create') ?>">+ Create Folder</a></p>

<?php if (empty($folders)): ?>
  <p>No folders found.</p>
<?php else: ?>
  <ul>
    <?php foreach ($folders as $folder): ?>
      <li>
        <a href="<?= base_url('admin/folders/show/' . $folder->id) ?>"><?= esc($folder->name) ?></a>
      </li>
    <?php endforeach; ?>
  </ul>
<?php endif; ?>

</body>
</html>

