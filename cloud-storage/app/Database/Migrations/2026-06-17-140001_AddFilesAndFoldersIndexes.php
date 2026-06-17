<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

/**
 * Adds indexes supporting the file explorer aggregate/listing queries:
 *  - files(folder_id, created_at): folder file listing ordered by date and
 *    the COUNT/SUM aggregate join in FolderModel::getFoldersWithCounts.
 *  - folders(parent_folder_id): subfolder lookups (adjacency list).
 *
 * The foreign keys already create single-column indexes; these composite/
 * targeted indexes complement them for sorting and tree traversal.
 */
class AddFilesAndFoldersIndexes extends Migration
{
    public function up()
    {
        $this->db->query('ALTER TABLE files ADD KEY idx_files_folder_created (folder_id, created_at)');
        $this->db->query('ALTER TABLE folders ADD KEY idx_folders_parent (parent_folder_id)');
    }

    public function down()
    {
        $this->db->query('ALTER TABLE files DROP KEY idx_files_folder_created');
        $this->db->query('ALTER TABLE folders DROP KEY idx_folders_parent');
    }
}
