<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class EmployeePermissionsSeeder extends Seeder
{
    public function run()
    {
        // Employee user ID (should match the employee created in UsersSeeder)
        $userId = 2;
        // Folder IDs to grant access to (same range used for client testing)
        $folderIds = range(62, 76);

        $data = [];
        foreach ($folderIds as $folderId) {
            $data[] = [
                'user_id'      => $userId,
                'folder_id'    => $folderId,
                'can_view'     => 1,
                'can_upload'   => 1,
                'can_download' => 1,
                // Adjust timestamps if the table includes them
                'created_at'   => date('Y-m-d H:i:s'),
                'updated_at'   => date('Y-m-d H:i:s'),
            ];
        }

        // Insert batch – duplicates will be ignored if they already exist
        $this->db->table('permissions')->insertBatch($data);
    }
}
?>
