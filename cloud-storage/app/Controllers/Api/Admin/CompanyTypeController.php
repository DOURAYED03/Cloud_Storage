<?php

namespace App\Controllers\Api\Admin;

use App\Controllers\Api\BaseApiController;
use App\Models\CompanyTypeFolderTemplateModel;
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

    public function store()
    {
        $payload = $this->request->getJSON(true) ?: $this->request->getPost();
        $name = trim((string) ($payload['name'] ?? ''));

        if ($name === '') {
            return $this->respondError('Template name is required', 422);
        }

        $model = new CompanyTypeModel();
        $existing = array_filter($model->findAll(), static function ($type) use ($name) {
            return strcasecmp((string) $type->name, $name) === 0;
        });

        if (! empty($existing)) {
            return $this->respondError('A template with this name already exists', 422);
        }

        $id = $model->insert(['name' => $name]);

        return $this->respondSuccess($model->find((int) $id), 'Template created', 201);
    }

    public function folderTemplates(int $companyTypeId)
    {
        $companyType = (new CompanyTypeModel())->find($companyTypeId);
        if (! $companyType) {
            return $this->respondError('Company type not found', 404);
        }

        $templates = (new CompanyTypeFolderTemplateModel())->getTemplatesByCompanyType($companyTypeId);

        return $this->respondSuccess($templates, 'Folder templates fetched');
    }

    public function storeFolderTemplate(int $companyTypeId)
    {
        $companyType = (new CompanyTypeModel())->find($companyTypeId);
        if (! $companyType) {
            return $this->respondError('Company type not found', 404);
        }

        $payload = $this->request->getJSON(true) ?: $this->request->getPost();
        $name = trim((string) ($payload['name'] ?? ''));
        $parentId = isset($payload['parent_id']) && $payload['parent_id'] !== ''
            ? (int) $payload['parent_id']
            : null;

        if ($name === '') {
            return $this->respondError('Folder template name is required', 422);
        }

        $model = new CompanyTypeFolderTemplateModel();

        if ($parentId !== null) {
            $parent = $model->find($parentId);
            if (! $parent || (int) $parent->company_type_id !== $companyTypeId) {
                return $this->respondError('Parent folder template is invalid', 422);
            }
        }

        $id = $model->insert([
            'company_type_id' => $companyTypeId,
            'name' => $name,
            'parent_id' => $parentId,
        ]);

        return $this->respondSuccess($model->find((int) $id), 'Folder template created', 201);
    }

    public function updateFolderTemplate(int $templateId)
    {
        $model = new CompanyTypeFolderTemplateModel();
        $template = $model->find($templateId);
        if (! $template) {
            return $this->respondError('Folder template not found', 404);
        }

        $payload = $this->request->getJSON(true) ?: $this->request->getRawInput();
        $name = trim((string) ($payload['name'] ?? ''));
        $parentId = isset($payload['parent_id']) && $payload['parent_id'] !== ''
            ? (int) $payload['parent_id']
            : null;

        if ($name === '') {
            return $this->respondError('Folder template name is required', 422);
        }

        if ($parentId === $templateId) {
            return $this->respondError('A folder template cannot be its own parent', 422);
        }

        if ($parentId !== null) {
            $parent = $model->find($parentId);
            if (! $parent || (int) $parent->company_type_id !== (int) $template->company_type_id) {
                return $this->respondError('Parent folder template is invalid', 422);
            }

            if ($this->isDescendantTemplate($parentId, $templateId, $model)) {
                return $this->respondError('A folder template cannot be moved inside one of its children', 422);
            }
        }

        $model->updateVisibleTemplate($templateId, [
            'name' => $name,
            'parent_id' => $parentId,
        ]);

        return $this->respondSuccess($model->find($templateId), 'Folder template updated');
    }

    public function deleteFolderTemplate(int $templateId)
    {
        $model = new CompanyTypeFolderTemplateModel();
        $template = $model->find($templateId);
        if (! $template) {
            return $this->respondError('Folder template not found', 404);
        }

        $children = $model->where('parent_id', $templateId)->countAllResults();
        if ($children > 0) {
            return $this->respondError('Delete child folder templates first', 422);
        }

        $model->deleteVisibleTemplate($templateId);

        return $this->respondSuccess(null, 'Folder template deleted');
    }

    private function isDescendantTemplate(int $candidateId, int $templateId, CompanyTypeFolderTemplateModel $model): bool
    {
        $current = $model->find($candidateId);

        while ($current && $current->parent_id !== null) {
            $parentId = (int) $current->parent_id;
            if ($parentId === $templateId) {
                return true;
            }

            $current = $model->find($parentId);
        }

        return false;
    }
}
?>
