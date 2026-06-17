<?php

namespace App\Controllers\Admin;

use App\Controllers\BaseController;
use App\Models\ActivityLogModel;
use App\Models\UserModel;

/**
 * LogController — Admin Activity Logs
 *
 * Displays a paginated, filterable view of system activity logs.
 */
class LogController extends BaseController
{
    public function index()
    {
        $logModel  = new ActivityLogModel();
        $userModel = new UserModel();
        // Restrict logs to the current admin's tenant
        $logModel->where('created_by', (int) session('admin_id'));

        // ── 1. Get Filters ───────────────────────────────────────
        $userId    = $this->request->getGet('user_id');
        $startDate = $this->request->getGet('start_date');
        $endDate   = $this->request->getGet('end_date');

        // ── 2. Build Query ───────────────────────────────────────
        $logModel->select('activity_logs.*, users.name as user_name')
                 ->join('users', 'users.id = activity_logs.user_id', 'left')
                 ->orderBy('activity_logs.created_at', 'DESC');

        if (! empty($userId)) {
            $logModel->where('activity_logs.user_id', $userId);
        }

        if (! empty($startDate)) {
            $logModel->where('activity_logs.created_at >=', $startDate . ' 00:00:00');
        }

        if (! empty($endDate)) {
            $logModel->where('activity_logs.created_at <=', $endDate . ' 23:59:59');
        }

        // ── 3. Render View ───────────────────────────────────────
        $data = [
            'pageTitle' => 'Activity Logs',
            'users'     => $userModel->findAll(),     // For dropdown
            'logs'      => $logModel->paginate(20),   // 20 per page
            'pager'     => $logModel->pager,          // Pagination links
        ];

        return view('admin/logs/index', $data);
    }
}
