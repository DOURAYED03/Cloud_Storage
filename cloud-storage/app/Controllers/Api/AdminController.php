<?php
namespace App\Controllers\Api;

use App\Controllers\BaseController;

class AdminController extends BaseController
{
    // NOTE: This controller intentionally handles ONLY non-user admin endpoints.
    // User CRUD is moved to `App\Controllers\Api\Admin\UserController`.

    private function sanitizeFolder($folder): array
    {
        $f = is_object($folder) ? (array) $folder : (array) $folder;


        return [
            'id'               => (int) ($f['id'] ?? 0),
            'name'             => (string) ($f['name'] ?? ''),
            'parent_folder_id'  => isset($f['parent_folder_id']) ? (int) $f['parent_folder_id'] : null,
            'owner_id'         => isset($f['owner_id']) ? (int) $f['owner_id'] : null,
            'owner_name'       => $f['owner_name'] ?? null,
            'created_at'       => $f['created_at'] ?? null,
        ];
    }

    public function overview()
    {
        $adminId = (int) session('admin_id');
        $db = \Config\Database::connect();

        // Admin tenant user counts: only own admin + non-admin users created by admin
        $roleCounts = $db->table('users')
            ->select('roles.name AS role_name, COUNT(users.id) AS total')
            ->join('roles', 'roles.id = users.role_id')
            ->where('users.deleted_at', null)
            ->groupStart()
                ->where('users.id', $adminId) // this admin account
                ->orGroupStart()
                    ->where('users.created_by', $adminId)
                    ->whereIn('roles.name', ['employee', 'client'])
                ->groupEnd()
            ->groupEnd()
            ->groupBy('roles.name')
            ->get()
            ->getResultArray();

        $mapped = [
            'admin' => 0,
            'employee' => 0,
            'client' => 0,
        ];

        foreach ($roleCounts as $row) {
            $role = $row['role_name'] ?? '';
            if (isset($mapped[$role])) {
                $mapped[$role] = (int) $row['total'];
            }
        }

        // Tenant counts
        $foldersCount = $db->table('folders')
            ->where('created_by', $adminId)
            ->countAllResults();

        $filesCount = $db->table('files')
            ->join('folders', 'folders.id = files.folder_id')
            ->where('folders.created_by', $adminId)
            ->countAllResults();

        $logsCount = $db->table('activity_logs')
            ->join('users', 'users.id = activity_logs.user_id')
            ->where('users.deleted_at', null)
            ->groupStart()
                ->where('users.id', $adminId)
                ->orGroupStart()
                    ->where('users.created_by', $adminId)
                ->groupEnd()
            ->groupEnd()
            ->countAllResults();

        $recentLogs = $db->table('activity_logs')
            ->select('activity_logs.id, activity_logs.action, activity_logs.target_path, activity_logs.created_at, users.name AS user_name')
            ->join('users', 'users.id = activity_logs.user_id', 'left')
            ->where('users.deleted_at', null)
            ->groupStart()
                ->where('users.id', $adminId)
                ->orGroupStart()
                    ->where('users.created_by', $adminId)
                ->groupEnd()
            ->groupEnd()
            ->orderBy('activity_logs.created_at', 'DESC')
            ->limit(5)
            ->get()
            ->getResultArray();

        $overview = [
            'users' => $mapped,
            'counts' => [
                'folders' => (int) $foldersCount,
                'files'   => (int) $filesCount,
                'logs'    => (int) $logsCount,
            ],
            'recentLogs' => $recentLogs,
        ];

        return $this->response->setJSON($overview);
    }



    public function folders()
    {
        $folders = \Config\Database::connect()
            ->table('folders')
            ->select('folders.id, folders.name, folders.parent_folder_id, folders.owner_id, folders.created_at, users.name AS owner_name')
            ->join('users', 'users.id = folders.owner_id', 'left')
            ->orderBy('folders.created_at', 'DESC')
            ->get()
            ->getResultArray();

        return $this->response->setJSON([
            'folders' => array_map([$this, 'sanitizeFolder'], $folders),
        ]);
    }


