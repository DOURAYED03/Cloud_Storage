<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class CreateCompanyTypeFoldersTable extends Migration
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
            'company_type_id' => [
                'type'       => 'INT',
                'constraint' => 11,
                'unsigned'   => true,
            ],
            'name' => [
                'type'       => 'VARCHAR',
                'constraint' => 150,
            ],
            'parent_id' => [
                'type'       => 'INT',
                'constraint' => 11,
                'unsigned'   => true,
                'null'       => true,
            ],
            'created_by' => [
                'type'       => 'INT',
                'constraint' => 11,
                'unsigned'   => true,
                'null'       => true,
            ],
            'created_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
            'updated_at' => [
                'type' => 'DATETIME',
                'null' => true,
            ],
        ]);

        $this->forge->addKey('id', true);

        // Self-referencing hierarchy for templates.
        $this->forge->addForeignKey(
            'parent_id',
            'company_type_folders',
            'id',
            'SET NULL',
            'SET NULL',
            'fk_company_type_folders_parent'
        );

        $this->forge->addForeignKey(
            'company_type_id',
            'company_types',
            'id',
            'CASCADE',
            'RESTRICT',
            'fk_company_type_folders_company_type'
        );

        $this->forge->addForeignKey(
            'created_by',
            'users',
            'id',
            'CASCADE',
            'RESTRICT',
            'fk_company_type_folders_created_by'
        );

        $this->forge->createTable('company_type_folders', true);
    }

    public function down()
    {
        $this->forge->dropTable('company_type_folders', true);
    }
}

