<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddCreatedByToEmployees extends Migration
{
    public function up()
    {
        // No operation needed; employees table created with column in its own migration.
    }

    public function down()
    {
        // No rollback needed.
    }
}
?>
