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
}