    public function storeFolder()
    {

        $rules = [
            'name' => 'required|min_length[1]|max_length[255]',
        ];

        if (! empty($this->request->getPost('parent_folder_id'))) {
            $rules['parent_folder_id'] = 'integer|is_not_unique[folders.id]';
        }

        if (! $this->validate($rules)) {
            return $this->response->setStatusCode(422)->setJSON([
                'message' => 'Please check the form fields.',
                'errors'  => $this->validator->getErrors(),
            ]);
        }

        $folderModel = new \App\Models\FolderModel();
        $folderModel->insert([
            'name'             => $this->request->getPost('name'),
            'parent_folder_id' => $this->request->getPost('parent_folder_id') ?: null,
            'owner_id'         => session()->get('user_id'),
        ]);

        $row = $folderModel->find($folderModel->getInsertID());

        return $this->response->setJSON([
            'success' => true,
            'folder'  => $this->sanitizeFolder($row),
        ]);
    }

    public function updateFolder(int $id)
    {
        $folderModel = new \App\Models\FolderModel();
        $folder = $folderModel->find($id);

        if (! $folder) {
            return $this->response->setStatusCode(404)->setJSON([
                'message' => 'Folder not found.',
            ]);
        }

        $rules = [
            'name' => 'required|min_length[1]|max_length[255]',
        ];

        if (! empty($this->request->getPost('parent_folder_id'))) {
            $rules['parent_folder_id'] = 'integer|is_not_unique[folders.id]';
        }

        if (! $this->validate($rules)) {
            return $this->response->setStatusCode(422)->setJSON([
                'message' => 'Please check the form fields.',
                'errors'  => $this->validator->getErrors(),
            ]);
        }

        $folderModel->update($id, [
            'name'             => $this->request->getPost('name'),
            'parent_folder_id' => $this->request->getPost('parent_folder_id') ?: null,
        ]);

        $updated = $folderModel->find($id);

        return $this->response->setJSON([
            'success' => true,
            'folder'  => $this->sanitizeFolder($updated),
        ]);
    }

    public function deleteFolder(int $id)
    {
        $folderModel = new \App\Models\FolderModel();
        $folder = $folderModel->find($id);

        if (! $folder) {
            return $this->response->setStatusCode(404)->setJSON([
                'message' => 'Folder not found.',
            ]);
        }

        $folderModel->delete($id);

        return $this->response->setJSON(['success' => true]);
    }



    public function logs()
    {
        $adminId = (int) session('admin_id');
        $db = \Config\Database::connect();

        $logs = $db->table('activity_logs')
            ->select('activity_logs.id, activity_logs.action, activity_logs.target_path, activity_logs.file_id, activity_logs.created_at, users.name AS user_name')
            ->join('users', 'users.id = activity_logs.user_id', 'left')
            ->where('users.deleted_at', null)
            // Tenant isolation:
            // - admin sees only their own logs
            // - and logs created by employees created by this admin
            ->groupStart()
                ->where('users.id', $adminId)
                ->orGroupStart()
                    ->where('users.created_by', $adminId)
                ->groupEnd()
            ->groupEnd()
            ->orderBy('activity_logs.created_at', 'DESC')
            ->limit(50)
            ->get()
            ->getResultArray();

        return $this->response->setJSON([
            'logs' => $logs,
        ]);
    }

    public function folderPermissions(int $folderId)
    {
        $folderModel = new \App\Models\FolderModel();
        $folder = $folderModel->find($folderId);

        if (! $folder) {
            return $this->response->setStatusCode(404)->setJSON([
                'message' => 'Folder not found.',
            ]);
        }

        $permModel = new \App\Models\PermissionModel();
        $rows = $permModel->getFolderPermissions($folderId);

        return $this->response->setJSON([
            'permissions' => array_map(static function ($row) {
                $perm = is_array($row) ? $row : (array) $row;

                return [
                    'user_id'      => (int) ($perm['user_id'] ?? 0),
                    'can_view'     => (bool) ($perm['can_view'] ?? false),
                    'can_upload'   => (bool) ($perm['can_upload'] ?? false),
                    'can_download' => (bool) ($perm['can_download'] ?? false),
                ];
            }, $rows),
        ]);
    }

