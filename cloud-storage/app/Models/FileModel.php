<?php

namespace App\Models;

/**
 * FileModel
 *
 * Manages the `files` table.
 * Files are stored outside public/ — only accessible through a controller.
 */
class FileModel extends TenantModel
{
    // Avoid writing updated_at/created_at if the `files` table
    // doesn't support them.
    protected $useTimestamps = false;

    protected $table      = 'files';
    protected $primaryKey = 'id';

    protected $useSoftDeletes = false;
    protected $returnType     = 'object';

    protected $allowedFields = [
        'folder_id',
        'uploaded_by',
        'filename',
        'stored_name',
        'path',
        'size',
        'type',
        'created_at',
    ];

    // ─────────────────────────────────────────────────────────
    //  Query helpers
    // ─────────────────────────────────────────────────────────

    /**
     * Return every (non-deleted) file that belongs to a folder.
     *
     * @param  int   $folderId
     * @return array
     */
    public function getByFolder(int $folderId): array
    {
        return $this->where('folder_id', $folderId)
                    ->orderBy('filename', 'ASC')
                    ->findAll();
    }

    /**
     * Return every file that belongs to any of the given folders, in a
     * single query. Avoids issuing one request per folder (N+1).
     *
     * Ordered by created_at DESC with an id DESC tie-breaker so the order
     * stays stable even for legacy rows where created_at is NULL.
     *
     * @param  int[] $ids
     * @return object[]
     */
    public function getByFolderIds(array $ids): array
    {
        if (empty($ids)) {
            return [];
        }

        return $this->whereIn('folder_id', $ids)
                    ->orderBy('created_at', 'DESC')
                    ->orderBy('id', 'DESC')
                    ->findAll();
    }
}
