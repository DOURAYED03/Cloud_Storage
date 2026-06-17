<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class CreateCompanyTypesTable extends Migration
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
                'constraint' => 100,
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

        // Optional uniqueness per tenant.
        $this->forge->addUniqueKey(['name', 'created_by']);

        $this->forge->addForeignKey(
            'created_by',
            'users',
            'id',
            'CASCADE',
            'RESTRICT',
            'fk_company_types_created_by'
        );

        $this->forge->createTable('company_types', true);
    }

    public function down()
    {
        $this->forge->dropTable('company_types', true);
    }
}

