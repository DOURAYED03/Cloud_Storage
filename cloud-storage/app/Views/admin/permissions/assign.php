<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Assign Permission</title>
</head>
<body>

<h1>Assign Permission for: <?= esc($user->name) ?></h1>

<?php if (session()->getFlashdata('error')): ?>
    <p style="color:red"><?= session()->getFlashdata('error') ?></p>
<?php endif; ?>

<form action="<?= base_url('admin/permissions/' . $user->id . '/save') ?>" method="post">
    <?= csrf_field() ?>

    <div>
        <label>Folder</label><br>
        <select name="folder_id" required>
            <option value="">-- Select Folder --</option>
            <?php foreach ($folders as $folder): ?>
                <option value="<?= $folder->id ?>"
                    <?= (isset($existing) && $existing->folder_id == $folder->id) ? 'selected' : '' ?>>
                    <?= esc($folder->name) ?>
                </option>
            <?php endforeach; ?>
        </select>
    </div>

    <br>

    <div>
        <label>
            <input type="checkbox" name="can_view" value="1"
                <?= (isset($existing) && $existing->can_view) ? 'checked' : '' ?>>
            Can View
        </label>
    </div>

    <div>
        <label>
            <input type="checkbox" name="can_upload" value="1"
                <?= (isset($existing) && $existing->can_upload) ? 'checked' : '' ?>>
            Can Upload
        </label>
    </div>

    <div>
        <label>
            <input type="checkbox" name="can_download" value="1"
                <?= (isset($existing) && $existing->can_download) ? 'checked' : '' ?>>
            Can Download
        </label>
    </div>

    <br>
    <button type="submit">Save Permission</button>
    <a href="<?= base_url('admin/permissions/' . $user->id) ?>">← Cancel</a>
</form>

</body>
</html>