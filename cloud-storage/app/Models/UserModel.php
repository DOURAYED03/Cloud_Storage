<?php

namespace App\Models;

/**
 * UserModel
 *
 * Manages the `users` table.
 * Provides convenience methods for email lookup and role-joined queries.
 */
class UserModel extends TenantModel
{
    protected $table      = 'users';
    protected $primaryKey = 'id';

    // CodeIgniter should auto-fill created_at / updated_at
    protected $useTimestamps = true;
    protected $useSoftDeletes = true;
    protected $returnType    = 'object';
    protected $deletedField   = 'deleted_at';
    

    protected $allowedFields = [
        'name',
        'email',
        'password',
        'role_id',
    ];

    // ── Password should never appear in normal selects ───────
    protected $hiddenFields = ['password'];

    // ── Validation (optional, keeps rules close to the model) 
    protected $validationRules = [
        'name'    => 'required|min_length[2]|max_length[255]',
        'email'   => 'required|valid_email|max_length[255]',
        'role_id' => 'required|integer',
    ];



    protected $validationMessages = [
        'email' => [
            'valid_email' => 'Please provide a valid email address.',
        ],
    ];

    // ─────────────────────────────────────────────────────────
    //  Custom Methods
    // ─────────────────────────────────────────────────────────

    /**
     * Find a single user by email address.
     *
     * @param  string      $email
     * @return object|null  User row or null if not found.
     */
    public function findByEmail(string $email): ?object
    {
        return $this->where('email', $email)
                    ->first();
    }

    /**
     * Return all users joined with their role name.
     *
     * Each row includes: id, name, email, role_id, role_name,
     * created_at, updated_at.
     *
     * @return array
     */
   public function getAllWithRole(): array
{
    $db = \Config\Database::connect();

    return $db->table('users')
        ->select('users.id, users.name, users.email, users.role_id, roles.name as role_name, users.created_at, users.updated_at')
        ->join('roles', 'roles.id = users.role_id')
        ->where('users.deleted_at', null)
        ->get()
        ->getResult();
}
}