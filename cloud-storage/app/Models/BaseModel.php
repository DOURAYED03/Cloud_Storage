<?php

namespace App\Models;

use CodeIgniter\Model;

/**
 * BaseModel
 *
 * Shared configuration for every model in the application.
 * Enables automatic timestamps and soft-deletes so individual
 * models only need to declare their own table and allowed fields.
 */
abstract class BaseModel extends \CodeIgniter\Model
{
    public function __construct()
    {
        parent::__construct();
        if (!in_array('created_by', $this->allowedFields)) {
            $this->allowedFields[] = 'created_by';
        }
    }
    /**
    * Retrieves the current admin ID from the session.
    */
    protected function currentAdminId()
    {
        return session('admin_id');
    }

    // Tenant isolation is intentionally NOT applied in BaseModel.
    // Use TenantModel for tenant-scoped business entities.

    // ----- Override CRUD methods (non-tenant-scoped defaults) -----

    public function find($id = null)
    {
        $builder = $this->builder();
        return $builder->where($this->primaryKey, $id)->get()->getRow();
    }

    public function findAll(?int $limit = null, int $offset = 0)
    {
        $builder = $this->builder();
        if ($limit !== null && $limit > 0) {
            $builder->limit($limit, $offset);
        }
        return $builder->get()->getResult();
    }

    public function insert($row = null, bool $returnID = true)
    {
        // Ensure created_by is set server‑side
        if (is_array($row)) {
            $row['created_by'] = $this->currentAdminId();
        } elseif (is_object($row)) {
            $row->created_by = $this->currentAdminId();
        }
        return parent::insert($row, $returnID);
    }

    public function update($id = null, $row = null): bool
    {
        $builder = $this->builder();
        $builder->where($this->primaryKey, $id);
        return $builder->set($row)->update();
    }

    public function delete($id = null, bool $purge = false): bool
    {
        $builder = $this->builder();
        $builder->where($this->primaryKey, $id);
        return $builder->delete();
    }

    // Apply tenant filter automatically on all find queries


    /**
     * Adds a where clause for the current admin (tenant).
     */
    protected function addTenantScope(array $data)
    {
        // Retrieve admin ID from session; adjust if you use JWT or other auth.
        $adminId = session('admin_id');
        if ($adminId) {
            $data['where'][] = ['created_by', $adminId];
        }
        return $data;
    }
}