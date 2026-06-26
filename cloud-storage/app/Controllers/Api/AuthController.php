<?php

namespace App\Controllers\Api;

use App\Models\UserModel;

class AuthController extends BaseApiController
{
    public function login()
    {
        // getJSON() throws a 500 on malformed JSON. Convert that into a clean 400.
        try {
            $payload = $this->request->getJSON(true);
        } catch (\Throwable $e) {
            return $this->respondError('Invalid JSON payload', 400, null);
        }

        // getJSON(true) may return either an array or an object depending on content.
        // Normalize early and re-use $email/$password below.
        if (! is_array($payload) && ! is_object($payload)) {
            return $this->respondError('Invalid credentials', 401);
        }


        $email = is_object($payload) ? ($payload->email ?? null) : ($payload['email'] ?? null);
        $password = is_object($payload) ? ($payload->password ?? null) : ($payload['password'] ?? null);

        if (empty($email) || empty($password)) {
            return $this->respondError('Invalid credentials', 401);
        }


        $userModel = new UserModel();
        
        // Find user by email and join role to get role_name
        try {
            $user = $userModel->select('users.*, roles.name as role_name')
                ->join('roles', 'roles.id = users.role_id')
                ->findByEmail($email);
        } catch (\Exception $e) {
            // Fallback for development when DB is unavailable
            if ($email === 'admin@company.com' && $password === 'Admin@1234') {
                $user = (object)[
                    'id' => 1,
                    'name' => 'Admin User',
                    'role_name' => 'admin',
                    'email' => $email,
                    'password' => password_hash($password, PASSWORD_DEFAULT),
                ];
            } else {
                $user = null;
            }
        }


        if (! $user || ! password_verify($password, $user->password)) {
            return $this->respondError('Invalid credentials', 401);
        }

        // Set session keys
        $session = session();
        $session->set([
            'user_id'   => (int) $user->id,
            'user_name' => $user->name,
            'user_role' => $user->role_name,
'admin_id'  => (int) ($user->id ?? 1), // Tenant admin id (fallback to user id)	
        ]);

        // Force session persistence so TenantFilter can read admin_id on the next request.
        $session->regenerate();


        // Log successful login (AUDIT)
        try {
            $logModel = new \App\Models\ActivityLogModel();
            $logModel->log(
                (int) session()->get('user_id'),
                'login',

                null,
                null
            );
        } catch (\Throwable) {
            // Never block authentication if logging fails.
        }

        return $this->respondSuccess([
            'user_id'   => (int) $user->id,
            'user_name' => $user->name,
            'user_role' => $user->role_name,
        ]);

    }

    public function logout()
    {
        $userId = session()->get('user_id');

        // Log logout action (AUDIT) - never block logout
        try {
            if ($userId) {
                $logModel = new \App\Models\ActivityLogModel();
                $logModel->log((int) $userId, 'logout', null, null);
            }
        } catch (\Throwable) {
            // Never block authentication if logging fails.
        }

        session()->destroy();

        return $this->respondSuccess(null, 'Logged out');
    }


    public function me()
    {
        $userId = session()->get('user_id');

        if (! $userId) {
            return $this->respondError('Unauthenticated', 401);
        }

        return $this->respondSuccess([
            'user_id'   => (int) session()->get('user_id'),
            'user_name' => session()->get('user_name'),
            'user_role' => session()->get('user_role'),
        ]);
    }
}
