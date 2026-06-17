<?php

namespace App\Filters;

use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;
use CodeIgniter\Filters\FilterInterface;

class Cors implements FilterInterface
{
    // Allowed origins – add production origins as needed
    private array $allowedOrigins = [
        'http://localhost:5173',
        'http://127.0.0.1:5173',
    ];

    public function before(RequestInterface $request, $arguments = null)
    {
        // No-op. We set headers in after() to keep behavior consistent.
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        $origin = $request->getHeaderLine('Origin');
        if ($origin && in_array($origin, $this->allowedOrigins, true)) {
            $response->setHeader('Access-Control-Allow-Origin', $origin);
            $response->setHeader('Vary', 'Origin');
        }

        $response->setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
        $response->setHeader(
            'Access-Control-Allow-Headers',
            'Content-Type, Authorization, X-Requested-With, Origin, Accept'
        );
        $response->setHeader('Access-Control-Allow-Credentials', 'true');

        // Handle preflight request
        if (strtolower($request->getMethod()) === 'options') {
            $response->setStatusCode(204);
        }
    }
}

