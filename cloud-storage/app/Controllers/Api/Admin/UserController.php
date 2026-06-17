<?php

namespace App\Controllers\Api\Admin;

use App\Controllers\Api\BaseApiController;
use App\Models\UserModel;
use Config\Database;
use Config\Services;

class UserController extends BaseApiController
{
    private function isValidRoleName(string $role): bool
    {
        return in_array($role, ['employee', 'client', 'admin'], true);
    }

    private function roleId(string $role): int
    {
        $row = Database::connect()
            ->table('roles')
            ->select('id')
            ->where('name', $role)
            ->get()
            ->getRowArray();

        return (int) ($row['id'] ?? 0);
    }

    private function sanitizeUser(object|array $user): array
    {
        $u = is_array($user) ? $user : (array) $user;

        return [
            'id'         => (int) ($u['id'] ?? 0),
            'name'       => (string) ($u['name'] ?? ''),
            'email'      => (string) ($u['email'] ?? ''),
            'role_name'  => (string) ($u['role_name'] ?? ''),
            'created_at' => $u['created_at'] ?? null,
            'updated_at' => $u['updated_at'] ?? null,
        ];
    }

    /**
     * Resolve the role name for a user id.
     */
    private function getRoleNameForUser(int $userId): string
    {
        $row = Database::connect()
            ->table('roles')
            ->select('roles.name')
            ->join('users', 'users.role_id = roles.id')
            ->where('users.id', $userId)
            ->get()
            ->getRowArray();

        return (string) ($row['name'] ?? '');
    }

    private function listUsers(?string $roleFilter = null): array
    {
        $adminId = (int) session('admin_id');

        // Admins may ONLY see:
        // - their own admin account (users.id = admin user_id)
        // - non-admin users they created (employees and clients)
        // This intentionally excludes other admins.
        $builder = Database::connect()
            ->table('users')
            ->select('users.id, users.name, users.email, roles.name AS role_name, users.created_at, users.updated_at')
            ->join('roles', 'roles.id = users.role_id')
            ->where('users.deleted_at', null)
            ->orderBy('users.created_at', 'DESC');

        // Tenant isolation:
        // - admin rows: created_by must match (if model uses created_by for admin too)
        // - employee/client rows: created_by must match
        // Exclude other admins regardless of roleFilter.
        $builder->groupStart()
            ->where('users.id', $adminId)
            ->orGroupStart()
                ->where('users.created_by', $adminId)
                ->whereIn('roles.name', ['employee', 'client'])
            ->groupEnd()
            ->groupEnd();

        if ($roleFilter !== null) {
            // Enforce role filter *within* the already restricted tenant set
            $builder->where('roles.name', $roleFilter);

            // Still block showing other admins: if caller asked for admin role,
            // only allow the current admin's own row.
            if ($roleFilter === 'admin') {
                $builder->where('users.id', $adminId);
            }
        }

        $users = $builder->get()->getResultArray();
        return ['users' => array_map([$this, 'sanitizeUser'], $users)];
    }

    // GET /api/admin/users
    public function index()
    {
        $role = $this->request->getGet('role');
        $role = is_string($role) ? strtolower(trim($role)) : null;

        if ($role !== null && $role !== '' && ! $this->isValidRoleName($role)) {
            return $this->respondError('Invalid role filter.', 422);
        }

        return $this->respondSuccess($this->listUsers($role ?: null));
    }

    // POST /api/admin/users/store
    public function store()
    {
        $payload = $this->request->getJSON(true);

        if (! is_array($payload)) {
            return $this->respondError('Invalid JSON payload.', 400);
        }

        $role = strtolower((string) ($payload['role'] ?? ''));

        if (! $this->isValidRoleName($role)) {
            return $this->respondError('Invalid role. Allowed: employee, client, admin', 422);
        }

        $rules = [
            'name'     => 'required|min_length[3]|max_length[255]',
            'email'    => 'required|valid_email|max_length[255]|is_unique[users.email]',
            'password' => 'required|min_length[8]',
        ];

        if (! $this->validate($rules)) {
            return $this->respondError('Validation failed', 422, $this->validator->getErrors());
        }

        $roleId = $this->roleId($role);

        if ($roleId <= 0) {
            return $this->respondError('Role not found.', 422);
        }

        $userModel = new UserModel();

        // keep plain password for email only
        $plainPassword = (string) ($payload['password'] ?? '');

        // INSERT USER
        $insertOk = $userModel->insert([
            'name'     => (string) ($payload['name'] ?? ''),
            'email'    => (string) ($payload['email'] ?? ''),
            'password' => password_hash($plainPassword, PASSWORD_BCRYPT),
            'role_id'  => $roleId,
        ]);

        if (! $insertOk) {
            return $this->respondError('Failed to create user.', 500);
        }

        $newId = (int) $userModel->getInsertID();

        // FETCH USER
        $row = Database::connect()
            ->table('users')
            ->select('users.id, users.name, users.email, roles.name AS role_name, users.created_at, users.updated_at')
            ->join('roles', 'roles.id = users.role_id')
            ->where('users.id', $newId)
            ->get()
            ->getRowArray();

        // SAFE EMAIL CALL (never breaks API; no rollback on failure)
        $this->sendUserCredentialsEmail(
            (string) ($payload['email'] ?? ''),
            (string) ($payload['name'] ?? ''),
            $plainPassword
        );

        return $this->respondSuccess([
            'user' => $this->sanitizeUser($row)
        ], 'User created');
    }

