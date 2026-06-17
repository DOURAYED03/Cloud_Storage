<?php

namespace App\Controllers\Admin;

use App\Controllers\BaseController;
use App\Services\ClientProvisioningService;
use App\Models\CompanyTypeModel;

class ClientOnboardingController extends BaseController
{


    public function __construct()
    {
        $this->companyTypeModel = new CompanyTypeModel();
    }



    /**
     * POST /admin/clients/create
     * Validates request then delegates all provisioning to ClientProvisioningService.
     */
    public function create()
    {
        $rules = [


            'name' => 'required|min_length[3]|max_length[255]',
            'email' => 'required|valid_email|max_length[255]|is_unique[users.email]',
            'password' => 'required|min_length[8]',
            'company_type_id' => 'required|integer',
        ];


        $messages = [
            'email' => [
                'is_unique' => 'This email is already registered.',
            ],
            'company_type_id' => [
                'required' => 'company_type_id is required.',
                'integer' => 'company_type_id must be an integer.',
            ],
        ];

        if (! $this->validate($rules, $messages)) {
            return redirect()->back()
                ->withInput()
                ->with('errors', $this->validator->getErrors());
        }

        $companyTypeId = (int) $this->request->getPost('company_type_id');
        $companyType = $this->companyTypeModel->find($companyTypeId);



        if (! $companyType) {
            return redirect()->back()
                ->withInput()
                ->with('error', 'Invalid company type (or not owned by this tenant).');
        }

        $service = new ClientProvisioningService();
        $result = $service->provision([
            'name' => (string) $this->request->getPost('name'),
            'email' => (string) $this->request->getPost('email'),
            'password' => (string) $this->request->getPost('password'),
            'company_type_id' => $companyTypeId,
        ]);

        if (! empty($result['success'])) {
            return redirect()->to('/admin/dashboard')
                ->with('success', 'Client provisioned successfully.');
        }

        $msg = (string) ($result['message'] ?? 'Client provisioning failed');
        return redirect()->back()
            ->withInput()
            ->with('error', $msg);
    }
}

