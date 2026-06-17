<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

/**
 * Adds composite indexes to speed up permission lookups used by
 * employeeIndex (user_id + can_view) and getPermission (user_id + folder_id).
 *
 * The (user_id, folder_id) index is intentionally NON-unique: the current
 * employeeStore() inserts permission rows without an existence check, so
 * duplicate pairs may already exist in production data. A UNIQUE index would
 * fail to apply in that case. De-duplication + UNIQUE can be handled in a
 * separate, functional change.
 */
class AddPermissionsIndexes extends Migration
{
    public function up()
    {
        $this->db->query('ALTER TABLE permissions ADD KEY idx_perm_user_folder (user_id, folder_id)');
        $this->db->query('ALTER TABLE permissions ADD KEY idx_perm_user_canview (user_id, can_view)');
    }

    public function down()
    {
        $this->db->query('ALTER TABLE permissions DROP KEY idx_perm_user_folder');
        $this->db->query('ALTER TABLE permissions DROP KEY idx_perm_user_canview');
    }
}
