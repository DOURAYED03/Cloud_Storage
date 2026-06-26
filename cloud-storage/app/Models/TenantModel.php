<?php

namespace App\Models;

/**
 * TenantModel
 *
 * Applies tenant isolation based on `created_by = session('admin_id')`.
 * Intended to be used only by tenant-owned business models.
 */
abstract class TenantModel extends BaseModel
{
    /**
     * Apply tenant filter only for tenant-scoped models.
     */
    protected function applyTenantFilter($builder, bool $allowGlobal = true)
    {
        $adminId = $this->currentAdminId();
        $userRole = session('user_role');
        $userId   = session('user_id');

        $table = $this->table ?? null;
        if (! $table) {
            $table = 'folders';
        }

        // For non-admin API users (client/employee), tenant isolation must be enforced
        // via permissions tables (PermissionModel), not via created_by.
        // created_by is tenant/admin ownership metadata.
        if ($userRole !== 'admin' && $userId) {
            // Do not apply created_by scoping here.
            return;
        }


        if ($adminId) {
            if ($allowGlobal) {
                // Read: allow rows owned by admin OR global rows.
                $builder->groupStart()
                    ->where($table . '.created_by', $adminId)
                    ->orWhere($table . '.created_by', null)
                    ->groupEnd();
            } else {
                // Write/Update/Delete: restrict to admin-owned only.
                $builder->where($table . '.created_by', $adminId);
            }
        } else {
            // No admin in session: only allow global rows when allowed.
            if ($allowGlobal) {
                $builder->where($table . '.created_by', null);
            }
        }
    }

    public function find($id = null)
    {
        $builder = $this->builder();
        $this->applyTenantFilter($builder, true);

        return $builder->where($this->primaryKey, $id)->get()->getRow();
    }

    public function findAll(?int $limit = null, int $offset = 0)
    {
        $builder = $this->builder();
        $this->applyTenantFilter($builder, true);
        if ($limit !== null && $limit > 0) {
            $builder->limit($limit, $offset);
        }
        return $builder->get()->getResult();
    }

    public function update($id = null, $row = null): bool
    {
        $builder = $this->builder();
        // For updates, do NOT include global records; restrict to admin-owned rows
        $this->applyTenantFilter($builder, false);
        $builder->where($this->primaryKey, $id);
        return $builder->set($row)->update();
    }

    public function delete($id = null, bool $purge = false): bool
    {
        $builder = $this->builder();
        // For deletes, do NOT include global records; restrict to admin-owned rows
        $this->applyTenantFilter($builder, false);
        $builder->where($this->primaryKey, $id);
        return $builder->delete();
    }

}

