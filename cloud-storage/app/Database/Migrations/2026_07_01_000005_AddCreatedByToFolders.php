<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddCreatedByToFolders extends Migration
{
    public function up()
    {
        $fields = [
            'created_by' => [
                'type'       => 'INT',
                'unsigned'   => true,
                'null'       => false,
                'after'      => 'id',
            ],
        ];
        $this->forge->addColumn('folders', $fields);
        $this->forge->addForeignKey('created_by', 'users', 'id', 'CASCADE', 'RESTRICT', 'fk_folders_created_by');
        $this->forge->addKey('created_by');
    }

    public function down()
    {
        $this->forge->dropColumn('folders', 'created_by');
    }
}
