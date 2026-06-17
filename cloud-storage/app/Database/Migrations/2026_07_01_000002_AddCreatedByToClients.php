<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class AddCreatedByToClients extends Migration
{
    public function up()
    {
        // No operation; created_by added in CreateClientsTable migration.
    }

    public function down()
    {
        // No rollback needed.
    }
}
?>
