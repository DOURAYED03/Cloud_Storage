<?php

namespace App\Controllers\Api;

use App\Models\FileModel;
use App\Models\FolderModel;
use App\Models\PermissionModel;
use App\Services\LogService;
use CodeIgniter\HTTP\Cors;

class FileController extends BaseApiController
{
    /**
     * Strict ownership gate for file operations.
     *
     * Enforces: file -> folder -> folder.created_by === session('admin_id')
     *
     * Returns:
     * - the loaded file object when authorized
     * - a 403 JSON response when unauthorized
     */
    private function assertAdminOwnsFileOr403(int $fileId)
    {

        if (session()->get('user_role') !== 'admin') {
            return $this->respondError('Forbidden', 403);
        }

        $adminId = (int) session('admin_id');
        $userId = (int) session()->get('user_id'); // kept for completeness/logging

        $fileModel = new FileModel();
        $file = $fileModel->find($fileId);

        if (! $file) {
            return $this->respondError('File not found', 404);
        }

        $folderModel = new FolderModel();
        $folder = $folderModel->find((int) $file->folder_id);

        if (! $folder) {
            return $this->respondError('Forbidden', 403);
        }

        $folderOwnerId = (int) ($folder->created_by ?? 0);

        if ($folderOwnerId !== $adminId) {
            return $this->respondError('Forbidden', 403);
        }

        return $file;
    }

    // --- UPLOAD ---



    public function adminUpload(int $folderId)
    {
        if (session()->get('user_role') !== 'admin') {
            return $this->respondError('Forbidden', 403);
        }

        // Enforce tenant ownership on the target folder
        $this->verifyTenantOwnership((int) $folderId, \App\Models\FolderModel::class);

        return $this->handleUpload($folderId);
    }

    public function employeeUpload(int $folderId)
    {
        $userId = session()->get('user_id');

        $permissionModel = new PermissionModel();
        $perm = $permissionModel->getPermission($userId, $folderId);

        if (! $perm || ! $perm->can_upload) {
            return $this->respondError('Upload not permitted', 403);
        }

        return $this->handleUpload($folderId);
    }

    private function handleUpload(int $folderId)
    {
        $folderModel = new FolderModel();
        if (! $folderModel->find($folderId)) {
            return $this->respondError('Folder not found', 404);
        }

        // Validate uploaded file
        $rules = [
            'file' => 'uploaded[file]|max_size[file,51200]|ext_in[file,pdf,xlsx,xls,docx,doc,jpg,jpeg,png,gif,zip,rar,7z]',
        ];

        if (! $this->validate($rules)) {
            return $this->respondError($this->validator->getErrors()['file'] ?? 'Validation failed', 400);
        }

        $file = $this->request->getFile('file');
        if (! $file->isValid()) {
            return $this->respondError($file->getErrorString(), 400);
        }

        $extension = $file->getClientExtension();
        $storedName = uniqid('', true) . '_' . bin2hex(random_bytes(8)) . '.' . $extension;
        $relativePath = 'storage/uploads/' . $folderId . '/';

        $file->move(ROOTPATH . $relativePath, $storedName);

        $fileModel = new FileModel();

        $data = [




            'folder_id'   => $folderId,
            'uploaded_by' => session()->get('user_id'),
            'filename'    => $file->getClientName(),
            'stored_name' => $storedName,
            'path'        => $relativePath,
            'size'        => $file->getSize(),
            'type'        => $file->getClientMimeType(),
        ];

        $fileModel->insert($data);

        $newId = $fileModel->getInsertID();

        $newFile = $fileModel->find($newId);

        LogService::write('upload', $newId, $relativePath . $storedName);

        return $this->respondSuccess([
            'id'         => (int) $newFile->id,
            'filename'   => $newFile->filename,
            'size'       => (int) $newFile->size,
            'type'       => $newFile->type,
            'created_at' => $newFile->created_at,
        ]);
    }

    // --- DOWNLOAD ---

    public function download(int $fileId)
    {
        $userId = session()->get('user_id');
        $userRole = session()->get('user_role');

        // If user is not authenticated, return JSON (no redirects), so CORS can stay intact.
        // IMPORTANT: ensure the response is JSON (not a redirect) for API requests.
        if (! $userId) {
            return $this->respondError('Unauthenticated', 401)->setHeader('Content-Type', 'application/json');
        }


        $fileModel = new FileModel();

        $file = $fileModel->find($fileId);

        if (! $file) {
            return $this->respondError('File not found', 404);
        }

        // Strict tenant ownership check at folder level
        $folderModel = new FolderModel();
        $folder = $folderModel->find((int) $file->folder_id);
        if (! $folder) {
            return $this->respondError('Forbidden', 403);
        }

        $folderOwnerId = (int) ($folder->created_by ?? 0);
        $adminId = (int) session('admin_id');

        if ($folderOwnerId !== $adminId) {
            return $this->respondError('Forbidden', 403);
        }


        $isPreview = $this->request->getGet('preview') === '1';

        if (in_array($userRole, ['employee', 'client'], true)) {
            $permissionModel = new PermissionModel();
            $perm = $permissionModel->getPermission($userId, $file->folder_id);
            if (! $perm) {
                return $this->respondError('Access denied', 403);
            }

            if ($isPreview) {
                if (! $perm->can_view && ! $perm->can_download) {
                    return $this->respondError('View/Download not permitted', 403);
                }
            } else {
                if (! $perm->can_download) {
                    return $this->respondError('Download not permitted', 403);
                }
            }
        }

        $serverPath = ROOTPATH . 'storage/uploads/' . $file->folder_id . '/' . $file->stored_name;

        if (! file_exists($serverPath)) {
            return $this->respondError('File not found on disk', 404);
        }

        LogService::write('download', $fileId, null);

        if ($isPreview) {
            $mimeType = $file->type ?? 'application/octet-stream';
            $response = $this->response
                ->setHeader('Content-Type', $mimeType)
                ->setHeader('Content-Disposition', 'inline; filename="' . basename($file->filename) . '"')
                ->setBody(file_get_contents($serverPath));
        } else {
            $response = $this->response->download($serverPath, null)->setFileName($file->filename);
        }

        return Cors::factory()->addResponseHeaders($this->request, $response);
    }

    // --- DELETE (admin only) ---

    public function adminDelete(int $fileId)
    {
        if (session()->get('user_role') !== 'admin') {
            return $this->respondError('Forbidden', 403);
        }

        $fileModel = new FileModel();
        $file = $fileModel->find($fileId);

        if (! $file) {
            return $this->respondError('File not found', 404);
        }

        // Strict tenant ownership check at folder level
        $folderModel = new FolderModel();
        $folder = $folderModel->find((int) $file->folder_id);
        if (! $folder) {
            return $this->respondError('Forbidden', 403);
        }

        $folderOwnerId = (int) ($folder->created_by ?? 0);
        $adminId = (int) session('admin_id');

        if ($folderOwnerId !== $adminId) {
            return $this->respondError('Forbidden', 403);
        }


        // Remove file from disk if exists
        $serverPath = ROOTPATH . 'storage/uploads/' . $file->folder_id . '/' . $file->stored_name;
        if (file_exists($serverPath)) {
            unlink($serverPath);
        }

        // Delete DB record via model (respecting soft delete / created_by)
        $fileModel->delete($fileId);

        LogService::write('delete', $fileId, null);

        return $this->respondSuccess(null, 'File deleted');
    }
}
