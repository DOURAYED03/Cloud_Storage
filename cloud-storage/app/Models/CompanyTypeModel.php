<?php

namespace App\Models;

/**
 * CompanyTypeModel
 *
 * Manages `company_types` table.
 * Tenant-scoped by `created_by`.
 */
class CompanyTypeModel extends TenantModel
{
    protected $table = 'company_types';
    protected $primaryKey = 'id';

    protected $useTimestamps = false;

    protected $allowedFields = [
        'name',
    ];
}

