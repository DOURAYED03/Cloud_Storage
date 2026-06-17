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
        $adminId = session('admin_id');
        if (!$adminId) {
            // Not authenticated – return 403 JSON response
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
        // Attach adminId to request for downstream use if needed
        $request->adminId = $adminId;
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        // No post‑processing needed
    }
}
