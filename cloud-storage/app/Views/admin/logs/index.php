<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= esc($pageTitle ?? 'Activity Logs') ?> — Cloud Storage</title>
    <style>
        body {
            font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
            background: linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%);
            color: #e2e8f0;
            padding: 40px;
            min-height: 100vh;
            margin: 0;
        }
        .container {
            max-width: 1100px;
            margin: 0 auto;
            background: rgba(30, 41, 59, 0.85);
            backdrop-filter: blur(16px);
            padding: 30px 40px;
            border-radius: 16px;
            border: 1px solid rgba(148, 163, 184, 0.12);
            box-shadow: 0 24px 64px rgba(0, 0, 0, 0.45);
        }
        h1 { margin-top: 0; font-size: 1.8rem; }
        
        .filters {
            display: flex;
            gap: 15px;
            margin-bottom: 25px;
            align-items: center;
        }
        select, input {
            padding: 10px 14px;
            border-radius: 8px;
            border: 1px solid rgba(148, 163, 184, 0.2);
            background: rgba(15, 23, 42, 0.6);
            color: #f1f5f9;
            font-size: 0.95rem;
            outline: none;
        }
        select:focus, input:focus { border-color: #6366f1; }
        
        .btn {
            padding: 10px 20px;
            background: #6366f1;
            color: white;
            border: none;
            border-radius: 8px;
            cursor: pointer;
            font-weight: 600;
            text-decoration: none;
        }
        .btn:hover { background: #4f46e5; }
        .btn-clear { background: #475569; }
        .btn-clear:hover { background: #334155; }

        table {
            width: 100%;
            border-collapse: collapse;
            font-size: 0.95rem;
        }
        th, td {
            text-align: left;
            padding: 14px;
            border-bottom: 1px solid rgba(148, 163, 184, 0.1);
        }
        th { color: #94a3b8; text-transform: uppercase; font-size: 0.8rem; letter-spacing: 0.05em; }
        
        .file-meta { color: #94a3b8; font-size: 0.85rem; display: block; margin-top: 2px; }

        /* CI4 Pagination Styles */
        .pagination {
            display: flex;
            list-style: none;
            padding: 0;
            margin: 25px 0 0;
            gap: 8px;
        }
        .pagination li a {
            padding: 8px 14px;
            background: rgba(15, 23, 42, 0.6);
            color: #cbd5e1;
            text-decoration: none;
            border-radius: 6px;
            border: 1px solid rgba(148, 163, 184, 0.2);
        }
        .pagination li.active a {
            background: #6366f1;
            color: white;
            border-color: #6366f1;
        }
        .pagination li a:hover { border-color: #6366f1; }
    </style>
</head>
<body>

<div class="container">
    <h1>Activity Logs</h1>

    <form class="filters" method="get" action="<?= site_url('admin/logs') ?>">
        <select name="user_id">
            <option value="">All Users</option>
     <?php foreach ($users as $u): ?>
    <option value="<?= $u->id ?>" <?= (isset($_GET['user_id']) && $_GET['user_id'] == $u->id) ? 'selected' : '' ?>>
        <?= esc($u->name) ?>
    </option>
<?php endforeach; ?>
        </select>

        <input type="date" name="start_date" value="<?= esc($_GET['start_date'] ?? '') ?>" title="Start Date">
        <input type="date" name="end_date" value="<?= esc($_GET['end_date'] ?? '') ?>" title="End Date">
        
        <button type="submit" class="btn">Filter</button>
        <a href="<?= site_url('admin/logs') ?>" class="btn btn-clear">Clear</a>
    </form>

    <table>
        <thead>
            <tr>
                <th>Date</th>
                <th>User Name</th>
                <th>Action</th>
                <th>File / Target Path</th>
                <th>IP Address</th>
            </tr>
        </thead>
        <tbody>
            <?php if (empty($logs)): ?>
                <tr>
                    <td colspan="5" style="text-align: center; color: #94a3b8;">No activity logs found.</td>
                </tr>
            <?php else: ?>
               <?php foreach ($logs as $log): ?>
    <tr>
        <td><?= esc($log->created_at) ?></td>
        <td><?= esc($log->user_name ?? 'System') ?></td>
        <td>
            <span style="background: rgba(99,102,241,0.2); color:#818cf8; padding:4px 8px; border-radius:4px; font-size:0.8rem;">
                <?= esc(strtoupper($log->action)) ?>
            </span>
        </td>
        <td>
            <?php if ($log->target_path): ?>
                <?= esc($log->target_path) ?>
            <?php else: ?>
                <span style="color:#64748b;">—</span>
            <?php endif; ?>
        </td>
        <td><?= esc($log->ip_address ?? '—') ?></td>
    </tr>
<?php endforeach; ?>
            <?php endif; ?>
        </tbody>
    </table>

    <?php if ($pager): ?>
        <?= $pager->links() ?>
    <?php endif; ?>
</div>

</body>
</html>
