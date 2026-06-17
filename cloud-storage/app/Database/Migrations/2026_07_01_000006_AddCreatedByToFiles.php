<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddCreatedByToFiles extends Migration
{
    public function up()
    {
        $fields = [
            'created_by' => [
                'type' => 'INT',
                'null' => false,
                'unsigned' => true,
            ],
        ];
        $this->forge->addColumn('files', $fields);
        // Foreign key to users.id (creator)
        $this->forge->addForeignKey('created_by', 'users', 'id', 'CASCADE', 'RESTRICT', 'fk_files_created_by');
        // Index for tenant queries
        $this->forge->addKey('created_by');
    }

    public function down()
    {
        $this->forge->dropColumn('files', 'created_by');
    }
}
