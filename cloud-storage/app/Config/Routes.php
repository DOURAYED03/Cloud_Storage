<?php

use CodeIgniter\Router\RouteCollection;

/** @var RouteCollection $routes */
$routes->get('/', 'Home::index');

// ── Auth (public) ────────────────────────────────────────────
$routes->get('login',  'AuthController::login');
$routes->post('login', 'AuthController::attemptLogin');
$routes->get('logout', 'AuthController::logout');
$routes->get('unauthorized', 'AuthController::unauthorized');

// ── JSON API routes ─────────────────────────────────────────
$routes->options('api/(:any)', static function () {
    // Return a 204 No Content for CORS preflight requests
    return response()->setStatusCode(204);
});
$routes->group('api', static function ($routes) {
    $routes->post('login', 'Api\AuthController::login');
    $routes->post('logout', 'Api\AuthController::logout');
    $routes->get('me', 'Api\AuthController::me');

    // Admin Folder Routes
    $routes->get('admin/folders', 'Api\FolderController::adminIndex', ['filter' => 'auth']);
    $routes->post('admin/folders', 'Api\FolderController::adminStore', ['filter' => 'auth']);
    $routes->delete('admin/folders/(:num)', 'Api\FolderController::adminDestroy/$1', ['filter' => 'auth']);
    $routes->get('admin/folders/(:num)/files', 'Api\FolderController::adminFiles/$1', ['filter' => 'auth']);

    // Admin File Routes
    $routes->post('admin/files/upload/(:num)', 'Api\FileController::adminUpload/$1', ['filter' => 'auth']);
    $routes->post('admin/files/delete/(:num)', 'Api\FileController::adminDelete/$1', ['filter' => 'auth']);

    // Employee Folder Routes
    $routes->get('employee/folders', 'Api\FolderController::employeeIndex', ['filter' => 'auth']);
    $routes->get('employee/folders/(:num)/files', 'Api\FolderController::employeeFiles/$1', ['filter' => 'auth']);
    $routes->post('employee/folders', 'Api\FolderController::employeeStore', ['filter' => 'auth']);

    // Employee File Routes
    $routes->post('employee/files/upload/(:num)', 'Api\FileController::employeeUpload/$1', ['filter' => 'auth']);

    // General File Routes
    $routes->get('files/download/(:num)', 'Api\FileController::download/$1', ['filter' => 'auth']);
    $routes->get('files/by-folders', 'Api\FileController::byFolders', ['filter' => 'auth']);
});

$routes->group('api/admin', ['filter' => ['auth', 'role:admin']], static function ($routes) {
    // Non-user admin endpoints (overview/folders/logs/permissions)
    $routes->get('overview', 'Api\AdminController::overview');
    $routes->get('folders', 'Api\AdminController::folders');
    $routes->get('logs', 'Api\AdminController::logs');

    $routes->post('folders/store', 'Api\AdminController::storeFolder');
    $routes->post('folders/update/(:num)', 'Api\AdminController::updateFolder/$1');
    $routes->post('folders/delete/(:num)', 'Api\AdminController::deleteFolder/$1');

    $routes->get('permissions/folder/(:num)', 'Api\AdminController::folderPermissions/$1');
    $routes->get('permissions/user/(:num)', 'Api\AdminController::userPermissions/$1');
    $routes->post('permissions/folder/(:num)/save', 'Api\AdminController::saveFolderPermissions/$1');
    $routes->post('permissions/user/(:num)/save', 'Api\AdminController::saveUserPermissions/$1');

    // Unified user REST API
    $routes->get('users', 'Api\Admin\UserController::index');
    $routes->post('users/store', 'Api\Admin\UserController::store');
$routes->post('employees/store', 'Api\Admin\UserController::store');
    $routes->post('send-welcome-email', 'Api\Admin\UserController::sendWelcomeEmail');
    $routes->post('users/update/(:num)', 'Api\Admin\UserController::update/$1');
    $routes->post('users/delete/(:num)', 'Api\Admin\UserController::delete/$1');

    // Admin Settings (legacy endpoint)
    $routes->post('settings/change-password', 'Api\Admin\SettingsController::changePassword');
});

$routes->group('api', static function ($routes) {
    $routes->post('settings/change-password', 'Api\\SettingsController::changePassword', ['filter' => 'auth']);
    $routes->post('settings/profile', 'Api\SettingsController::updateProfile', ['filter' => 'auth']);
});





