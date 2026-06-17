<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Create Folder — Cloud Storage</title>
</head>
<body>

<h1>Create Folder</h1>

<?php if (session()->getFlashdata('success')): ?>
  <p style="color:#4ade80;"> <?= esc(session()->getFlashdata('success')) ?> </p>
<?php endif; ?>

<?php if (session()->getFlashdata('error')): ?>
  <p style="color:#f87171;"> <?= esc(session()->getFlashdata('error')) ?> </p>
<?php endif; ?>

<?php if (! empty(session()->getFlashdata('errors'))): ?>
  <ul style="color:#f87171;">
    <?php foreach (session()->getFlashdata('errors') as $err): ?>
      <li><?= esc($err) ?></li>
    <?php endforeach; ?>
  </ul>
<?php endif; ?>

<form action="<?= base_url('admin/folders/store') ?>" method="post">
  <?= csrf_field() ?>

  <div>
    <label>Folder name</label>
    <input type="text" name="name" value="<?= esc(old('name')) ?>" required>
  </div>

  <div>
    <label>Parent Folder (optional)</label>
    <select name="parent_folder_id">
      <option value="">— Root —</option>
      <?php if (isset($folders) && is_iterable($folders)): ?>
        <?php foreach ($folders as $f): ?>
          <option value="<?= esc($f->id) ?>" <?= (string)old('parent_folder_id', $parentId ?? '') === (string)$f->id ? 'selected' : '' ?> >
            <?= esc($f->name) ?>
          </option>
        <?php endforeach; ?>
      <?php endif; ?>
    </select>
  </div>

  <button type="submit">Create</button>
</form>

<p><a href="<?= base_url('admin/folders') ?>">Back to folders</a></p>

</body>
</html>