    public function userPermissions(int $userId)
    {
        $userModel = new \App\Models\UserModel();
        $user = $userModel->find($userId);

        if (! $user) {
            return $this->response->setStatusCode(404)->setJSON([
                'message' => 'User not found.',
            ]);
        }

        $permModel = new \App\Models\PermissionModel();
        $rows = $permModel->getUserPermissions($userId);

        return $this->response->setJSON([
            'permissions' => array_map(static function ($row) {
                $perm = is_array($row) ? $row : (array) $row;

                return [
                    'folder_id'    => (int) ($perm['folder_id'] ?? 0),
                    'folder_name'  => (string) ($perm['folder_name'] ?? ''),
                    'can_view'     => (bool) ($perm['can_view'] ?? false),
                    'can_upload'   => (bool) ($perm['can_upload'] ?? false),
                    'can_download' => (bool) ($perm['can_download'] ?? false),
                ];
            }, $rows),
        ]);
    }

    public function saveFolderPermissions(int $folderId)
    {
        $folderModel = new \App\Models\FolderModel();
        $folder = $folderModel->find($folderId);

        if (! $folder) {
            return $this->response->setStatusCode(404)->setJSON([
                'message' => 'Folder not found.',
            ]);
        }

        $body = $this->request->getJSON(true) ?? [];
        $entries = $body['permissions'] ?? null;

        if (! is_array($entries)) {
            return $this->response->setStatusCode(422)->setJSON([
                'message' => 'Invalid permissions payload.',
            ]);
        }

        foreach ($entries as $entry) {
            if (! is_array($entry)) {
                continue;
            }

            $userId = (int) ($entry['user_id'] ?? 0);
            if ($userId <= 0) {
                continue;
            }

            $this->upsertPermission(
                $userId,
                $folderId,
                ! empty($entry['can_view']),
                ! empty($entry['can_upload']),
                ! empty($entry['can_download']),
            );
        }

        return $this->response->setJSON(['success' => true]);
    }

    public function saveUserPermissions(int $userId)
    {
        // Ownership validation to prevent cross-tenant permission writes.
        // Only allow if the target user is either the admin themself
        // or a non-admin user created by the current admin.
        $adminId = (int) session('admin_id');
        $userModel = new \App\Models\UserModel();
        $user = $userModel->find($userId);

        if (! $user) {
            return $this->response->setStatusCode(404)->setJSON([
                'message' => 'User not found.',
            ]);
        }

        // Resolve role name for ownership check
        $roleRow = \Config\Database::connect()
            ->table('roles')
            ->select('roles.name')
            ->join('users', 'users.role_id = roles.id')
            ->where('users.id', (int) $userId)
            ->get()
            ->getRowArray();

        $roleName = (string) ($roleRow['name'] ?? '');
        $isOwnAdmin = ((int) $userId === $adminId);
        $isOwnedTenantUser = ((int) ($user->created_by ?? 0) === $adminId && in_array($roleName, ['employee', 'client'], true));

        if (! $isOwnAdmin && ! $isOwnedTenantUser) {
            return $this->response->setStatusCode(403)->setJSON([
                'message' => 'Forbidden: tenant mismatch',
            ]);
        }

        $body = $this->request->getJSON(true) ?? [];
        $entries = $body['permissions'] ?? null;

        if (! is_array($entries)) {
            return $this->response->setStatusCode(422)->setJSON([
                'message' => 'Invalid permissions payload.',
            ]);
        }

        foreach ($entries as $entry) {
            if (! is_array($entry)) {
                continue;
            }

            $folderId = (int) ($entry['folder_id'] ?? 0);
            if ($folderId <= 0) {
                continue;
            }

            $this->upsertPermission(
                $userId,
                $folderId,
                ! empty($entry['can_view']),
                ! empty($entry['can_upload']),
                ! empty($entry['can_download']),
            );
        }

        return $this->response->setJSON(['success' => true]);
    }

    private function upsertPermission(int $userId, int $folderId, bool $canView, bool $canUpload, bool $canDownload): void
    {
        $permModel = new \App\Models\PermissionModel();
        $existing = $permModel->getPermission($userId, $folderId);

        if (! $canView && ! $canUpload && ! $canDownload) {
            if ($existing) {
                $permModel->delete($existing->id);
            }

            return;
        }

        $payload = [
            'user_id'      => $userId,
            'folder_id'    => $folderId,
            'can_view'     => $canView ? 1 : 0,
            'can_upload'   => $canUpload ? 1 : 0,
            'can_download' => $canDownload ? 1 : 0,
        ];

        if ($existing) {
            $permModel->update($existing->id, $payload);
        } else {
            $permModel->insert($payload);
        }
    }
}
