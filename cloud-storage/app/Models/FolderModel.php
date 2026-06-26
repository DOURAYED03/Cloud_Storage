<?php

namespace App\Models;

/**
 * FolderModel
 *
 * Manages the `folders` table.
 * Supports nested folders via parent_folder_id (adjacency-list pattern).
 */
class FolderModel extends TenantModel
{
    protected $table      = 'folders';
    protected $primaryKey = 'id';

    protected $useSoftDeletes = false;
    protected $returnType     = 'object';

    protected $allowedFields = [
        'name',
        'parent_folder_id',
        'owner_id',
    ];

// ─────────────────────────────────────────────────────────
    //  Query helpers
    // ─────────────────────────────────────────────────────────


    /**
     * Get the direct children of a given folder.
     *
     * @param  int   $parentId
     * @return array
     */
    public function getSubfolders(int $parentId): array
    {
        return $this->where('parent_folder_id', $parentId)
                    ->orderBy('name', 'ASC')
                    ->findAll();
    }

    /**
     * Get all root-level folders (no parent).
     *
     * @return array
     */
    public function getRootFolders(): array
    {
        return $this->where('parent_folder_id', null)
                    ->orderBy('name', 'ASC')
                    ->findAll();
    }

    /**
     * Build a breadcrumb array from the given folder up to the root.
     *
     * Returns an ordered list from root → current folder, e.g.:
     *   [ ['id' => 1, 'name' => 'Projects'], ['id' => 4, 'name' => 'Docs'], ... ]
     *
     * A depth limit of 50 prevents infinite loops if the data is
     * ever corrupted with a circular reference.
     *
     * @param  int   $id
     * @return array
     */
    public function getFolderPath(int $id): array
    {
        $path    = [];
        $current = $this->find($id);
        $depth   = 0;
while ($current && $depth < 50) {
    array_unshift($path, [
        'id'   => $current->id,
        'name' => $current->name,
    ]);

    if (empty($current->parent_folder_id)) {
        break;
    }

            $current = $this->find($current->parent_folder_id);
            $depth++;
        }

        return $path;
    }

    /**
     * Return folders together with their aggregated file count and total
     * size, computed in a single query. This removes the need for the
     * caller to issue one "list files" request per folder (N+1).
     *
     * Tenant isolation is preserved by applying the same tenant filter as
     * findAll(). Tenant/columns are referenced through the `folders` table
     * to avoid ambiguity introduced by the LEFT JOIN on `files`.
     *
     * @param  int[]|null $folderIds Optional list to restrict the result set.
     * @return object[]
     */
    public function getFoldersWithCounts(?array $folderIds = null): array
    {
$builder = $this->builder();
        // Keep tenant scoping for non-admin dashboards and avoid ambiguity with qualified columns.
        $this->applyTenantFilter($builder, true);

        $builder->select('folders.*, COUNT(files.id) AS file_count, COALESCE(SUM(files.size), 0) AS total_size')
                ->join('files', 'files.folder_id = folders.id', 'left')
                ->groupBy('folders.id');


        if (! empty($folderIds)) {
            $builder->whereIn('folders.id', $folderIds);
        }

        return $builder->get()->getResult();
    }
}
