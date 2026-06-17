<?php

namespace App\Controllers\Employee;

use App\Controllers\BaseController;
use App\Models\FileModel;
use App\Models\FolderModel;
use App\Models\PermissionModel;

class FileController extends BaseController
{
    protected FileModel       $fileModel;
    protected FolderModel     $folderModel;
    protected PermissionModel $permModel;

    private const MAX_SIZE_KB        = 51200;
    private const ALLOWED_TYPES      = 'application/pdf,image/jpeg,image/png,'
        . 'application/vnd.openxmlformats-officedocument.wordprocessingml.document,'
        . 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,'
        . 'application/zip';
    private const ALLOWED_EXTENSIONS = 'pdf,jpg,jpeg,png,docx,xlsx,zip';

    public function __construct()
    {
        $this->fileModel   = new FileModel();
        $this->folderModel = new FolderModel();
        $this->permModel   = new PermissionModel();
    }

    // ─────────────────────────────────────────────────────────
    //  UPLOAD
    // ─────────────────────────────────────────────────────────

    public function upload(int $folderId)
    {
        $userId = session()->get('user_id');

        // ── 1. Vérifier permission upload ────────────────────
        $perm = $this->permModel->getPermission($userId, $folderId);

        if (!$perm || !$perm->can_upload) {
            return redirect()->to('employee/folder/' . $folderId)
                             ->with('error', 'Upload non autorisé.');
        }

        // ── 2. Dossier doit exister ──────────────────────────
        $folder = $this->folderModel->find($folderId);

        if (!$folder) {
            return redirect()->to('employee/dashboard')
                             ->with('error', 'Dossier introuvable.');
        }

        // ── 3. Validation du fichier ─────────────────────────
        $rules = [
            'file' => [
                'rules'  => 'uploaded[file]'
                    . '|max_size[file,' . self::MAX_SIZE_KB . ']'
                    . '|mime_in[file,' . self::ALLOWED_TYPES . ']'
                    . '|ext_in[file,' . self::ALLOWED_EXTENSIONS . ']',
                'errors' => [
                    'uploaded' => 'Veuillez sélectionner un fichier.',
                    'max_size' => 'Le fichier ne doit pas dépasser 50 MB.',
                    'mime_in'  => 'Type de fichier non autorisé.',
                    'ext_in'   => 'Extension non autorisée.',
                ],
            ],
        ];

        if (!$this->validate($rules)) {
            return redirect()->back()
                             ->with('errors', $this->validator->getErrors());
        }

        $file = $this->request->getFile('file');

        if (!$file->isValid() || $file->hasMoved()) {
            return redirect()->back()
                             ->with('error', 'Échec de l\'upload. Veuillez réessayer.');
        }

        // ── 4. Génération du stored_name aléatoire ───────────
        $extension  = $file->getClientExtension();
        $storedName = uniqid('', true) . '_' . bin2hex(random_bytes(8)) . '.' . $extension;

        // ── 5. Chemin sécurisé hors public/ ─────────────────
        $uploadDir = ROOTPATH . 'storage' . DIRECTORY_SEPARATOR
                   . 'uploads' . DIRECTORY_SEPARATOR
                   . $folderId;

        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0750, true);
        }

        // ── 6. Déplacement du fichier ────────────────────────
        $file->move($uploadDir, $storedName);

        // ── 7. Enregistrement en base ────────────────────────
        $this->fileModel->insert([
            'folder_id'   => $folderId,
            'uploaded_by' => $userId,
            'filename'    => $file->getClientName(),
            'stored_name' => $storedName,
            'path'        => 'storage/uploads/' . $folderId . '/' . $storedName,
            'size'        => $file->getSize(),
            'type'        => $file->getClientMimeType(),
            'created_at'  => date('Y-m-d H:i:s'),
        ]);

        // ── 8. Log ───────────────────────────────────────────
        $this->logActivity('upload', $this->fileModel->getInsertID());

        return redirect()->to('employee/folder/' . $folderId)
                         ->with('success', 'Fichier uploadé avec succès.');
    }

    // ─────────────────────────────────────────────────────────
    //  DOWNLOAD
    // ─────────────────────────────────────────────────────────

    public function download(int $fileId)
    {
        $userId = session()->get('user_id');

        // ── 1. Fichier doit exister en DB ────────────────────
        $file = $this->fileModel->find($fileId);

        if (!$file) {
            return redirect()->back()
                             ->with('error', 'Fichier introuvable.');
        }

        // ── 2. Vérifier permission download ──────────────────
        $perm = $this->permModel->getPermission($userId, $file->folder_id);

        if (!$perm || !$perm->can_download) {
            return redirect()->to('employee/dashboard')
                             ->with('error', 'Download non autorisé.');
        }

        // ── 3. Chemin réel sur le serveur ────────────────────
        $serverPath = ROOTPATH . 'storage' . DIRECTORY_SEPARATOR
                    . 'uploads' . DIRECTORY_SEPARATOR
                    . $file->folder_id . DIRECTORY_SEPARATOR
                    . $file->stored_name;

        // ── 4. Vérifier existence sur disque ─────────────────
        if (!is_file($serverPath)) {
            return redirect()->back()
                             ->with('error', 'Fichier introuvable sur le serveur.');
        }

        // ── 5. Log ───────────────────────────────────────────
        $this->logActivity('download', $fileId);

        // ── 6. Stream vers le navigateur (nom original) ──────
        return $this->response->download($serverPath, null)
                              ->setFileName($file->filename);
    }

    // ─────────────────────────────────────────────────────────
    //  HELPER PRIVÉ
    // ─────────────────────────────────────────────────────────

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