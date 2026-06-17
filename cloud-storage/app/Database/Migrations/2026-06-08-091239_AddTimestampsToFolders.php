<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddTimestampsToFolders extends Migration
{
public function up()
{
    $this->forge->addColumn('folders', [
        'updated_at' => [
            'type'    => 'DATETIME',
            'null'    => true,
            'default' => null,
            'after'   => 'created_at',
        ],
    ]);
}

public function down()
{
    $this->forge->dropColumn('folders', 'updated_at');
}
}
