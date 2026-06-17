<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class UserSeeder extends Seeder
{
    public function run()
    {
        $this->db->table('users')->ignore(true)->insert([
            'name'       => 'Super Admin',
            'email'      => 'admin@company.com',
            'password'   => password_hash('Admin@1234', PASSWORD_BCRYPT),
            'role_id'    => 1,
            'created_at' => date('Y-m-d H:i:s'),
            'updated_at' => date('Y-m-d H:i:s'),
        ]);
    }
}
