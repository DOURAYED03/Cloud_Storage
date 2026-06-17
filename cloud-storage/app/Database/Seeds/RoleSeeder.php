<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class RoleSeeder extends Seeder
{
    public function run()
    {
        $roles = [
            ['name' => 'admin'],
            ['name' => 'employee'],
            ['name' => 'client'],
        ];

        foreach ($roles as $role) {
            $this->db->table('roles')->ignore(true)->insert($role);
        }
    }
}
