<?php

namespace App\Filters;

use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;
use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\Config\Services;

class TenantFilter implements FilterInterface
{
    /**
     * Check that an admin is authenticated and set adminId on request.
     */
    public function before(RequestInterface $request, $arguments = null)
    {
        // This project uses API endpoints for multiple roles:
        // - admin endpoints
        // - client endpoints
        // - employee endpoints
        //
        // Client/employee API calls should NOT require `admin_id`.
        // `admin_id` is only meaningful for tenant-scoped admin endpoints.
        $path = $request->getUri()->getPath();
        if (str_contains($path, '/api/')) {
            return;
        }

        $adminId = session('admin_id');
        if (! $adminId) {
            return Services::response()
                ->setStatusCode(403)
                ->setJSON([
                    'status' => 'error',
                    'message' => 'Forbidden: tenant not identified',
                    'admin_id' => session('admin_id'),
                    'user_id' => session('user_id'),
                    'user_role' => session('user_role'),
                ]);
        }

        $request->adminId = $adminId;
    }


    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        // No post‑processing needed
    }
}
