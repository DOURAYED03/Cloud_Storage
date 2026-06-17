<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class AdminSeeder extends Seeder
{
    public function run()
    {
        // Ensure admin role exists (or create it)
        $roleId = $this->ensureAdminRole();

        $data = [
            [
                'name'       => 'Admin A',
                'email'      => 'admin_a@example.com',
                'password'  => password_hash('Secret123', PASSWORD_DEFAULT),
                'role_id'    => $roleId,
                'created_at' => date('Y-m-d H:i:s'),
            ],
            [
                'name'       => 'Admin B',
                'email'      => 'admin_b@example.com',
                'password'  => password_hash('Secret123', PASSWORD_DEFAULT),
                'role_id'    => $roleId,
                'created_at' => date('Y-m-d H:i:s'),
            ],
        ];

        // Insert if not already present (prevent duplicates)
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
        // Create the admin role if missing
        $db->table('roles')->insert([
            'name' => 'admin',
            'description' => 'System administrator',
        ]);
        return (int) $db->insertID();
    }
}
