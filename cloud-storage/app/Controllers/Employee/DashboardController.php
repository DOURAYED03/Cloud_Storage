<?php

namespace App\Controllers\Employee;

use App\Controllers\BaseController;
use App\Models\PermissionModel;
use App\Models\FolderModel;
use App\Models\FileModel;

class DashboardController extends BaseController
{
    public function index()
    {
        $userId          = session()->get('user_id');
        $permModel       = new PermissionModel();
        $folderModel     = new FolderModel();
        $fileModel       = new FileModel();

        // Get all folders this employee has view permission for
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

        return view('employee/dashboard', [
            'user'    => session()->get('user_name'),
            'folders' => $folders,
        ]);
    }
}