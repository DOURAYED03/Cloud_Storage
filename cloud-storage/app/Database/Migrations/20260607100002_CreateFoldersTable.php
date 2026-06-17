<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class CreateFoldersTable extends Migration
{
    public function up()
    {
        $this->forge->addField([
            'id' => [
                'type'           => 'INT',
                'constraint'     => 11,
                'unsigned'       => true,
                'auto_increment' => true,
            ],
            'name' => [
                'type'       => 'VARCHAR',
                'constraint' => 150,
            ],
            'parent_folder_id' => [
                'type'       => 'INT',
                'constraint' => 11,
                'unsigned'   => true,
                'null'       => true,
            ],
            'owner_id' => [
                'type'       => 'INT',
                'constraint' => 11,
                'unsigned'   => true,
            ],
            'created_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
        ]);

        $this->forge->addKey('id', true);

        // Self-referencing FK for subfolders
        $this->forge->addForeignKey('parent_folder_id', 'folders', 'id', 'SET NULL', 'SET NULL', 'fk_folders_parent');

        // FK to users.id
        $this->forge->addForeignKey('owner_id', 'users', 'id', 'CASCADE', 'RESTRICT', 'fk_folders_owner');

        $this->forge->createTable('folders', true);
    }

    public function down()
    {
        $this->forge->dropTable('folders', true);
    }
}
