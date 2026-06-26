<?php

namespace App\Controllers\Api;

use App\Models\FolderModel;
use App\Models\FileModel;
use App\Models\PermissionModel;

class ClientController extends BaseApiController
{
    /**
     * Return folders visible to the client user.
     */
    public function index()
    {
        // Ensure authenticated client
        if (session()->get('user_role') !== 'client') {
            return $this->respondError('Forbidden', 403);
        }

        $userId = session()->get('user_id');
        $folderModel = new FolderModel();
        // Assuming client can view folders they own or assigned via permissions
        // Gather folders the client can view (owned + permission based)
        $folderIds = [];
        // Owned folders
        $owned = $folderModel->where('owner_id', $userId)->findAll();
        foreach ($owned as $f) {
            $folderIds[] = $f->id;
        }
        // Permission‑based folders
        $permModel = new \App\Models\PermissionModel();
        $perms = $permModel->where('user_id', $userId)->where('can_view', 1)->findAll();
        foreach ($perms as $p) {
            $folderIds[] = $p->folder_id;
        }
        // Remove duplicates
        $folderIds = array_unique($folderIds);
        // Fetch folders.
        // FolderModel is tenant-scoped (TenantModel::applyTenantFilter uses created_by).
        // For client/employee dashboards we must not re-scope by created_by, only by the
        // explicit set of allowed folder IDs.
        $folders = [];
        if ($folderIds) {
            // Query raw builder with no tenant filter.
            $builder = $folderModel->builder();
            $builder->whereIn('folders.id', $folderIds);
            $folders = $builder->get()->getResult();
        }

        return $this->respondSuccess($folders);


    }

    /**
     * Return files for a specific folder visible to the client.
     */
    public function files(int $folderId)
    {
        if (session()->get('user_role') !== 'client') {
            return $this->respondError('Forbidden', 403);
        }

        $userId = session()->get('user_id');
        $folderModel = new FolderModel();
        $folder = $folderModel->where('id', $folderId)->first();
        if (! $folder) {
            return $this->respondError('Folder not found', 404);
        }

        // Verify permission (can_view) via PermissionModel
        $permModel = new \App\Models\PermissionModel();
        $perm = $permModel->getPermission($userId, $folderId);
        $hasPermission = false;
        if ($perm) {
            $hasPermission = is_object($perm)
                ? (! empty($perm->can_view))
                : (! empty($perm['can_view']));
        }
        // Also allow if the client owns the folder
        if (! $hasPermission && $folder->owner_id == $userId) {
            $hasPermission = true;
        }
        if (! $hasPermission) {
            return $this->respondError('Access denied', 403);
        }

        $fileModel = new FileModel();
        $files = $fileModel->where('folder_id', $folderId)->findAll();
        return $this->respondSuccess($files);
    }
}
?>
