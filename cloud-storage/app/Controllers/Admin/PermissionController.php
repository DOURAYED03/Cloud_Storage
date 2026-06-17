<?php

namespace App\Controllers\Admin;

use App\Controllers\BaseController;
use App\Models\FolderModel;
use App\Models\PermissionModel;
use App\Models\UserModel;

/**
 * PermissionController — Admin Folder-Permission Management
 *
 * Assign, update, and revoke per-folder capabilities for individual users.
 * Already protected by AuthFilter + RoleFilter('admin') at the route level.
 */
class PermissionController extends BaseController
{
    protected PermissionModel $permModel;
    protected UserModel       $userModel;
    protected FolderModel     $folderModel;

    public function __construct()
    {
        $this->permModel   = new PermissionModel();
        $this->userModel   = new UserModel();
        $this->folderModel = new FolderModel();
    }

    // ─────────────────────────────────────────────────────────
    //  INDEX — list permissions for a user
    // ─────────────────────────────────────────────────────────

    /**
     * GET /admin/permissions/{userId}
     * Show every folder this user has permissions on.
     */
    public function index(int $userId)
    {
        $user = $this->userModel->find($userId);

        if (! $user) {
            return redirect()->to('/admin/users')
                             ->with('error', 'User not found.');
        }

       $data = [
    'pageTitle'   => 'Permissions — ' . esc($user->name),
    'user'        => $user,
    'permissions' => $this->permModel->getUserPermissions($userId),
];

        return view('admin/permissions/index', $data);
    }

    // ─────────────────────────────────────────────────────────
    //  ASSIGN — show form
    // ─────────────────────────────────────────────────────────

    /**
     * GET /admin/permissions/{userId}/assign
     * Form with a folder dropdown and view/upload/download checkboxes.
     */
    public function assign(int $userId)
    {
        $user = $this->userModel->find($userId);

        if (! $user) {
            return redirect()->to('/admin/users')
                             ->with('error', 'User not found.');
        }

        $data = [
            'pageTitle' => 'Assign Permission — ' . esc($user->name),
            'user'      => $user,
            'folders'   => $this->folderModel->findAll(),
        ];

        return view('admin/permissions/assign', $data);
    }

    // ─────────────────────────────────────────────────────────
    //  SAVE — insert or update
    // ─────────────────────────────────────────────────────────

    /**
     * POST /admin/permissions/{userId}/save
     * Create a new permission row or update an existing one.
     */
    public function save(int $userId)
    {
        // Verify tenant ownership on the target folder
        $folderId = (int) $this->request->getPost('folder_id');
        $this->verifyTenantOwnership($folderId, \App\Models\FolderModel::class);

        $user = $this->userModel->find($userId);

        if (! $user) {
            return redirect()->to('/admin/users')
                             ->with('error', 'User not found.');
        }

        // ── Validate ─────────────────────────────────────────
        $rules = [
            'folder_id' => 'required|integer|is_not_unique[folders.id]',
        ];

        $messages = [
            'folder_id' => [
                'is_not_unique' => 'The selected folder does not exist.',
            ],
        ];

        if (! $this->validate($rules, $messages)) {
            return redirect()->back()
                             ->withInput()
                             ->with('errors', $this->validator->getErrors());
        }

        $folderId = (int) $this->request->getPost('folder_id');

        // Checkbox values: posted = '1', not posted = absent → 0
        $canView     = $this->request->getPost('can_view')     ? 1 : 0;
        $canUpload   = $this->request->getPost('can_upload')   ? 1 : 0;
        $canDownload = $this->request->getPost('can_download') ? 1 : 0;

        // ── Upsert: update if exists, insert if new ──────────
        $existing = $this->permModel->getPermission($userId, $folderId);

        $payload = [
            'user_id'      => $userId,
            'folder_id'    => $folderId,
            'can_view'     => $canView,
            'can_upload'   => $canUpload,
            'can_download' => $canDownload,
            'created_by'   => (int) session('admin_id'),
        ];

        if ($existing) {
            $this->permModel->update($existing->id, $payload);
            $flash = 'Permission updated successfully.';
        } else {
            $this->permModel->insert($payload);
            $flash = 'Permission assigned successfully.';
        }

        return redirect()->to("/admin/permissions/{$userId}")
                         ->with('success', $flash);
    }

    // ─────────────────────────────────────────────────────────
    //  REVOKE — delete permission
    // ─────────────────────────────────────────────────────────

    /**
     * POST /admin/permissions/{userId}/revoke/{folderId}
     * Remove the permission row entirely (soft-delete via BaseModel).
     */
    public function revoke(int $userId, int $folderId)
    {
        // Verify tenant ownership on the target folder before revoking
        $this->verifyTenantOwnership($folderId, \App\Models\FolderModel::class);

        $existing = $this->permModel->getPermission($userId, $folderId);

        if (! $existing) {
            return redirect()->to("/admin/permissions/{$userId}")
                             ->with('error', 'Permission not found.');
        }

       $this->permModel->update($existing->id, $payload);

        return redirect()->to("/admin/permissions/{$userId}")
                         ->with('success', 'Permission revoked.');
    }
}
