<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class CreateClientsTable extends Migration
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
                'type' => 'VARCHAR',
                'constraint' => 255,
            ],
            'email' => [
                'type' => 'VARCHAR',
                'constraint' => 255,
                'null' => true,
            ],
            'owner_id' => [
                'type' => 'INT',
                'unsigned' => true,
                'null' => true,
            ],
            'company_type_id' => [
                'type' => 'INT',
                'constraint' => 11,
                'unsigned' => true,
                'null' => true,
                'after' => 'owner_id',
            ],
            'created_by' => [
                'type' => 'INT',
                'unsigned' => true,
                'null' => false,
                'after' => 'company_type_id',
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
        $this->forge->addKey('created_by');
        $this->forge->createTable('clients');
        $this->forge->addForeignKey('created_by', 'users', 'id', 'CASCADE', 'RESTRICT', 'fk_clients_created_by');
        $this->forge->addForeignKey('company_type_id', 'company_types', 'id', 'SET NULL', 'RESTRICT', 'fk_clients_company_type');
    }

    public function down()
    {
        $this->forge->dropTable('clients');
    }
}
?>
