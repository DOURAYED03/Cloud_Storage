<?php

namespace App\Filters;

use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * AuthFilter
 *
 * Ensures the visitor has an active session with a user_id.
 * If not, they are redirected to the login page.
 */
class AuthFilter implements FilterInterface
{
    /**
     * Check for an authenticated session before the controller runs.
     *
     * @param RequestInterface $request
     * @param array|null       $arguments
     *
     * @return \CodeIgniter\HTTP\RedirectResponse|void
     */
    public function before(RequestInterface $request, $arguments = null)
    {
        // Always allow CORS preflight requests to pass through.
        // Browsers send OPTIONS before the actual request when custom headers/credentials are used.
        if (strtoupper($request->getMethod()) === 'OPTIONS') {
            return;
        }

        $session = service('session');

        if (! $session->has('user_id')) {
            // Never redirect for API calls.
            // API routes must return JSON so the browser can receive proper CORS headers.
            if ($this->isApiRequest($request)) {
                // Prepare JSON error response and ensure CORS headers are present
                $response = service('response')
                    ->setStatusCode(401)
                    ->setJSON(['status' => 'error', 'message' => 'Unauthenticated']);

                // Echo back the Origin header if present (required when credentials are used)
                $origin = $request->getHeaderLine('Origin');
                if ($origin) {
                    $response = $response->setHeader('Access-Control-Allow-Origin', $origin);
                    $response->setHeader('Vary', 'Origin');
                } else {
                    $response = $response->setHeader('Access-Control-Allow-Origin', '*');
                }

                $response = $response->setHeader('Access-Control-Allow-Credentials', 'true')
                    ->setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
                    ->setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');

                return $response;
            }

            return redirect()->to('/login');

        }
    }




    /**
     * Nothing to do after the controller finishes.
     *
     * @param RequestInterface  $request
     * @param ResponseInterface $response
     * @param array|null        $arguments
     *
     * @return void
     */
    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        // No post-processing needed.
    }

    private function isApiRequest(RequestInterface $request): bool
    {
        $path = $request->getUri()->getPath();

        return str_contains($path, '/api/')
            || str_starts_with($path, 'api/')
            || $path === 'api';
    }
}
