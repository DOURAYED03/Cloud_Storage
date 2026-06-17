<?php

namespace App\Controllers\Client;

use App\Controllers\BaseController;
use App\Models\PermissionModel;
use App\Models\FolderModel;
use App\Models\FileModel;

class PortalController extends BaseController
{
    public function index()
    {
        $userId      = session()->get('user_id');
        $permModel   = new PermissionModel();
        $folderModel = new FolderModel();

        $permissions = $permModel->getUserPermissions($userId);

        $folders = [];

        foreach ($permissions as $perm) {
            if ($perm->can_view) {
                $folder = $folderModel->find($perm->folder_id);

                if ($folder) {
                    $folder->can_upload   = $perm->can_upload;
                    $folder->can_download = $perm->can_download;

                    $folders[] = $folder;
                }
            }
        }

        return view('client/portal', [
            'folders' => $folders,
        ]);
    }

    public function upload(int $folderId)
    {
        $userId    = session()->get('user_id');
        $permModel = new PermissionModel();
        $perm      = $permModel->getPermission($userId, $folderId);

        if (!$perm || !$perm->can_upload) {
            return redirect()->to('client/folder/' . $folderId)
                ->with('error', 'Upload non autorisé.');
        }

        $folder = (new FolderModel())->find($folderId);

        if (!$folder) {
            return redirect()->to('client/portal')
                ->with('error', 'Dossier introuvable.');
        }

        $rules = [
            'file' => [
                'rules' => 'uploaded[file]|max_size[file,51200]'
                    . '|mime_in[file,application/pdf,image/jpeg,image/png,'
                    . 'application/vnd.openxmlformats-officedocument.wordprocessingml.document,'
                    . 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,'
                    . 'application/zip]'
                    . '|ext_in[file,pdf,jpg,jpeg,png,docx,xlsx,zip]',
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
                ->with('error', 'Échec de l\'upload.');
        }

        $extension  = $file->getClientExtension();
        $storedName = uniqid('', true) . '_' . bin2hex(random_bytes(8)) . '.' . $extension;

        $uploadDir = ROOTPATH . 'storage' . DIRECTORY_SEPARATOR
            . 'uploads' . DIRECTORY_SEPARATOR . $folderId;

        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0750, true);
        }

        $file->move($uploadDir, $storedName);

        $fileModel = new FileModel();

        $fileModel->insert([
            'folder_id'   => $folderId,
            'uploaded_by' => $userId,
            'filename'    => $file->getClientName(),
            'stored_name' => $storedName,
            'path'        => 'storage/uploads/' . $folderId . '/' . $storedName,
            'size'        => $file->getSize(),
            'type'        => $file->getClientMimeType(),
            'created_at'  => date('Y-m-d H:i:s'),
        ]);

        $this->logActivity('upload', $fileModel->getInsertID());

        return redirect()->to('client/folder/' . $folderId)
            ->with('success', 'Fichier uploadé avec succès.');
    }

    public function folder(int $folderId)
    {
        $userId      = session()->get('user_id');
        $permModel   = new PermissionModel();
        $folderModel = new FolderModel();
        $fileModel   = new FileModel();

        $perm = $permModel->getPermission($userId, $folderId);

        if (!$perm || !$perm->can_view) {
            return redirect()->to('client/portal')
                ->with('error', 'Accès non autorisé.');
        }

        $folder = $folderModel->find($folderId);
        $files  = $fileModel->getByFolder($folderId);

        return view('client/folder', [
            'folder'       => $folder,
            'files'        => $files,
            'can_upload'   => $perm->can_upload,
            'can_download' => $perm->can_download,
        ]);
    }

    public function download(int $fileId)
    {
        $userId    = session()->get('user_id');
        $fileModel = new FileModel();
        $permModel = new PermissionModel();

        $file = $fileModel->find($fileId);

        if (!$file) {
            return redirect()->back()
                ->with('error', 'Fichier introuvable.');
        }

        $perm = $permModel->getPermission($userId, $file->folder_id);

        if (!$perm || !$perm->can_download) {
            return redirect()->to('client/portal')
                ->with('error', 'Download non autorisé.');
        }

        $serverPath = ROOTPATH . 'storage' . DIRECTORY_SEPARATOR
            . 'uploads' . DIRECTORY_SEPARATOR
            . $file->folder_id . DIRECTORY_SEPARATOR
            . $file->stored_name;

        if (!is_file($serverPath)) {
            return redirect()->back()
                ->with('error', 'Fichier introuvable sur le serveur.');
        }

        $this->logActivity('download', $fileId);

        return $this->response
            ->download($serverPath, null)
            ->setFileName($file->filename);
    }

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