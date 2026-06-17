<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddCreatedByToUsers extends Migration
{
    public function up()
    {
        // Add created_by column (nullable for initial super admin entries)
        $fields = [
            'created_by' => [
                'type' => 'INT',
                'null' => true,
                'unsigned' => true,
            ],
        ];
        $this->forge->addColumn('users', $fields);
        // Add foreign key to users.id (self‑reference)
        $this->forge->addForeignKey('created_by', 'users', 'id', 'SET NULL', 'SET NULL', 'fk_users_created_by');
        // Add index for faster tenant queries
        $this->forge->addKey('created_by');
    }

    public function down()
    {
        $this->forge->dropColumn('users', 'created_by');
    }
}
