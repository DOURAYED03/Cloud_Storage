<?php

namespace App\Controllers;

use App\Models\PermissionModel;
use CodeIgniter\Controller;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;
use Psr\Log\LoggerInterface;

/**
 * BaseController provides a convenient place for loading components
 * and performing functions that are needed by all your controllers.
 *
 * Extend this class in any new controllers:
 * ```
 *     class Home extends BaseController
 * ```
 *
 * For security, be sure to declare any new methods as protected or private.
 */
abstract class BaseController extends Controller
{
    /**
     * Be sure to declare properties for any property fetch you initialized.
     * The creation of dynamic property is deprecated in PHP 8.2.
     */
    protected ?PermissionModel $permissionModel = null;

    /**
     * @return void
     */
    public function initController(RequestInterface $request, ResponseInterface $response, LoggerInterface $logger)
    {
        // Load here all helpers you want to be available in your controllers that extend BaseController.
        // Caution: Do not put the this below the parent::initController() call below.
        // $this->helpers = ['form', 'url'];

        // Caution: Do not edit this line.
        parent::initController($request, $response, $logger);

        // Preload any models, libraries, etc, here.
        // $this->session = service('session');
    }

    // ─────────────────────────────────────────────────────────
    //  Permission helper
    // ─────────────────────────────────────────────────────────

    /**
     * Assert that the current user holds a specific permission on a folder.
     *
     * Admins bypass all permission checks automatically.
     *
     * @param  int    $folderId  The folder to check against.
     * @param  string $type      One of 'can_view', 'can_upload', 'can_download'.
     *
     * @throws \CodeIgniter\Exceptions\PageNotFoundException
     * @return void
     */
    protected function checkPermission(int $folderId, string $type): void
    {
        // Admins have full access to everything — skip the check.
        if (session()->get('user_role') === 'admin') {
            return;
        }

        $userId = (int) session()->get('user_id');

        // Lazy-load the model once per request.
        if ($this->permissionModel === null) {
            $this->permissionModel = new PermissionModel();
        }

        if (! $this->permissionModel->hasPermission($userId, $folderId, $type)) {
            // Return a 403 response and stop execution.
            throw \CodeIgniter\Exceptions\PageNotFoundException::forPageNotFound(
                'You do not have permission to perform this action.'
            );
        }
    }

    /**
     * Verify that the current admin owns the record.
     * Returns a 403 JSON response for API routes or a view for web routes.
     */
    protected function verifyTenantOwnership(int $recordId, string $modelClass, bool $isApi = false): bool
    {
        /** @var \CodeIgniter\Model $model */
        $model = new $modelClass();
        $record = $model->find($recordId);
        if (! $record) {
            // Record not found – treat as unauthorized
            if ($isApi) {
                $this->response->setStatusCode(403)->setJSON(['status' => 'error', 'message' => 'Record not found or access denied']);
                exit;
            }
            return false;
        }
        // Cast IDs to int for strict comparison
        $ownerId = (int) ($record->created_by ?? 0);
        $adminId = (int) session('admin_id');
        if ($ownerId !== $adminId) {
            if ($isApi) {
                $this->response->setStatusCode(403)->setJSON(['status' => 'error', 'message' => 'Forbidden: tenant mismatch']);
                exit;
            }
            // For web routes, render unauthorized page view
            echo view('errors/unauthorized');
            exit;
        }
        return true;
    }
}
