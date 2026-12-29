<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class AdminSeeder extends Seeder
{
    public function run()
    {
        $roleId = $this->ensureAdminRole();
        $data = [];

        foreach (['A', 'B'] as $suffix) {
            $email = getenv("CLOUD_STORAGE_SEED_ADMIN_{$suffix}_EMAIL") ?: '';
            $password = getenv("CLOUD_STORAGE_SEED_ADMIN_{$suffix}_PASSWORD") ?: '';

            if ($email === '' || $password === '') {
                continue;
            }

            $data[] = [
                'name'       => "Admin {$suffix}",
                'email'      => $email,
                'password'   => password_hash($password, PASSWORD_DEFAULT),
                'role_id'    => $roleId,
                'created_at' => date('Y-m-d H:i:s'),
            ];
        }

        $db = $this->db;
        foreach ($data as $row) {
            $exists = $db->table('users')
                ->where('email', $row['email'])
                ->get()
                ->getNumRows();

            if (! $exists) {
                $db->table('users')->insert($row);
            }
        }
    }

    private function ensureAdminRole(): int
    {
        $db = $this->db;
        $role = $db->table('roles')
            ->where('name', 'admin')
            ->get()
            ->getRow();

        if ($role) {
            return (int) $role->id;
        }

        $db->table('roles')->insert([
            'name'        => 'admin',
            'description' => 'System administrator',
        ]);

        return (int) $db->insertID();
    }
}
