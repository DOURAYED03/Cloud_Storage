<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Upload File</title>
</head>
<body>

<h1>Upload File to: <?= esc($folder->name) ?></h1>

<?php if (session()->getFlashdata('error')): ?>
    <p style="color:red"><?= session()->getFlashdata('error') ?></p>
<?php endif; ?>

<?php if (session()->getFlashdata('errors')): ?>
    <ul style="color:red">
        <?php foreach (session()->getFlashdata('errors') as $err): ?>
            <li><?= esc($err) ?></li>
        <?php endforeach; ?>
    </ul>
<?php endif; ?>

<form action="<?= base_url('admin/files/upload/' . $folder->id) ?>" method="post" enctype="multipart/form-data">

    <div>
        <label>Choose File</label><br>
        <input type="file" name="file" required>
    </div>

    <br>
    <button type="submit">Upload</button>
    <a href="<?= base_url('admin/folders/show/' . $folder->id) ?>">← Cancel</a>
</form>

</body>
</html>