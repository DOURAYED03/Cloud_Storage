<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class ClientPermissionsSeeder extends Seeder
{
    public function run()
    {
        // User ID to grant permissions to
        $userId = 9;
        // Folder IDs that should be accessible
        $folderIds = range(62, 76);
        // Build insert data – full permissions (view, upload, download)
        $data = [];
        foreach ($folderIds as $folderId) {
            $data[] = [
                'user_id'     => $userId,
                'folder_id'   => $folderId,
                'can_view'    => 1,
                'can_upload'  => 1,
                'can_download'=> 1,
                // Assuming timestamps columns exist – optional
                'created_at'  => date('Y-m-d H:i:s'),
                'updated_at'  => date('Y-m-d H:i:s'),
            ];
        }
        // Insert batch – ignore duplicates if already present
        $this->db->table('permissions')->insertBatch($data);
    }
}
?>
