<?php
// Avoid CodeIgniter routing
define('ENVIRONMENT', 'development');
define('BASEPATH', dirname(__FILE__) . '/');

$pathsPath = BASEPATH . 'app/Config/Paths.php';
require_once ($pathsPath);
$paths = new Config\Paths();

// Load Composer autoloader
require $paths->systemDirectory . '/autoloader.php';
require_once $paths->appDirectory . '/Config/Constants.php';

$db = Config\Database::connect();

// Check company_types
echo "Current company_types:\n";
$types = $db->query('SELECT id, name, created_by FROM company_types ORDER BY id')->getResultArray();
foreach ($types as $t) {
    echo "  ID: {$t['id']}, Name: {$t['name']}, created_by: " . ($t['created_by'] ?? 'NULL') . "\n";
}

// Truncate all tables if needed
if (count($types) === 0) {
    echo "\nTruncating tables...\n";
    $tables = ['activity_logs', 'permissions', 'files', 'folders', 'company_type_folders', 'company_types', 'clients', 'employees', 'users', 'roles'];
    foreach ($tables as $table) {
        try {
            $db->query("SET FOREIGN_KEY_CHECKS=0");
            $db->query("TRUNCATE TABLE $table");
            $db->query("SET FOREIGN_KEY_CHECKS=1");
            echo "  Truncated: $table\n";
        } catch (Throwable $e) {
            echo "  Error truncating $table: " . $e->getMessage() . "\n";
        }
    }
    echo "Done. Run: php spark db:seed DatabaseSeeder\n";
} else {
    echo "\ncompany_types already populated. Checking if they're global (created_by IS NULL)...\n";
    $hasGlobal = array_filter($types, fn($t) => $t['created_by'] === null);
    if ($hasGlobal) {
        echo "✓ Global company types found - fix is applied!\n";
    } else {
        echo "✗ No global company types - they're all owned by admins\n";
    }
}
?>
