<?php
// c:/xampp/htdocs/drive-test/ensit-project/cloud-storage/app/Controllers/Api/ClientController.php

namespace App\Controllers\Api;

use App\Models\FileModel;
use App\Models\FolderModel;
use App\Models\PermissionModel;

/**
 * Client‑only API
 * Accessible only when session('user_role') === 'client'
 */
class ClientController extends BaseApiController
{
    /** GET /client/folders */
    public function index()
    {
        $userId = session()->get('user_id');
        if (!$userId || session()->get('user_role') !== 'client') {
            return $this->respondError('Forbidden', 403);
        }

        // Re‑use employee permission logic – shared folders for this client
        $permModel   = new PermissionModel();
        $permissions = $permModel->where('user_id', $userId)
                                 ->where('can_view', 1)
                                 ->findAll();

        if (empty($permissions)) {
            return $this->respondSuccess([]);
        }

        $folderIds = array_map(fn($p) => (int)$p->folder_id, $permissions);
        $folderModel = new FolderModel();
        $folders = $folderModel->getFoldersWithCounts($folderIds);

        $data = array_map(fn($f) => [
            'id'               => (int)$f->id,
            'name'             => $f->name,
            'parent_folder_id' => $f->parent_folder_id ? (int)$f->parent_folder_id : null,
            'file_count'       => (int)($f->file_count ?? 0),
            'total_size'       => (int)($f->total_size ?? 0),
        ], $folders);

        return $this->respondSuccess($data);
    }

    /** GET /client/folders/(:num)/files */
    public function files(int $folderId)
    {
        $userId = session()->get('user_id');
        if (!$userId || session()->get('user_role') !== 'client') {
            return $this->respondError('Forbidden', 403);
        }

        // Verify the client has view permission for this folder
        $permModel = new PermissionModel();
        $perm = $permModel->getPermission($userId, $folderId);
        if (!$perm || !$perm->can_view) {
            return $this->respondError('Access denied', 403);
        }

        $fileModel = new FileModel();
        $files = $fileModel->where('folder_id', $folderId)->findAll();

        $data = array_map(fn($file) => [
            'id'           => (int)$file->id,
            'filename'     => $file->filename,
            'size'         => (int)$file->size,
            'type'         => $file->type,
            'created_at'   => $file->created_at,
            'can_download' => (bool)($perm->can_download ?? 0),
        ], $files);

        return $this->respondSuccess($data);
    }
}
