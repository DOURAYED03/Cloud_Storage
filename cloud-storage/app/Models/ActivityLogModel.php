<?php

namespace App\Models;

/**
 * ActivityLogModel
 *
 * Manages the `activity_logs` table.
 * Records user actions across the system.
 */
class ActivityLogModel extends BaseModel
{
    protected $table      = 'activity_logs';
    protected $primaryKey = 'id';

    protected $useTimestamps  = false;
    protected $useSoftDeletes = false;
    protected $returnType     = 'object';

    protected $allowedFields = [
        'user_id',
        'action',
        'file_id',
        'target_path',
        'ip_address',
        'created_at',
    ];

    // ─────────────────────────────────────────────────────────
    //  Helper Methods
    // ─────────────────────────────────────────────────────────

    /**
     * Log an action directly. Automatically captures the request IP.
     *
     * @param int         $userId
     * @param string      $action
     * @param int|null    $fileId
     * @param string|null $targetPath
     * @return void
     */
    public function log(int $userId, string $action, ?int $fileId = null, ?string $targetPath = null): void
    {
        $request = \Config\Services::request();

        $this->insert([
            'user_id'     => $userId,
            'action'      => $action,
            'file_id'     => $fileId,
            'target_path' => $targetPath,
            'ip_address'  => $request->getIPAddress(),
            'created_at'  => date('Y-m-d H:i:s'),
        ]);
    }

    /**
     * Get recent logs joined with user details.
     *
     * @param int $limit
     * @return array
     */
    public function getRecentLogs(int $limit = 50): array
    {
        return $this->select('activity_logs.*, users.name as user_name')
                    ->join('users', 'users.id = activity_logs.user_id', 'left')
                    ->orderBy('activity_logs.created_at', 'DESC')
                    ->findAll($limit);
    }
}
