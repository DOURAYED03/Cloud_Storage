<?php

namespace App\Models;

/**
 * CompanyTypeFolderTemplateModel
 *
 * Manages folder templates per company type.
 * Tenant-scoped by `created_by`.
 */
class CompanyTypeFolderTemplateModel extends TenantModel
{
    protected $table = 'company_type_folders';
    protected $primaryKey = 'id';

    protected $useTimestamps = false;

    protected $allowedFields = [
        'company_type_id',
        'name',
        'parent_id',
    ];

    /**
     * Fetch all templates for a given company type.
     * Returned in parent-first order (best-effort).
     */
    public function getTemplatesByCompanyType(int $companyTypeId): array
    {
        return $this->where('company_type_id', $companyTypeId)
            ->orderBy('parent_id', 'ASC')
            ->orderBy('name', 'ASC')
            ->findAll();
    }

    public function updateVisibleTemplate(int $id, array $row): bool
    {
        $builder = $this->builder();
        $this->applyTenantFilter($builder, true);

        return $builder
            ->where($this->primaryKey, $id)
            ->set($row)
            ->update();
    }

    public function deleteVisibleTemplate(int $id): bool
    {
        $builder = $this->builder();
        $this->applyTenantFilter($builder, true);

        return $builder
            ->where($this->primaryKey, $id)
            ->delete();
    }
}

