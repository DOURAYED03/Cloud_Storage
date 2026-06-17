<?php

namespace App\Services;

use App\Models\ActivityLogModel;

/**
 * LogService
 *
 * Convenient service for logging user actions from anywhere in the application.
 */
class LogService
{
    /**
     * Write a log entry. Automatically fetches the user_id from the session.
     *
     * @param string      $action
     * @param int|null    $fileId
     * @param string|null $path
     * @return void
     */
    public static function write(string $action, ?int $fileId = null, ?string $path = null): void
    {
        $userId = session()->get('user_id');

        // Don't log if there is no authenticated user context
        if (! $userId) {
            return;
        }

        try {
            $logModel = new ActivityLogModel();
            $logModel->log((int) $userId, $action, $fileId, $path);
        } catch (\Throwable) {
            // Never block the main action (e.g. download) if logging fails.
        }
    }
}
