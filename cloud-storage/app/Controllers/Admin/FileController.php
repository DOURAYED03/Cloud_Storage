<?php

namespace App\Controllers\Admin;

use App\Controllers\BaseController;
use App\Models\FileModel;
use App\Models\FolderModel;

/**
 * FileController — Secure File Upload, Download & Deletion
 *
 * SECURITY: All uploaded files are stored in ROOTPATH/storage/uploads/
 * which sits outside the public/ directory. Files are NEVER directly
 * accessible via URL — every access must pass through a controller
 * that enforces permission checks.
 *
 * The browser only ever sees /admin/files/download/{id}.
 * The stored filename and disk path are NEVER exposed in any response.
 */
class FileController extends BaseController
{
    protected FileModel   $fileModel;
    protected FolderModel $folderModel;

    /**
     * Maximum upload size in kilobytes (50 MB).
     */
    private const MAX_SIZE_KB = 51200;

    /**
     * Allowed MIME-type groups (CI4 validation shorthand).
     * Maps to: pdf, jpg, jpeg, png, docx, xlsx, zip
     */
    private const ALLOWED_TYPES = 'application/pdf,image/jpeg,image/png,'
        . 'application/vnd.openxmlformats-officedocument.wordprocessingml.document,'
        . 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,'
        . 'application/zip';

    /**
     * Allowed file extensions (used as a secondary safeguard).
     */
    private const ALLOWED_EXTENSIONS = 'pdf,jpg,jpeg,png,docx,xlsx,zip';

    public function __construct()
    {
        $this->fileModel   = new FileModel();
        $this->folderModel = new FolderModel();
    }

    // ─────────────────────────────────────────────────────────
    //  UPLOAD
    // ─────────────────────────────────────────────────────────

    /**
     * GET /admin/files/upload/{folderId}
     * Show the upload form for a specific folder.
     */
    public function uploadForm(int $folderId)
    {
        $folder = $this->folderModel->find($folderId);

        if (! $folder) {
            return redirect()->to('/admin/folders')
                             ->with('error', 'Folder not found.');
        }

        $data = [
            'pageTitle'  => 'Upload File',
            'folder'     => $folder,
            'breadcrumb' => $this->folderModel->getFolderPath($folderId),
            'maxSizeMB'  => self::MAX_SIZE_KB / 1024,
            'allowedExt' => self::ALLOWED_EXTENSIONS,
        ];

        return view('admin/files/upload', $data);
    }

    /**
     * POST /admin/files/upload/{folderId}
     * Validate, store securely outside public/, and log the action.
     */
    public function upload(int $folderId)
    {
         
        // ── 1. Folder must exist ─────────────────────────────
        $folder = $this->folderModel->find($folderId);

        if (! $folder) {
            return redirect()->to('/admin/folders')
                             ->with('error', 'Folder not found.');
        }

        // Verify tenant ownership
        $this->verifyTenantOwnership((int) $folderId, \App\Models\FolderModel::class);

        // ── 2. Validate the uploaded file ────────────────────
        $rules = [
            'file' => [
                'rules'  => 'uploaded[file]'
                    . '|max_size[file,' . self::MAX_SIZE_KB . ']'
                    . '|mime_in[file,' . self::ALLOWED_TYPES . ']'
                    . '|ext_in[file,' . self::ALLOWED_EXTENSIONS . ']',
                'errors' => [
                    'uploaded' => 'Please select a file to upload.',
                    'max_size' => 'The file must not exceed 50 MB.',
                    'mime_in'  => 'Invalid file type. Allowed: PDF, JPG, PNG, DOCX, XLSX, ZIP.',
                    'ext_in'   => 'Invalid file extension. Allowed: pdf, jpg, png, docx, xlsx, zip.',
                ],
            ],
        ];

        if (! $this->validate($rules)) {
            return redirect()->back()
                             ->with('errors', $this->validator->getErrors());
        }

        $file = $this->request->getFile('file');

        if (! $file->isValid() || $file->hasMoved()) {
            return redirect()->back()
                             ->with('error', 'File upload failed. Please try again.');
        }

        // ── 3. Generate a collision-proof stored name ────────
        $extension = $file->getClientExtension();
        $storedName = uniqid('', true) . '_' . bin2hex(random_bytes(8)) . '.' . $extension;

        // ── 4. Build the secure storage path (OUTSIDE public/)
        $uploadDir = ROOTPATH . 'storage' . DIRECTORY_SEPARATOR
                   . 'uploads' . DIRECTORY_SEPARATOR
                   . $folderId;

        // Create the directory if it doesn't exist yet
        if (! is_dir($uploadDir)) {
            mkdir($uploadDir, 0750, true);
        }

        // ── 5. Move the file ─────────────────────────────────
        $file->move($uploadDir, $storedName);

        // ── 6. Persist the file record ───────────────────────
        $this->fileModel->insert([
            'folder_id'   => $folderId,
            'filename'    => $file->getClientName(),
            'stored_name' => $storedName,
            'path'        => 'storage/uploads/' . $folderId . '/' . $storedName,
            'size'        => $file->getSize(),
            'type'        => $file->getClientMimeType(),
            'created_by'  => (int) session('admin_id'),
        ]);

        // ── 7. Log the upload action ─────────────────────────
        $this->logActivity('upload', $this->fileModel->getInsertID());

        return redirect()->to("/admin/folders/show/{$folderId}")
                         ->with('success', 'File uploaded successfully.');
    }

