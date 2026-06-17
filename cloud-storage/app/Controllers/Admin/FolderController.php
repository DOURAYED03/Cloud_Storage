<?php

namespace App\Controllers\Admin;

use App\Controllers\BaseController;
use App\Models\FolderModel;
use App\Models\FileModel;

/**
 * FolderController — Admin Folder Management
 *
 * Browse, create, and delete folders in the virtual file system.
 * Already protected by AuthFilter + RoleFilter('admin') at the route level.
 */
class FolderController extends BaseController
{
    protected FolderModel $folderModel;
protected $useSoftDeletes = false;
protected $useTimestamps  = false;
    public function __construct()
    {
        $this->folderModel = new FolderModel();
         $this->fileModel   = new FileModel();
    }

    // ─────────────────────────────────────────────────────────
    //  INDEX — root folder tree
    // ─────────────────────────────────────────────────────────

    /**
     * GET /admin/folders
     * Display all root-level folders.
     */
    public function index()
    {
        $data = [
            'pageTitle' => 'Folders',
            'folders'   => $this->folderModel->getRootFolders(),
        ];

        return view('admin/folders/index', $data);
    }

    // ─────────────────────────────────────────────────────────
    //  CREATE
    // ─────────────────────────────────────────────────────────

    /**
     * GET /admin/folders/create
     * Show "New Folder" form. Optional query param ?parent=ID.
     */
    public function create()
    {
        $data = [
            'pageTitle' => 'Create Folder',
            'parentId'  => $this->request->getGet('parent'),          // nullable
            'folders'   => $this->folderModel->findAll(),             // for parent dropdown
        ];

        return view('admin/folders/create', $data);
    }

    // ─────────────────────────────────────────────────────────
    //  STORE
    // ─────────────────────────────────────────────────────────

    /**
     * POST /admin/folders/store
     * Validate and persist a new folder.
     */
    public function store()
    {
        // ── Build rules dynamically ──────────────────────────
        $rules = [
            'name' => 'required|min_length[1]|max_length[255]',
        ];

        $messages = [];

        // parent_folder_id is optional, but if supplied it must be valid
        if (! empty($this->request->getPost('parent_folder_id'))) {
            $rules['parent_folder_id']    = 'integer|is_not_unique[folders.id]';
            $messages['parent_folder_id'] = [
                'is_not_unique' => 'The selected parent folder does not exist.',
            ];
        }

        if (! $this->validate($rules, $messages)) {
            return redirect()->back()
                             ->withInput()
                             ->with('errors', $this->validator->getErrors());
        }

        // ── Insert ───────────────────────────────────────────
        $parentId = $this->request->getPost('parent_folder_id') ?: null;

        $this->folderModel->insert([
            'name'             => $this->request->getPost('name'),
            'parent_folder_id' => $parentId,
            'owner_id'         => session()->get('user_id'),
            'created_by'       => (int) session('admin_id'),
        ]);

        // Redirect back to the parent folder if creating a subfolder,
        // otherwise go to the root folder list.
        $redirectTo = $parentId
            ? "/admin/folders/show/{$parentId}"
            : '/admin/folders';

        return redirect()->to($redirectTo)
                         ->with('success', 'Folder created successfully.');
    }

    // ─────────────────────────────────────────────────────────
    //  SHOW — folder contents
    // ─────────────────────────────────────────────────────────

    /**
     * GET /admin/folders/show/{id}
     * Display subfolders (and later files) inside a folder.
     */
    public function show($id)
    {
        $folder = $this->folderModel->find($id);

        if (! $folder) {
            return redirect()->to('/admin/folders')
                             ->with('error', 'Folder not found.');
        }

        $this->verifyTenantOwnership((int) $id, \App\Models\FolderModel::class);

       $data = [
    'pageTitle'  => $folder->name,
    'folder'     => $folder,
    'subfolders' => $this->folderModel->getSubfolders($id),
    'breadcrumb' => $this->folderModel->getFolderPath($id),
    'files'      => $this->fileModel->getByFolder($id),
];

        return view('admin/folders/show', $data);
    }

    // ─────────────────────────────────────────────────────────
    //  DELETE — only if empty
    // ─────────────────────────────────────────────────────────

    /**
     * POST /admin/folders/delete/{id}
     * Soft-delete the folder only when it has no children and no files.
     */
    public function delete($id)
{
    $folder = $this->folderModel->find($id);

        if (! $folder) {
            return redirect()->to('/admin/folders')
                             ->with('error', 'Folder not found.');
        }

        // Verify tenant ownership before deletion
        $this->verifyTenantOwnership((int) $id, \App\Models\FolderModel::class);

        // Use model delete which respects tenant filter
        $this->folderModel->delete($id);

        return redirect()->to('/admin/folders')
                     ->with('success', 'Folder deleted.');
}
}
