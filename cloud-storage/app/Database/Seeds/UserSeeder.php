<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class UserSeeder extends Seeder
{
    public function run()
    {
        $email = getenv('CLOUD_STORAGE_SEED_ADMIN_EMAIL') ?: '';
        $password = getenv('CLOUD_STORAGE_SEED_ADMIN_PASSWORD') ?: '';

        if ($email === '' || $password === '') {
            log_message('warning', 'UserSeeder skipped: set CLOUD_STORAGE_SEED_ADMIN_EMAIL and CLOUD_STORAGE_SEED_ADMIN_PASSWORD.');
            return;
        }

        $this->db->table('users')->ignore(true)->insert([
            'name'       => 'Super Admin',
            'email'      => $email,
            'password'   => password_hash($password, PASSWORD_BCRYPT),
            'role_id'    => 1,
            'created_at' => date('Y-m-d H:i:s'),
            'updated_at' => date('Y-m-d H:i:s'),
        ]);
    }
}
