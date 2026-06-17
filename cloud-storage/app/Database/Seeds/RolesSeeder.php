<?php
namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class RolesSeeder extends Seeder
{
    public function run()
    {
        $data = [
            ['name' => 'admin'],
            ['name' => 'employee'],
            ['name' => 'client'],
        ];
        $this->db->table('roles')->insertBatch($data);
    }
}
?>
