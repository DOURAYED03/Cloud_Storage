<?php

namespace App\Filters;

use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * RoleFilter
 *
 * Restricts access to routes based on the user's role.
 * Allowed roles are passed as filter arguments, e.g.:
 *   'filter' => 'role:admin,employee'
 */
class RoleFilter implements FilterInterface
{
    /**
     * Verify the authenticated user holds one of the allowed roles.
     *
     * @param RequestInterface $request
     * @param array|null       $arguments  List of allowed role names.
     *
     * @return \CodeIgniter\HTTP\RedirectResponse|void
     */
    public function before(RequestInterface $request, $arguments = null)
    {
        $session  = service('session');
        $userRole = $session->get('user_role');

        // If no arguments were supplied every role is implicitly allowed.
        if (empty($arguments)) {
            return;
        }

        // Check the user's role against the whitelist.
        if (! in_array($userRole, $arguments, true)) {
            $path = $request->getUri()->getPath();
            $isApi = str_contains($path, '/api/');

            if ($isApi) {
                // Prepare JSON error response with CORS headers
                $response = service('response')
                    ->setStatusCode(403)
                    ->setJSON(['status' => 'error', 'message' => 'Forbidden']);
                $origin = $request->getHeaderLine('Origin');
                if ($origin) {
                    $response = $response->setHeader('Access-Control-Allow-Origin', $origin);
                } else {
                    $response = $response->setHeader('Access-Control-Allow-Origin', '*');
                }
                $response = $response->setHeader('Access-Control-Allow-Credentials', 'true')
                    ->setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
                    ->setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
                return $response;
            }

            return redirect()->to('/unauthorized')->with('status_code', 403);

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
}
