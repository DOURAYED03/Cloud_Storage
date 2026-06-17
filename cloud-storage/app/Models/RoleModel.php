<?php

namespace App\Models;

/**
 * RoleModel
 *
 * Manages the `roles` table (admin, employee, client, etc.).
 */
class RoleModel extends BaseModel
{
    protected $table      = 'roles';
    protected $primaryKey = 'id';

    protected $useSoftDeletes = false;
    protected $returnType     = 'object';

    protected $allowedFields = [
        'name',
    ];
}