    // POST /api/admin/users/update/{id}
    public function update(int $id)
    {
        $adminId = (int) session('admin_id');

        $userModel = new UserModel();
        $existing = $userModel->find($id);

        if (! $existing) {
            return $this->respondError('User not found.', 404);
        }

        // Ownership validation: admins can only update their own row
        // or non-admin users created by them.
        $existingCreatedBy = (int) ($existing->created_by ?? 0);
        $existingRoleName  = $this->getRoleNameForUser((int) $existing->id);

        $isOwnAdmin       = ((int) $existing->id === $adminId);
        $isOwnedTenantUser = ($existingCreatedBy === $adminId && in_array($existingRoleName, ['employee', 'client'], true));

        if (! $isOwnAdmin && ! $isOwnedTenantUser) {
            return $this->respondError('Forbidden: tenant mismatch', 403);
        }

        $payload = $this->request->getJSON(true);

        if (! is_array($payload)) {
            return $this->respondError('Invalid JSON payload.', 400);
        }

        $role = strtolower((string) ($payload['role'] ?? ''));

        if (! $this->isValidRoleName($role)) {
            return $this->respondError('Invalid role. Allowed: employee, client, admin', 422);
        }

        $rules = [
            'name'  => 'required|min_length[3]|max_length[255]',
            'email' => "required|valid_email|max_length[255]|is_unique[users.email,id,{$id}]",
        ];

        if (! empty($payload['password'])) {
            $rules['password'] = 'min_length[8]';
        }

        if (! $this->validate($rules)) {
            return $this->respondError('Validation failed', 422, $this->validator->getErrors());
        }

        $roleId = $this->roleId($role);

        if ($roleId <= 0) {
            return $this->respondError('Role not found.', 422);
        }

        $updatePayload = [
            'name'    => (string) ($payload['name'] ?? ''),
            'email'   => (string) ($payload['email'] ?? ''),
            'role_id' => $roleId,
        ];

        if (! empty($payload['password'])) {
            $updatePayload['password'] = password_hash((string) $payload['password'], PASSWORD_BCRYPT);
        }

        $userModel->update($id, $updatePayload);

        $row = Database::connect()
            ->table('users')
            ->select('users.id, users.name, users.email, roles.name AS role_name, users.created_at, users.updated_at')
            ->join('roles', 'roles.id = users.role_id')
            ->where('users.id', $id)
            ->get()
            ->getRowArray();

        return $this->respondSuccess([
            'user' => $this->sanitizeUser($row)
        ], 'User updated');
    }

    // POST /api/admin/users/delete/{id}
    public function delete(int $id)
    {
        $adminId = (int) session('admin_id');

        $userModel = new UserModel();
        $existing = $userModel->find($id);

        if (! $existing) {
            return $this->respondError('User not found.', 404);
        }

        $existingCreatedBy = (int) ($existing->created_by ?? 0);
        $existingRoleName  = $this->getRoleNameForUser((int) $existing->id);

        $isOwnAdmin        = ((int) $existing->id === $adminId);
        $isOwnedTenantUser = ($existingCreatedBy === $adminId && in_array($existingRoleName, ['employee', 'client'], true));

        if (! $isOwnAdmin && ! $isOwnedTenantUser) {
            return $this->respondError('Forbidden: tenant mismatch', 403);
        }

        $userModel->delete($id);

        return $this->respondSuccess(null, 'User deleted');
    }

    // EMAIL FUNCTION (SAFE + PRODUCTION READY)
    private function sendUserCredentialsEmail(string $email, string $name, string $password): void
    {
        try {
            $mail = Services::email();
            $config = config('Email');

            $fromEmail = $config->fromEmail ?? 'no-reply@cloudstorage.com';
            $fromName  = $config->fromName ?? 'Cloud Storage';

            $mail->setFrom($fromEmail, $fromName);
            $mail->setTo($email);
            $mail->setSubject('Your Account Credentials');

            $message = "
                <html>
                <body>
                    <h2>Hello {$name},</h2>
                    <p>Your account has been created successfully.</p>
                    <p><b>Email:</b> {$email}</p>
                    <p><b>Password:</b> {$password}</p>
                    <br>
                    <p>Please change your password after login.</p>
                </body>
                </html>
            ";

            $mail->setMailType('html');
            $mail->setMessage($message);

            if (! $mail->send()) {
                log_message('error', 'Email failed: ' . print_r($mail->printDebugger(['headers', 'subject']), true));
            }
        } catch (\Throwable $e) {
            log_message('error', 'Email exception: ' . $e->getMessage());
        }
    }
}
