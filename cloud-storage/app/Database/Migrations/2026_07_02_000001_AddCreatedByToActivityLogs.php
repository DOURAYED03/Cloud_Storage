<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddCreatedByToActivityLogs extends Migration
{
    public function up()
    {
        $fields = [
            'created_by' => [
                'type'     => 'INT',
                'null'     => true,
                'unsigned' => true,
            ],
        ];
        $this->forge->addColumn('activity_logs', $fields);
        // foreign key to users.id (self‑reference)
        $this->forge->addForeignKey('created_by', 'users', 'id', 'SET NULL', 'SET NULL', 'fk_activity_logs_created_by');
    }

    public function down()
    {
        $this->forge->dropColumn('activity_logs', 'created_by');
    }
}
