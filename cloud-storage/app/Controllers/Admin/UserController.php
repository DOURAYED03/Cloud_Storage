<?php

namespace App\Controllers\Admin;

use App\Controllers\BaseController;
use App\Models\UserModel;
use App\Models\RoleModel;

/**
 * UserController — Admin User Management
 *
 * Full CRUD for users (list, create, edit, soft-delete).
 * Already protected by AuthFilter + RoleFilter('admin') at the route level.
 */
class UserController extends BaseController
{
    protected UserModel $userModel;
    protected RoleModel $roleModel;

    public function __construct()
    {
        $this->userModel = new UserModel();
        $this->roleModel = new RoleModel();
    }

    // ─────────────────────────────────────────────────────────
    //  LIST
    // ─────────────────────────────────────────────────────────

    /**
     * GET /admin/users
     * Display all users with their role name.
     */
    public function index()
    {
        $data = [
            'pageTitle' => 'Manage Users',
            'users'     => $this->userModel->getAllWithRole(),
        ];

        return view('admin/users/index', $data);
    }

    // ─────────────────────────────────────────────────────────
    //  CREATE
    // ─────────────────────────────────────────────────────────

    /**
     * GET /admin/users/create
     * Show the "Add New User" form.
     */
    public function create()
    {
        $data = [
            'pageTitle' => 'Add New User',
            'roles'     => $this->roleModel->findAll(),
        ];

        return view('admin/users/create', $data);
    }

    /**
     * POST /admin/users/store
     * Validate input, hash password, persist new user.
     */
    public function store()
    {
        // ── Validation rules for creation ────────────────────
        $rules = [
            'name'     => 'required|min_length[3]|max_length[255]',
            'email'    => 'required|valid_email|max_length[255]|is_unique[users.email]',
            'password' => 'required|min_length[8]',
            'role_id'  => 'required|integer|is_not_unique[roles.id]',
        ];

        $messages = [
            'email' => [
                'is_unique' => 'This email address is already registered.',
            ],
            'role_id' => [
                'is_not_unique' => 'The selected role does not exist.',
            ],
        ];

        if (! $this->validate($rules, $messages)) {
            return redirect()->back()
                             ->withInput()
                             ->with('errors', $this->validator->getErrors());
        }

        // ── Block client bypass: clients must be provisioned via /admin/clients/create ──
        $requestedRoleId = (int) $this->request->getPost('role_id');
        $roleRow = $this->roleModel->find($requestedRoleId);
        if ($roleRow && strtolower((string) $roleRow->name) === 'client') {
            return redirect()->back()
                             ->withInput()
                             ->with('error', 'Clients must be created via /admin/clients/create only.');
        }

        // ── Save user ────────────────────────────────────────
        $this->userModel->insert([
            'name'     => $this->request->getPost('name'),
            'email'    => $this->request->getPost('email'),
            'password' => password_hash($this->request->getPost('password'), PASSWORD_BCRYPT),
            'role_id'  => $requestedRoleId,
            'created_by' => (int) session('admin_id'),
        ]);


        return redirect()->to('/admin/users')
                         ->with('success', 'User created successfully.');
    }

    // ─────────────────────────────────────────────────────────
    //  EDIT
    // ─────────────────────────────────────────────────────────

    /**
     * GET /admin/users/edit/{id}
     * Show form pre-filled with the user's current data.
     */
    public function edit($id)
    {
        // Verify tenant ownership before editing
        $this->verifyTenantOwnership((int) $id, \App\Models\UserModel::class);
        $user = $this->userModel->find($id);

        if (! $user) {
            return redirect()->to('/admin/users')
                             ->with('error', 'User not found.');
        }

        $data = [
            'pageTitle' => 'Edit User',
            'user'      => $user,
            'roles'     => $this->roleModel->findAll(),
        ];

        return view('admin/users/edit', $data);
    }

    /**
     * POST /admin/users/update/{id}
     * Validate input, conditionally re-hash password, update user.
     */
    public function update($id)
    {
        // Verify tenant ownership before updating
        $this->verifyTenantOwnership((int) $id, \App\Models\UserModel::class);
        $user = $this->userModel->find($id);

        if (! $user) {
            return redirect()->to('/admin/users')
                             ->with('error', 'User not found.');
        }

        // ── Validation rules for update ──────────────────────
        $rules = [
            'name'    => 'required|min_length[3]|max_length[255]',
            'email'   => "required|valid_email|max_length[255]|is_unique[users.email,id,{$id}]",
            'role_id' => 'required|integer|is_not_unique[roles.id]',
        ];

        $messages = [
            'email' => [
                'is_unique' => 'This email address is already taken by another user.',
            ],
            'role_id' => [
                'is_not_unique' => 'The selected role does not exist.',
            ],
        ];

        // Password is optional on update — only validate if provided
        $password = $this->request->getPost('password');
        if (! empty($password)) {
            $rules['password'] = 'min_length[8]';
        }

        if (! $this->validate($rules, $messages)) {
            return redirect()->back()
                             ->withInput()
                             ->with('errors', $this->validator->getErrors());
        }

        // ── Build update payload ─────────────────────────────
        $payload = [
            'name'    => $this->request->getPost('name'),
            'email'   => $this->request->getPost('email'),
            'role_id' => $this->request->getPost('role_id'),
        ];

        // Re-hash only when a new password was submitted
        if (! empty($password)) {
            $payload['password'] = password_hash($password, PASSWORD_BCRYPT);
        }

        $this->userModel->update($id, $payload);

        return redirect()->to('/admin/users')
                         ->with('success', 'User updated successfully.');
    }

    // ─────────────────────────────────────────────────────────
    //  DELETE (soft)
    // ─────────────────────────────────────────────────────────

    /**
     * POST /admin/users/delete/{id}
     * Soft-delete the user (sets deleted_at, does not remove the row).
     */
    public function delete($id)
    {
        // Verify tenant ownership before deletion
        $this->verifyTenantOwnership((int) $id, \App\Models\UserModel::class);
        $user = $this->userModel->find($id);

        if (! $user) {
            return redirect()->to('/admin/users')
                             ->with('error', 'User not found.');
        }

        $this->userModel->delete($id);

        return redirect()->to('/admin/users')
                         ->with('success', 'User deleted successfully.');
    }
}
