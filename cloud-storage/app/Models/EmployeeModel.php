<?php

namespace App\Models;

/**
 * EmployeeModel
 *
 * Manages the `employees` table.
 */
class EmployeeModel extends BaseModel
{
    protected $table = 'employees';
    protected $primaryKey = 'id';

    protected $allowedFields = [
        'name',
        'email',
        'role_id',
        'created_by',
    ];
}
?>
