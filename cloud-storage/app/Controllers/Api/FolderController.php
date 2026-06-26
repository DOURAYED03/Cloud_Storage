<?php

namespace App\Controllers\Api;

use App\Models\FileModel;
use App\Models\FolderModel;
use App\Models\PermissionModel;

class FolderController extends BaseApiController
{
    // --- ADMIN METHODS ---

    public function adminIndex()
    {
        if (session()->get('user_role') !== 'admin') {
            return $this->respondError('Forbidden', 403);
        }

        $folderModel = new FolderModel();
        $folders     = $folderModel->getFoldersWithCounts();
        $ownerIds    = [];

        foreach ($folders as $folder) {
            if (! empty($folder->owner_id)) {
                $ownerIds[] = (int) $folder->owner_id;
            }
        }

        $owners = [];
        if (! empty($ownerIds)) {
            $ownerRows = \Config\Database::connect()
                ->table('users')
                ->select('users.id, users.name, roles.name AS role_name')
                ->join('roles', 'roles.id = users.role_id', 'left')
                ->whereIn('users.id', array_values(array_unique($ownerIds)))
                ->get()
                ->getResultArray();

            foreach ($ownerRows as $owner) {
                $owners[(int) $owner['id']] = [
                    'name'       => $owner['name'] ?? null,
                    'role_name'  => $owner['role_name'] ?? null,
                ];
            }
        }

        $data = [];
        foreach ($folders as $folder) {
            $ownerId = (int) ($folder->owner_id ?? 0);
            $owner   = $owners[$ownerId] ?? null;

            $data[] = [
                'id'               => (int) $folder->id,
                'name'             => $folder->name,
                'parent_folder_id' => $folder->parent_folder_id ? (int) $folder->parent_folder_id : null,
                'owner_id'         => $ownerId ?: null,
                'owner_name'       => $owner['name'] ?? null,
                'owner_role'       => $owner['role_name'] ?? null,
                'created_at'       => $folder->created_at,
                'file_count'       => (int) ($folder->file_count ?? 0),
                'total_size'       => (int) ($folder->total_size ?? 0),
            ];
        }

        return $this->respondSuccess($data);
    }

    // --- CLIENT-FOLDERS (Admin UI) ---

    public function adminClientFolders(int $clientUserId)
    {
        if (session()->get('user_role') !== 'admin') {
            return $this->respondError('Forbidden', 403);
        }

        $folderModel = new FolderModel();
        $folders     = $folderModel->getFoldersWithCounts();

        $data = [];
        foreach ($folders as $folder) {
            if ((int) ($folder->owner_id ?? 0) !== $clientUserId) {
                continue;
            }

            $data[] = [
                'id'               => (int) $folder->id,
                'name'             => $folder->name,
                'parent_folder_id' => $folder->parent_folder_id ? (int) $folder->parent_folder_id : null,
                'owner_id'         => (int) ($folder->owner_id ?? 0),
                'owner_name'       => null,
                'owner_role'       => 'client',
                'created_at'       => $folder->created_at,
                'file_count'       => (int) ($folder->file_count ?? 0),
                'total_size'       => (int) ($folder->total_size ?? 0),
            ];
        }

        return $this->respondSuccess($data);
    }

    public function adminStore()
    {
        if (session()->get('user_role') !== 'admin') {
            return $this->respondError('Forbidden', 403);
        }

        $payload = $this->request->getJSON();
        if (! $payload || empty($payload->name)) {
            return $this->respondError('Name is required', 400);
        }

        $folderModel = new FolderModel();
        $data         = [
            'name'             => $payload->name,
            'parent_folder_id' => isset($payload->parent_folder_id) ? $payload->parent_folder_id : null,
            'owner_id'         => session()->get('user_id'),
        ];

        $folderModel->insert($data);
        $newId = $folderModel->getInsertID();

        return $this->respondSuccess([
            'id'   => $newId,
            'name' => $payload->name,
        ]);
    }

    public function adminDestroy(int $id)
    {
        if (session()->get('user_role') !== 'admin') {
            return $this->respondError('Forbidden', 403);
        }

        $folderModel = new FolderModel();
        $folder      = $folderModel->find($id);

        if (! $folder) {
            return $this->respondError('Folder not found', 404);
        }

        if (empty($folder->parent_folder_id)) {
            return $this->respondError('Root folders cannot be deleted', 400);
        }

        $subfolders = $folderModel->where('parent_folder_id', $id)->countAllResults();
        if ($subfolders > 0) {
            return $this->respondError('Cannot delete folder because it contains subfolders', 400);
        }

        $fileModel = new FileModel();
        $files     = $fileModel->where('folder_id', $id)->countAllResults();
        if ($files > 0) {
            return $this->respondError('Cannot delete folder because it contains files', 400);
        }

        $db = \Config\Database::connect();
        $db->table('folders')->where('id', $id)->delete();

        return $this->respondSuccess(null, 'Folder deleted');
    }

