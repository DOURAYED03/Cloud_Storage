<?php

namespace App\Controllers\Api\Admin;

// Deprecated: replaced by App\Controllers\Api\SettingsController for global password changes.

use App\Controllers\Api\BaseApiController;

use App\Models\ActivityLogModel;
use App\Models\UserModel;
use Config\Database;

class SettingsController extends BaseApiController
{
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
        $newPassword     = (string) ($payload['new_password'] ?? '');
        $confirmPassword = (string) ($payload['confirm_password'] ?? '');

        if ($currentPassword === '' || $newPassword === '' || $confirmPassword === '') {
            return $this->respondError('Missing required fields.', 422);
        }

        if ($newPassword !== $confirmPassword) {
            return $this->respondError('New password and confirm password do not match.', 422);
        }

        // Load password hash (UserModel hides password, so fetch manually)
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

        // Optional basic password validation
        if (strlen($newPassword) < 8) {
            return $this->respondError('New password must be at least 8 characters.', 422);
        }

        $newHash = password_hash($newPassword, PASSWORD_BCRYPT);

        $userModel = new UserModel();
        $userModel->update($userId, ['password' => $newHash]);

        // Log
        $logModel = new ActivityLogModel();
        $logModel->insert([
            'user_id'     => $userId,
            'action'      => 'PASSWORD_CHANGE',
            // Your ActivityLogModel schema currently allows: target_path, ip_address, created_at, etc.
            // There is no `description` field in allowedFields, so we store description in target_path.
            'target_path' => 'Admin changed password from settings page',
            'ip_address'  => $this->request->getIPAddress(),
            'created_at'  => date('Y-m-d H:i:s'),
        ]);

        return $this->respondSuccess(null, 'Password updated successfully');
    }
}

