<?php

namespace App\Models;

/**
 * PermissionModel
 *
 * Manages the `permissions` table.
 * Each row grants a specific user a set of capabilities on a specific folder.
 *
 * Columns: id, user_id, folder_id, can_view, can_upload, can_download
 */
class PermissionModel extends BaseModel
{
    protected $table      = 'permissions';
    protected $primaryKey = 'id';

    protected $useTimestamps  = false;
    protected $useSoftDeletes = false;
    protected $returnType     = 'object';

    protected $allowedFields = [
        'user_id',
        'folder_id',
        'can_view',
        'can_upload',
        'can_download',
    ];

    // ─────────────────────────────────────────────────────────
    //  Query helpers
    // ─────────────────────────────────────────────────────────

    /**
     * Get the permission row for a user + folder pair.
     *
     * @param  int        $userId
     * @param  int        $folderId
     * @return array|null
     */
public function getPermission(int $userId, int $folderId): ?object
    {
        return $this->where('user_id', $userId)
                    ->where('folder_id', $folderId)
                    ->first();
    }

    /**
     * Check whether a user holds a specific permission on a folder.
     *
     * @param  int    $userId
     * @param  int    $folderId
     * @param  string $type  One of 'can_view', 'can_upload', 'can_download'.
     * @return bool
     */
    public function hasPermission(int $userId, int $folderId, string $type): bool
    {
        // Guard against invalid permission types
        $allowed = ['can_view', 'can_upload', 'can_download'];
        if (! in_array($type, $allowed, true)) {
            return false;
        }

        $row = $this->getPermission($userId, $folderId);

        if (! $row) {
            return false;
        }

        return (bool) ($row[$type] ?? false);
    }

    /**
     * Return every folder a user has at least one permission on,
     * joined with the folder name for display purposes.
     *
     * @param  int   $userId
     * @return array
     */
    public function getUserPermissions(int $userId): array
    {
        return $this->select('permissions.*, folders.name as folder_name')
                    ->join('folders', 'folders.id = permissions.folder_id')
                    ->where('permissions.user_id', $userId)
                    ->orderBy('folders.name', 'ASC')
                    ->findAll();
    }

    /**
     * Return every user permission row for a specific folder.
     *
     * @param  int   $folderId
     * @return array
     */
    public function getFolderPermissions(int $folderId): array
    {
        return $this->select('permissions.*, users.name as user_name')
                    ->join('users', 'users.id = permissions.user_id')
                    ->where('permissions.folder_id', $folderId)
                    ->orderBy('users.name', 'ASC')
                    ->findAll();
    }
}