// ── Admin routes ─────────────────────────────────────────────

$routes->group('admin', ['filter' => ['auth', 'role:admin']], static function ($routes) {
    $routes->get('dashboard', 'Admin\DashboardController::index');

    // User Management
    $routes->get('users',             'Admin\UserController::index');
    $routes->get('users/create',      'Admin\UserController::create');
    $routes->post('users/store',      'Admin\UserController::store');
    $routes->get('users/edit/(:num)', 'Admin\UserController::edit/$1');
    $routes->post('users/update/(:num)', 'Admin\UserController::update/$1');
    $routes->post('users/delete/(:num)', 'Admin\UserController::delete/$1');

    // Folder Management
    $routes->get('folders',              'Admin\FolderController::index');
    $routes->get('folders/create',       'Admin\FolderController::create');
    $routes->post('folders/store',       'Admin\FolderController::store');
    $routes->get('folders/show/(:num)',  'Admin\FolderController::show/$1');
    $routes->post('folders/delete/(:num)', 'Admin\FolderController::delete/$1');

    // File Management
    $routes->get('files/upload/(:num)',  'Admin\FileController::uploadForm/$1');
    $routes->post('files/upload/(:num)', 'Admin\FileController::upload/$1');
    $routes->get('files/download/(:num)', 'Admin\FileController::download/$1');
    $routes->post('files/delete/(:num)',  'Admin\FileController::delete/$1');

    // Permission Management
    $routes->get('permissions/(:num)',              'Admin\PermissionController::index/$1');
    $routes->get('permissions/(:num)/assign',       'Admin\PermissionController::assign/$1');
    $routes->post('permissions/(:num)/save',        'Admin\PermissionController::save/$1');
    $routes->post('permissions/(:num)/revoke/(:num)', 'Admin\PermissionController::revoke/$1/$2');

    // Activity Logs
    $routes->get('logs', 'Admin\LogController::index');

    // Client Onboarding (legacy, redirects)
    $routes->post('clients/create', 'Admin\ClientOnboardingController::create');
});

// JSON Client Provisioning (React-compatible)
$routes->group('api/admin', ['filter' => ['auth', 'role:admin']], static function ($routes) {
    $routes->get('company-types', 'Api\\Admin\\CompanyTypeController::index');
    $routes->post('company-types', 'Api\\Admin\\CompanyTypeController::store');
    $routes->get('company-types/(:num)/folder-templates', 'Api\\Admin\\CompanyTypeController::folderTemplates/$1');
    $routes->post('company-types/(:num)/folder-templates', 'Api\\Admin\\CompanyTypeController::storeFolderTemplate/$1');
    $routes->put('folder-templates/(:num)', 'Api\\Admin\\CompanyTypeController::updateFolderTemplate/$1');
    $routes->delete('folder-templates/(:num)', 'Api\\Admin\\CompanyTypeController::deleteFolderTemplate/$1');
    $routes->post('clients/provision', 'Api\\Admin\\ClientProvisioningController::provision');
});



// ── Employee routes
$routes->group('employee', ['filter' => ['auth', 'role:employee,admin']], static function ($routes) {
    $routes->get('dashboard', 'Employee\DashboardController::index');
    $routes->get('folder/(:num)', 'Employee\FolderController::show/$1');
    $routes->get('download/(:num)', 'Employee\FileController::download/$1');
    $routes->post('upload/(:num)', 'Employee\FileController::upload/$1');
    $routes->get('folder/create/(:num)', 'Employee\FolderController::create/$1');
    $routes->post('folder/store', 'Employee\FolderController::store');
});

// ── Client routes ────────────────────────────────────────────
// ── Client routes ────────────────────────────────────────────
$routes->group('api/client', ['filter'=>['auth', 'role:client']], static function ($routes) {
    // Client folder files endpoint
    $routes->get('folders/(:num)/files', 'Api\\ClientController::files/$1', ['filter'=>['auth', 'role:client']]);
    // API endpoints for the React UI
    $routes->get('folders',               'Api\ClientController::index');
    $routes->get('folders/(:num)/files', 'Api\ClientController::files/$1');

    // (Optional) keep the legacy UI routes – comment them out if not needed
    // $routes->get('folder/(:num)',    'Client\\PortalController::folder/$1');
    // $routes->get('download/(:num)',  'Client\\PortalController::download/$1');
    // $routes->post('upload/(:num)',   'Client\\PortalController::upload/$1');
});

