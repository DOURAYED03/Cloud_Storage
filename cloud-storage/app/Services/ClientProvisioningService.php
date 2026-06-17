<?php

namespace App\Services;

use App\Models\CompanyTypeFolderTemplateModel;
use App\Models\CompanyTypeModel;
use App\Models\FolderModel;
use App\Models\PermissionModel;
use CodeIgniter\Database\ConnectionInterface;
use Config\Database;

/**
 * ClientProvisioningService
 *
 * Central provisioning layer for creating a client tenant-side:
 * - creates `clients` row
 * - creates a `users` row (role = client)
 * - clones folder templates (company_type_folders) into `folders`
 * - creates permissions rows for the new client user on those folders
 */
class ClientProvisioningService
{
    private ConnectionInterface $db;

    public function __construct()
    {
        $this->db = Database::connect();
    }

    private function roleId(string $roleName): int
    {
        $row = $this->db->table('roles')
            ->select('id')
            ->where('name', $roleName)
            ->get()
            ->getRowArray();

        return (int) ($row['id'] ?? 0);
    }

    /**
     * Provision a new client.
     *
     * @param array $payload Expected keys:
     *   - name (client name)
     *   - email (client user email)
     *   - password (client user password)
     *   - company_type_id (template selection)
     */
    public function provision(array $payload): array
    {
        $adminId = (int) session('admin_id');
        if ($adminId <= 0) {
            return ['success' => false, 'message' => 'Unauthorized tenant context'];
        }

        $clientName = trim((string) ($payload['name'] ?? ''));
        $companyTypeId = (int) ($payload['company_type_id'] ?? 0);
        $email = strtolower(trim((string) ($payload['email'] ?? '')));
        $password = (string) ($payload['password'] ?? '');

        if ($clientName === '') {
            return ['success' => false, 'message' => 'Client name is required'];
        }
        if ($companyTypeId <= 0) {
            return ['success' => false, 'message' => 'company_type_id is required'];
        }
        if ($email === '') {
            return ['success' => false, 'message' => 'Email is required'];
        }
        if ($password === '' || strlen($password) < 8) {
            return ['success' => false, 'message' => 'Password must be at least 8 characters'];
        }

        // Validate company type is tenant-owned.
        $companyType = (new CompanyTypeModel())->find($companyTypeId);
        if (! $companyType) {
            return ['success' => false, 'message' => 'Company type not found'];
        }

        $clientRoleId = $this->roleId('client');
        if ($clientRoleId <= 0) {
            return ['success' => false, 'message' => 'Client role not configured'];
        }

        // Idempotency protection: prevent duplicate onboarding by email.
        $existingUser = $this->db->table('users')
            ->select('id')
            ->where('email', $email)
            ->get()
            ->getRowArray();

        $existingClient = $this->db->table('clients')
            ->select('id')
            ->where('email', $email)
            ->get()
            ->getRowArray();

        if (! empty($existingUser['id']) || ! empty($existingClient['id'])) {
            return [
                'success' => false,
                'message' => 'A client/user with this email already exists',
                'existing_user_id' => (int) ($existingUser['id'] ?? 0),
                'existing_client_id' => (int) ($existingClient['id'] ?? 0),
            ];
        }

        $templateModel = new CompanyTypeFolderTemplateModel();
        $templates = $templateModel->getTemplatesByCompanyType($companyTypeId);

        if (empty($templates)) {
            return [
                'success' => false,
                'message' => 'No folder templates exist for this company type',
            ];
        }

        $folderModel = new FolderModel();
        $permissionModel = new PermissionModel();

        // Single atomic transaction block.
        $this->db->transBegin();

        try {
            // 1) Create client row
            $this->db->table('clients')->insert([
                'name' => $clientName,
                'email' => $email,
                'owner_id' => null,
                'company_type_id' => $companyTypeId,
                'created_by' => $adminId,
            ]);
            $clientId = (int) $this->db->insertID();

            // 2) Create client user row
            $this->db->table('users')->insert([
                'name' => $clientName,
                'email' => $email,
                'password' => password_hash($password, PASSWORD_BCRYPT),
                'role_id' => $clientRoleId,
                'created_by' => $adminId,
            ]);
            $userId = (int) $this->db->insertID();

            // 3) Clone templates into folders + create permissions
            $idMap = [];
            foreach ($templates as $tpl) {
                $tplId = (int) $tpl->id;
                $parentTpl = $tpl->parent_id !== null ? (int) $tpl->parent_id : null;
                $newParentId = $parentTpl !== null ? ($idMap[$parentTpl] ?? null) : null;

                $folderModel->insert([
                    'name' => (string) $tpl->name,
                    'parent_folder_id' => $newParentId,
                    'owner_id' => $userId,
                ]);
                $newFolderId = (int) $folderModel->getInsertID();
                $idMap[$tplId] = $newFolderId;

                $permissionModel->insert([
                    'user_id' => $userId,
                    'folder_id' => $newFolderId,
                    'can_view' => 1,
                    'can_upload' => 0,
                    'can_download' => 1,
                ]);
            }

            $this->db->transCommit();

            return [
                'success' => true,
                'client_id' => $clientId,
                'user_id' => $userId,
            ];
        } catch (\Throwable $e) {
            $this->db->transRollback();
            log_message('error', 'ClientProvisioningService provisioning failed: ' . $e->getMessage());

            return [
                'success' => false,
                'message' => 'Provisioning failed',
            ];
        }
    }
}

