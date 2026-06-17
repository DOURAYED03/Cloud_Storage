<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddCreatedByToPermissions extends Migration
{
    public function up()
    {
        $fields = [
            'created_by' => [
                'type' => 'INT',
                'null' => true,
                'unsigned' => true,
            ],
        ];
        $this->forge->addColumn('permissions', $fields);
        // foreign key to users.id (self‑reference)
        $this->forge->addForeignKey('created_by', 'users', 'id', 'SET NULL', 'SET NULL', 'fk_permissions_created_by');
        // index for tenant queries
        $this->forge->addKey('created_by');
    }

    public function down()
    {
        $this->forge->dropColumn('permissions', 'created_by');
    }
}
