<?php

namespace App\Controllers\Api;

use App\Controllers\Api\BaseApiController;
use App\Models\ActivityLogModel;
use App\Models\UserModel;
use Config\Database;

class SettingsController extends BaseApiController
{
    /**
     * POST /api/settings/change-password
     * Allows any authenticated user (admin/employee/client) to change their own password.
     */
    public function changePassword()
    {
        $userId = (int) session()->get('user_id');
        if (! $userId) {
            return $this->respondError('Unauthenticated', 401);
        }

        $payload = $this->request->getJSON(true);
        if (! is_array($payload)) {
            return $this->respondError('Invalid JSON payload.', 400);
        }

        $currentPassword = (string) ($payload['current_password'] ?? '');
        $newPassword = (string) ($payload['new_password'] ?? '');
        $confirmPassword = (string) ($payload['confirm_password'] ?? '');

        if ($currentPassword === '' || $newPassword === '' || $confirmPassword === '') {
            return $this->respondError('Missing required fields.', 422);
        }

        if ($newPassword !== $confirmPassword) {
            return $this->respondError('New password and confirm password do not match.', 422);
        }

        if (strlen($newPassword) < 8) {
            return $this->respondError('New password must be at least 8 characters.', 422);
        }

        // Load current password hash
        $row = Database::connect()
            ->table('users')
            ->select('id, password')
            ->where('id', $userId)
            ->get()
            ->getRowArray();

        if (! $row) {
            return $this->respondError('User not found.', 404);
        }

        $currentHash = $row['password'] ?? '';
        if ($currentHash === '' || ! password_verify($currentPassword, $currentHash)) {
            return $this->respondError('Current password is incorrect.', 401);
        }

        $newHash = password_hash($newPassword, PASSWORD_BCRYPT);

        $userModel = new UserModel();
        $userModel->update($userId, ['password' => $newHash]);

        // Log
        $logModel = new ActivityLogModel();
        $logModel->insert([
            'user_id' => $userId,
            'action' => 'PASSWORD_CHANGE',
            'target_path' => 'User changed password from settings page',
            'ip_address' => $this->request->getIPAddress(),
            'created_at' => date('Y-m-d H:i:s'),
        ]);

        return $this->respondSuccess(null, 'Password updated successfully');
    }

    /**
     * POST /api/settings/profile
     * Allows any authenticated user to update their name and email.
     */
    public function updateProfile()
    {
        $userId = (int) session()->get('user_id');
        if (! $userId) {
            return $this->respondError('Unauthenticated', 401);
        }

        $payload = $this->request->getJSON(true);
        if (! is_array($payload)) {
            return $this->respondError('Invalid JSON payload.', 400);
        }

        $name = trim((string) ($payload['name'] ?? ''));
        $email = trim((string) ($payload['email'] ?? ''));

        if ($name === '' || $email === '') {
            return $this->respondError('Name and email are required.', 422);
        }

        if (! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return $this->respondError('Invalid email format.', 422);
        }

        // Check if email is already taken by another user
        $userModel = new UserModel();
        $existingUser = $userModel->where('email', $email)->where('id !=', $userId)->first();
        if ($existingUser) {
            return $this->respondError('Email is already in use by another account.', 422);
        }

        $userModel->update($userId, [
            'name' => $name,
            'email' => $email
        ]);

        // Log
        $logModel = new ActivityLogModel();
        $logModel->insert([
            'user_id' => $userId,
            'action' => 'PROFILE_UPDATE',
            'target_path' => 'User updated profile details',
            'ip_address' => $this->request->getIPAddress(),
            'created_at' => date('Y-m-d H:i:s'),
        ]);

        // Also update session data if needed
        session()->set('user_name', $name);

        return $this->respondSuccess([
            'name' => $name,
            'email' => $email
        ], 'Profile updated successfully');
    }
}

