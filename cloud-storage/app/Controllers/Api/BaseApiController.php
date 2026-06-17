<?php

namespace App\Controllers\Api;

use App\Controllers\BaseController;

abstract class BaseApiController extends BaseController
{
    /**
     * Return a standardized success JSON response.
     */
    protected function respondSuccess($data = null, string $message = 'Success', int $statusCode = 200)
    {
        return $this->response->setStatusCode($statusCode)->setJSON([
            'status'  => 'success',
            'message' => $message,
            'data'    => $data,
        ]);
    }

    /**
     * Return a standardized error JSON response.
     */
    protected function respondError(string $message, int $statusCode = 400, $data = null)
    {
        return $this->response->setStatusCode($statusCode)->setJSON([
            'status'  => 'error',
            'message' => $message,
            'data'    => $data,
        ]);
    }

    /**
     * Override verifyTenantOwnership to automatically set isApi = true
     */
    protected function verifyTenantOwnership(int $recordId, string $modelClass, bool $isApi = true): bool
    {
        return parent::verifyTenantOwnership($recordId, $modelClass, $isApi);
    }
}
