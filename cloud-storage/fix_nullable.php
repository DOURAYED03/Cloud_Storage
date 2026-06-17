<?php
$db = mysqli_connect('localhost', 'root', '', 'drive');

if (!$db) {
    die("Connection failed: " . mysqli_connect_error());
}

$queries = [
    "ALTER TABLE `company_types` MODIFY COLUMN `created_by` INT(11) UNSIGNED NULL",
    "ALTER TABLE `company_type_folders` MODIFY COLUMN `created_by` INT(11) UNSIGNED NULL",
];

foreach ($queries as $sql) {
    echo "Running: $sql\n";
    if (!mysqli_query($db, $sql)) {
        echo "Error: " . mysqli_error($db) . "\n";
    } else {
        echo "✓ Success\n";
    }
}

mysqli_close($db);
?>
