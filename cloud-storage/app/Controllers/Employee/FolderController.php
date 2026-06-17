<?php

namespace App\Controllers\Employee;

use App\Controllers\BaseController;
use App\Models\FolderModel;
use App\Models\FileModel;
use App\Models\PermissionModel;

class FolderController extends BaseController
{
    protected $folderModel;
    protected $fileModel;

    public function __construct()
    {
        $this->folderModel = new FolderModel();
        $this->fileModel   = new FileModel();
    }
public function create(int $parentId)
{
    $userId = session()->get('user_id');

    $permModel = new PermissionModel();
    $perm = $permModel->getPermission($userId, $parentId);

    if (!$perm || !$perm->can_upload) {
        return redirect()->back()
            ->with('error', 'You do not have permission to create folders here.');
    }

    $parent = $this->folderModel->find($parentId);

    if (!$parent) {
        return redirect()->back()
            ->with('error', 'Parent folder not found.');
    }

    return view('employee/create_folder', [
        'parent' => $parent
    ]);
}public function store()
{
    $userId   = session()->get('user_id');
    $parentId = (int) $this->request->getPost('parent_folder_id');

    $permModel = new PermissionModel();
    $perm = $permModel->getPermission($userId, $parentId);

    if (!$perm || !$perm->can_upload) {
        return redirect()->back()
            ->with('error', 'You do not have permission to create folders here.');
    }

    $name = trim($this->request->getPost('name'));

    if ($name === '') {
        return redirect()->back()
            ->withInput()
            ->with('error', 'Folder name is required.');
    }

    $this->folderModel->insert([
        'name'             => $name,
        'parent_folder_id' => $parentId,
        'owner_id'         => $userId,
    ]);

    return redirect()
        ->to(base_url('employee/folders/' . $parentId))
        ->with('success', 'Subfolder created successfully.');
}
    public function show(int $folderId)
    {
        $userId = session()->get('user_id');

        $permModel = new PermissionModel();
        $perm = $permModel->getPermission($userId, $folderId);

        if (!$perm || !$perm->can_view) {
            return redirect()
                ->to(base_url('employee/dashboard'))
                ->with('error', 'Accès refusé.');
        }

        $folder = $this->folderModel->find($folderId);

        if (!$folder) {
            return redirect()
                ->to(base_url('employee/dashboard'))
                ->with('error', 'Dossier introuvable.');
        }

        // Sous-dossiers
        $subFolders = $this->folderModel
            ->where('parent_folder_id', $folderId)
            ->findAll();

        // Fichiers
        $files = $this->fileModel
            ->where('folder_id', $folderId)
            ->findAll();

        return view('employee/folder', [
    'folder'       => $folder,
    'subFolders'   => $subFolders,
    'files'        => $files,
    'perm'         => $perm,
    'can_upload'   => (bool) $perm->can_upload,
    'can_download' => (bool) $perm->can_download,
]);
    }
}