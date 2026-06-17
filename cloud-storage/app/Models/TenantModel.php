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
        // When an admin is present, allow records owned by that admin
        // OR global records (created_by IS NULL) for read operations.
        if ($adminId) {
            if ($allowGlobal) {
                $builder->groupStart()
                        ->where('created_by', $adminId)
                        ->orWhere('created_by', null)
                        ->groupEnd();
            } else {
                // Restrict writes/updates/deletes to admin-owned only
                $builder->where('created_by', $adminId);
            }
        } else {
            // No admin in session: only return global records when allowed
            if ($allowGlobal) {
                $builder->where('created_by', null);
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