    public function adminFiles(int $folderId)
    {
        if (session()->get('user_role') !== 'admin') {
            return $this->respondError('Forbidden', 403);
        }

        $folderModel = new FolderModel();
        $folder      = $folderModel->find($folderId);

        if (! $folder) {
            return $this->respondError('Folder not found', 404);
        }

        $fileModel = new FileModel();
        $files     = $fileModel->where('folder_id', $folderId)->findAll();

        $data = [];
        foreach ($files as $file) {
            $data[] = [
                'id'         => (int) $file->id,
                'filename'   => $file->filename,
                'size'       => (int) $file->size,
                'type'       => $file->type,
                'created_at' => $file->created_at,
            ];
        }

        return $this->respondSuccess($data);
    }

    // --- EMPLOYEE METHODS ---

    public function employeeIndex()
    {
        $userId = session()->get('user_id');

        if (! $userId) {
            return $this->respondError('Unauthenticated', 401);
        }

        $permissionModel = new PermissionModel();
        $permissions      = $permissionModel->where('user_id', $userId)
            ->where('can_view', 1)
            ->findAll();

        if (empty($permissions)) {
            return $this->respondSuccess([]);
        }

        $folderIds = array_map(static fn ($p) => (int) $p->folder_id, $permissions);

        $folderModel = new FolderModel();
        $folders     = $folderModel->getFoldersWithCounts($folderIds);

        $foldersById = [];
        foreach ($folders as $folder) {
            $foldersById[(int) $folder->id] = $folder;
        }

        $data = [];
        foreach ($permissions as $perm) {
            $folder = $foldersById[(int) $perm->folder_id] ?? null;
            if ($folder) {
                $data[] = [
                    'id'               => (int) $folder->id,
                    'name'             => $folder->name,
                    'parent_folder_id' => $folder->parent_folder_id ? (int) $folder->parent_folder_id : null,
                    'can_view'         => (bool) $perm->can_view,
                    'can_upload'       => (bool) $perm->can_upload,
                    'can_download'     => (bool) $perm->can_download,
                    'file_count'       => (int) ($folder->file_count ?? 0),
                    'total_size'       => (int) ($folder->total_size ?? 0),
                ];
            }
        }

        return $this->respondSuccess($data);
    }

    public function employeeFiles(int $folderId)
    {
        $userId = session()->get('user_id');

        if (! $userId) {
            return $this->respondError('Unauthenticated', 401);
        }

        $permissionModel = new PermissionModel();
        $perm             = $permissionModel->getPermission($userId, $folderId);
        $canView          = is_array($perm) ? ($perm['can_view'] ?? false) : ($perm->can_view ?? false);
        $canDownload      = is_array($perm) ? ($perm['can_download'] ?? false) : ($perm->can_download ?? false);

        if (empty($perm) || ! $canView) {
            return $this->respondError('Access denied', 403);
        }

        $fileModel = new FileModel();
        $files     = $fileModel->where('folder_id', $folderId)->findAll();

        $data = [];
        foreach ($files as $file) {
            $data[] = [
                'id'           => (int) $file->id,
                'filename'     => $file->filename,
                'size'         => (int) $file->size,
                'type'         => $file->type,
                'created_at'   => $file->created_at,
                'can_download' => (bool) $canDownload,
            ];
        }

        return $this->respondSuccess($data);
    }

    public function employeeStore()
    {
        $userId = session()->get('user_id');

        if (! $userId) {
            return $this->respondError('Unauthenticated', 401);
        }

        $payload = $this->request->getJSON();

        if (! $payload || empty($payload->name)) {
            return $this->respondError('Name is required', 400);
        }

        if (! isset($payload->parent_folder_id)) {
            return $this->respondError('Parent folder id is required', 400);
        }

        if ($payload->parent_folder_id === null) {
            return $this->respondError('Cannot create root folders', 400);
        }

        $parentFolderId = (int) $payload->parent_folder_id;
        if ($parentFolderId <= 0) {
            return $this->respondError('Parent folder id is required', 400);
        }

        $folderModel = new FolderModel();
        $parent      = $folderModel->find($parentFolderId);
        if (! $parent) {
            return $this->respondError('Parent folder not found', 404);
        }

        $permissionModel = new PermissionModel();
        $perm             = $permissionModel->getPermission($userId, $parentFolderId);
        $canUpload        = is_array($perm) ? ($perm['can_upload'] ?? false) : ($perm->can_upload ?? false);

        if (empty($perm) || ! $canUpload) {
            return $this->respondError('You do not have permission to create folders here', 403);
        }

        $folderModel->insert([
            'name'               => trim($payload->name),
            'parent_folder_id'  => $parentFolderId,
            'owner_id'          => $userId,
        ]);

        $newFolderId = (int) $folderModel->getInsertID();

        $permissionModel->insert([
            'user_id'      => $userId,
            'folder_id'    => $newFolderId,
            'can_view'     => 1,
            'can_upload'   => 1,
            'can_download' => 1,
        ]);

        return $this->respondSuccess([
            'id'                => $newFolderId,
            'name'              => trim($payload->name),
            'parent_folder_id' => $parentFolderId,
        ]);
    }
}