    // ─────────────────────────────────────────────────────────
    //  DOWNLOAD
    // ─────────────────────────────────────────────────────────

    /**
     * GET /admin/files/download/{fileId}
     *
     * Stream the file to the browser using the original filename.
     * The real stored_name and disk path are NEVER exposed.
     */
    public function download(int $fileId)
    {
        // ── 1. File must exist in DB ─────────────────────────
        $file = $this->fileModel->find($fileId);

        if (! $file) {
            return redirect()->back()
                             ->with('error', 'File not found.');
        }

        // Verify tenant ownership of the file's folder
        $this->verifyTenantOwnership((int) $file->folder_id, \App\Models\FolderModel::class);

        // ── 2. Build the real server path ────────────────────
        $serverPath = ROOTPATH . 'storage' . DIRECTORY_SEPARATOR
                    . 'uploads' . DIRECTORY_SEPARATOR
                    . $file->folder_id . DIRECTORY_SEPARATOR
                    . $file->stored_name;

        // ── 3. Verify the file still exists on disk ──────────
        if (! is_file($serverPath)) {
            return redirect()->back()
                             ->with('error', 'The requested file is no longer available on disk.');
        }

        // ── 4. Log the download action ───────────────────────
        $this->logActivity('download', $fileId);

        // ── 5. Force-download with the original filename ─────
        //    CI4's download() response reads the file from disk
        //    and streams it; the browser never sees the real path.
        return $this->response->download($serverPath, null)
                              ->setFileName($file->filename);
    }

    // ─────────────────────────────────────────────────────────
    //  DELETE
    // ─────────────────────────────────────────────────────────

    /**
     * POST /admin/files/delete/{fileId}
     *
     * Remove the file from disk, soft-delete the DB record,
     * and log the action. Admin only (enforced by route filter).
     */
    public function delete(int $fileId)
    {
        // ── 1. File must exist in DB ─────────────────────────
        $file = $this->fileModel->find($fileId);

        if (! $file) {
            return redirect()->back()
                             ->with('error', 'File not found.');
        }

        // Verify tenant ownership before deletion
        $this->verifyTenantOwnership((int) $file->folder_id, \App\Models\FolderModel::class);

        $folderId = $file->folder_id;

        // ── 2. Delete from disk ──────────────────────────────
        $serverPath = ROOTPATH . 'storage' . DIRECTORY_SEPARATOR
                    . 'uploads' . DIRECTORY_SEPARATOR
                    . $folderId . DIRECTORY_SEPARATOR
                    . $file->stored_name;

        if (is_file($serverPath)) {
            unlink($serverPath);
        }

        // ── 3. Soft-delete the DB record ─────────────────────
        $this->fileModel->delete($fileId);

        // ── 4. Log the deletion ──────────────────────────────
        $this->logActivity('delete_file', $fileId);

        return redirect()->to("/admin/folders/show/{$folderId}")
                         ->with('success', 'File deleted successfully.');
    }

    // ─────────────────────────────────────────────────────────
    // ─────────────────────────────────────────────────────────

    /**
     * Write a row to the activity_logs table.
     *
     * Centralised here so every action (upload, download, delete)
     * logs consistently without repeating boilerplate.
     */
    private function logActivity(string $action, int $fileId): void
    {
        $db = \Config\Database::connect();
        $db->table('activity_logs')->insert([
            'user_id'    => session()->get('user_id'),
            'action'     => $action,
            'file_id'    => $fileId,
            'ip_address' => $this->request->getIPAddress(),
            'created_at' => date('Y-m-d H:i:s'),
        ]);
    }
}
