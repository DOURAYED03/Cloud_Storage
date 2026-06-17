<?php

namespace App\Controllers\Api\Admin;

use App\Controllers\Api\BaseApiController;
use App\Models\CompanyTypeModel;

class CompanyTypeController extends BaseApiController
{
    /**
     * GET /api/admin/company-types
     * Returns a list of all company types for the current tenant.
     */
    public function index()
    {
        // Tenant scoping is handled by the model (TenantModel) via created_by
        $model = new CompanyTypeModel();
        $types = $model->findAll();
        return $this->respondSuccess($types, 'Company types fetched');
    }
}
?>
