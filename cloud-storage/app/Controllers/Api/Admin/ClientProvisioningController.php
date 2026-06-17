<?php

namespace App\Controllers\Api\Admin;

use App\Controllers\Api\BaseApiController;
use App\Models\CompanyTypeModel;

use App\Models\FolderModel;
use App\Models\PermissionModel;
use App\Services\ClientProvisioningService;

class ClientProvisioningController extends BaseApiController
{
    /**
     * POST /api/admin/clients/provision
     * JSON wrapper around ClientProvisioningService.
     */
    public function provision()
    {
        $payload = $this->request->getJSON(true);

        if (! is_array($payload)) {
            return $this->respondError('Invalid JSON payload.', 400);
        }

        $required = ['name', 'email', 'password', 'company_type_id'];
        foreach ($required as $k) {
            if (! array_key_exists($k, $payload) || $payload[$k] === '' || $payload[$k] === null) {
                return $this->respondError("Missing required field: {$k}", 422);
            }
        }

        $service = new ClientProvisioningService();
        $result = $service->provision([
            'name' => (string) $payload['name'],
            'email' => (string) $payload['email'],
            'password' => (string) $payload['password'],
            'company_type_id' => (int) $payload['company_type_id'],
        ]);

        if (empty($result['success'])) {
            return $this->respondError((string) ($result['message'] ?? 'Provisioning failed'), 400);
        }

        $clientId = (int) ($result['client_id'] ?? 0);
        $userId   = (int) ($result['user_id'] ?? 0);
        $companyTypeId = (int) $payload['company_type_id'];

        // Build folder preview from the freshly created permissions/folders.
        // The goal is to return the same hierarchy as templates, but using
        // the real generated folders.
        $permissionModel = new PermissionModel();
        $folderModel     = new FolderModel();

        // Fetch folders user can view
        // Note: PermissionModel extends BaseModel (not TenantModel), so it won't auto-scope by created_by.
        // Here we only return folders that are reachable via the permission rows the new user received.
        $perms = $permissionModel->select('folder_id')
            ->where('user_id', $userId)
            ->where('can_view', 1)
            ->findAll();


        $folderIds = [];
        foreach ($perms as $p) {
            if (! empty($p->folder_id)) {
                $folderIds[] = (int) $p->folder_id;
            }
        }

        $folders = [];
        if (! empty($folderIds)) {
            $folders = $folderModel
                ->whereIn('id', $folderIds)
                ->findAll();
        }

        // Convert to adjacency map for hierarchy.
        $byId = [];
        foreach ($folders as $f) {
            $byId[(int) $f->id] = [
                'id' => (int) $f->id,
                'name' => (string) $f->name,
                'children' => [],
            ];
        }

        $roots = [];
        foreach ($folders as $f) {
            $pid = $f->parent_folder_id === null ? null : (int) $f->parent_folder_id;
            if ($pid === null || empty($byId[$pid])) {
                $roots[] = &$byId[(int) $f->id];
            } else {
                $byId[$pid]['children'][] = &$byId[(int) $f->id];
            }
        }

        // Fetch client & user details for response payload.
        $companyType = (new CompanyTypeModel())->find($companyTypeId);

        $client = null;
        $user = null;
        if ($clientId > 0) {
            $clientRow = $this->db()->table('clients')->where('id', $clientId)->get()->getRowArray();
            $client = $clientRow ?: null;
        }
        if ($userId > 0) {
            $userRow = $this->db()->table('users')->where('id', $userId)->get()->getRowArray();
            $user = $userRow ?: null;
        }

        return $this->respondSuccess([
            'client' => $client,
            'user' => $user,
            'company_type' => $companyType,
            'folders' => $roots,
        ], 'Client created successfully');
    }

    private function db()
    {
        return \Config\Database::connect();
    }
}

