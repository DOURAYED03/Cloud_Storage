<?php
define('FCPATH', 'c:/xampp/htdocs/drive/cloud-storage/public/');
require 'c:/xampp/htdocs/drive/cloud-storage/vendor/autoload.php';
$paths = new Config\Paths();
require 'c:/xampp/htdocs/drive/cloud-storage/vendor/codeigniter4/framework/system/Boot.php';
CodeIgniter\Boot::bootSpark($paths);
$db = Config\Database::connect();
foreach ($db->table('files')->get()->getResult() as $f) {
    echo 'File ID: ' . $f->id . ' folder_id: ' . $f->folder_id . ' path: ' . $f->path . ' stored_name: ' . $f->stored_name . PHP_EOL;
}
