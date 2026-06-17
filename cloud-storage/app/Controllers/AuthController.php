<?php

namespace App\Controllers;

use App\Controllers\BaseController;

class AuthController extends BaseController
{
    protected $session;

    public function __construct()
    {
        $this->session = service('session');
    }

    /**
     * GET  /login
     * Show login form, or redirect if already logged in.
     */
    public function login()
    {
        // If user already has an active session, redirect by role
        if ($this->session->has('user_id')) {
            return redirect()->to($this->dashboardByRole($this->session->get('user_role')));
        }

        return view('auth/login');
    }

    /**
     * POST /login
     * Authenticate user with email + password.
     */
    public function attemptLogin()
    {
        // ── Validation ──────────────────────────────────────────
        $rules = [
            'email'    => 'required|valid_email',
            'password' => 'required',
        ];

        if (! $this->validate($rules)) {
            return redirect()->back()->withInput()->with('errors', $this->validator->getErrors());
        }

        $email    = $this->request->getPost('email');
        $password = $this->request->getPost('password');

        // ── Find user by email ──────────────────────────────────
        $db   = \Config\Database::connect();
        $user = $db->table('users')
                   ->select('users.id, users.name, users.email, users.password, roles.name as role')
                   ->join('roles', 'roles.id = users.role_id')
                   ->where('users.email', $email)
                   ->get()
                   ->getRow();

        // ── Verify password ─────────────────────────────────────
        if (! $user || ! password_verify($password, $user->password)) {
            return redirect()->back()->withInput()->with('error', 'Invalid credentials');
        }

        // ── Regenerate session ID (prevent session fixation) ────
        $this->session->regenerate();

        // ── Store user data in session ──────────────────────────
        $this->session->set([
            'user_id'   => $user->id,
            'user_name' => $user->name,
            'user_role' => $user->role,
            // Keep tenant identification consistent with tenant isolation checks.
            // Admin tenant checks rely on session('admin_id').
            'admin_id'  => (int) $user->id,
        ]);

        // ── Redirect to role-based dashboard ────────────────────
        return redirect()->to($this->dashboardByRole($user->role));
    }

    /**
     * GET /logout
     * Log the action, destroy session, redirect to login.
     */
    public function logout()
    {
        // ── Log the logout action ───────────────────────────────
        if ($this->session->has('user_id')) {
            $db = \Config\Database::connect();
            $db->table('activity_logs')->insert([
                'user_id'     => $this->session->get('user_id'),
                'action'      => 'logout',
                'file_id'     => null,
                'target_path' => null,
                'ip_address'  => $this->request->getIPAddress(),
                'created_at'  => date('Y-m-d H:i:s'),
            ]);
        }

        // ── Destroy session completely ──────────────────────────
        $this->session->destroy();

        return redirect()->to('/login');
    }

    /**
     * Map role name to its dashboard URL.
     */
    private function dashboardByRole(string $role): string
    {
        return match ($role) {
            'admin'    => '/admin/dashboard',
            'employee' => '/employee/dashboard',
            'client'   => '/client/portal',
            default    => '/login',
        };
    }
    public function unauthorized()
{
    return view('errors/unauthorized');
}
}
