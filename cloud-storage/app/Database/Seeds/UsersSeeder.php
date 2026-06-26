<?php
namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class UsersSeeder extends Seeder
{
    public function run()
    {
        // Passwords are hashed using PHP's password_hash for security.
        $adminPassword   = password_hash('admin123', PASSWORD_DEFAULT);
        $employeePassword = password_hash('employee123', PASSWORD_DEFAULT);
        $clientPassword   = password_hash('client123', PASSWORD_DEFAULT);

        $users = [
            [
                'name'       => 'Admin',
                'email'      => 'admin@example.com',
                'password'   => $adminPassword,
                'role_id'    => 1, // admin role (assumed id 1)
                'created_by' => null,
            ],
            [
                'name'       => 'Employee',
                'email'      => 'employee@example.com',
                'password'   => $employeePassword,
                'role_id'    => 2, // employee role
                'created_by' => 1,
            ],
            [
                'name'       => 'ClientUser',
                'email'      => 'client@example.com',
                'password'   => $clientPassword,
                'role_id'    => 3, // client role
                'created_by' => 1,
            ],
        ];

        // Upsert by unique email so re-seeding fixes credentials.
        // (users.email has a UNIQUE constraint)
        foreach ($users as $user) {
            $existing = $this->db->table('users')->where('email', $user['email'])->get()->getRow();

            if ($existing) {
                $this->db->table('users')
                    ->where('email', $user['email'])
                    ->update([
                        'name'       => $user['name'],
                        'password'   => $user['password'],
                        'role_id'    => $user['role_id'],
                        'created_by' => $user['created_by'],
                        'updated_at' => date('Y-m-d H:i:s'),
                    ]);
            } else {
                $this->db->table('users')->insert([
                    'name'       => $user['name'],
                    'email'      => $user['email'],
                    'password'   => $user['password'],
                    'role_id'    => $user['role_id'],
                    'created_by' => $user['created_by'],
                    'created_at' => date('Y-m-d H:i:s'),
                    'updated_at' => date('Y-m-d H:i:s'),
                ]);
            }
        }

    }
}
?>

