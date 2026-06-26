import { useEffect, useMemo, useState } from "react";
import {
  Building2,
  Edit3,
  Folder,
  FolderPlus,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AppLayout } from "../components/layout/AppLayout";
import {
  createFolderTemplate,
  deleteFolderTemplate,
  getCompanyTypeFolderTemplates,
  getCompanyTypesForAdmin,
  updateFolderTemplate,
  type CompanyType,
  type FolderTemplate,
} from "../services/api";
import CreateCompanyTypeModal from "../components/CreateCompanyTypeModal";

type TemplateNode = FolderTemplate & { children: TemplateNode[] };
type FormMode = "create" | "edit";

export function buildTree(items: FolderTemplate[]): TemplateNode[] {
  const byId = new Map<number, TemplateNode>();
  const roots: TemplateNode[] = [];

  items.forEach((item) => {
    byId.set(item.id, { ...item, children: [] });
  });

  byId.forEach((node) => {
    if (node.parent_id && byId.has(node.parent_id)) {
      byId.get(node.parent_id)!.children.push(node);
    } else {
      roots.push(node);
    }
  });

  const sortNodes = (nodes: TemplateNode[]) => {
    nodes.sort((a, b) => a.name.localeCompare(b.name));
    nodes.forEach((node) => sortNodes(node.children));
  };

  sortNodes(roots);
  return roots;
}

function collectDescendantIds(nodeId: number, nodes: TemplateNode[]): Set<number> {
  const result = new Set<number>();

  const visit = (node: TemplateNode) => {
    if (node.id === nodeId || result.has(node.id)) {
      node.children.forEach((child) => {
        result.add(child.id);
        visit(child);
      });
      return;
    }

    node.children.forEach(visit);
  };

  nodes.forEach(visit);
  return result;
}

function flattenNodes(nodes: TemplateNode[], level = 0): Array<TemplateNode & { level: number }> {
  return nodes.flatMap((node) => [
    { ...node, level },
    ...flattenNodes(node.children, level + 1),
  ]);
}

export function TemplateTree({
  nodes,
  selectedId,
  onEdit,
  onCreateChild,
  onDelete,
}: {
  nodes: TemplateNode[];
  selectedId?: number;
  onEdit: (node: FolderTemplate) => void;
  onCreateChild: (node: FolderTemplate) => void;
  onDelete: (node: FolderTemplate) => void;
}) {
  if (nodes.length === 0) {
    return (
      <div className="py-14 text-center text-sm text-muted-foreground">
        No folder templates yet.
      </div>
    );
  }

  return (
    <div className="divide-y divide-border">
      {nodes.map((node) => (
        <div key={node.id} className="py-2">
          <TemplateTreeRow
            node={node}
            level={0}
            selectedId={selectedId}
            onEdit={onEdit}
            onCreateChild={onCreateChild}
            onDelete={onDelete}
          />
        </div>
      ))}
    </div>
  );
}

function TemplateTreeRow({
  node,
  level,
  selectedId,
  onEdit,
  onCreateChild,
  onDelete,
}: {
  node: TemplateNode;
  level: number;
  selectedId?: number;
  onEdit: (node: FolderTemplate) => void;
  onCreateChild: (node: FolderTemplate) => void;
  onDelete: (node: FolderTemplate) => void;
}) {
  const isSelected = selectedId === node.id;

  return (
    <div>
      <div
        className="group grid min-h-11 grid-cols-[1fr_auto] items-center gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-muted/60"
        style={{
          marginLeft: level * 24,
          background: isSelected ? "var(--cs-blue-light)" : undefined,
        }}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <Folder size={16} style={{ color: "var(--cs-blue)" }} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{node.name}</p>
            <p className="text-xs text-muted-foreground">
              {node.children.length} child{node.children.length === 1 ? "" : "ren"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 opacity-100 lg:opacity-0 lg:transition-opacity lg:group-hover:opacity-100">
          <button
            type="button"
            onClick={() => onCreateChild(node)}
            className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-background"
            title="Add child folder"
          >
            <FolderPlus size={15} />
          </button>
          <button
            type="button"
            onClick={() => onEdit(node)}
            className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-background"
            title="Edit folder"
          >
            <Edit3 size={15} />
          </button>
          <button
            type="button"
            onClick={() => onDelete(node)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-destructive hover:bg-destructive/10"
            title="Delete folder"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
      {node.children.length > 0 && (
        <div className="mt-1 space-y-1">
          {node.children.map((child) => (
            <TemplateTreeRow
              key={child.id}
              node={child}
              level={level + 1}
              selectedId={selectedId}
              onEdit={onEdit}
              onCreateChild={onCreateChild}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function FolderTemplateManagement() {
  const [companyTypes, setCompanyTypes] = useState<CompanyType[]>([]);
  const [selectedCompanyTypeId, setSelectedCompanyTypeId] = useState<number | null>(null);
  const [templates, setTemplates] = useState<FolderTemplate[]>([]);
  const [loadingTypes, setLoadingTypes] = useState(true);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formMode, setFormMode] = useState<FormMode>("create");
  const [editingTemplateId, setEditingTemplateId] = useState<number | null>(null);
  const [folderName, setFolderName] = useState("");
  const [parentId, setParentId] = useState<number | "">("");

  const selectedCompanyType = companyTypes.find((type) => type.id === selectedCompanyTypeId) ?? null;
  const tree = useMemo(() => buildTree(templates), [templates]);
  const flatTemplates = useMemo(() => flattenNodes(tree), [tree]);

  const blockedParentIds = useMemo(() => {
    if (!editingTemplateId) return new Set<number>();
    const blocked = collectDescendantIds(editingTemplateId, tree);
    blocked.add(editingTemplateId);
    return blocked;
  }, [editingTemplateId, tree]);

  const parentOptions = flatTemplates.filter((template) => !blockedParentIds.has(template.id));

  const resetForm = () => {
    setFormMode("create");
    setEditingTemplateId(null);
    setFolderName("");
    setParentId("");
  };

  const loadTemplates = async (companyTypeId: number) => {
    setLoadingTemplates(true);
    try {
      const data = await getCompanyTypeFolderTemplates(companyTypeId);
      setTemplates(data);
    } catch (err: any) {
      toast.error(err?.message || "Failed to load folder templates");
      setTemplates([]);
    } finally {
      setLoadingTemplates(false);
    }
  };

  const loadCompanyTypes = async () => {
    setLoadingTypes(true);
    try {
      const data = await getCompanyTypesForAdmin();
      setCompanyTypes(data);
      setSelectedCompanyTypeId((current) => current ?? data[0]?.id ?? null);
    } catch (err: any) {
      toast.error(err?.message || "Failed to load company types");
      setCompanyTypes([]);
      setSelectedCompanyTypeId(null);
    } finally {
      setLoadingTypes(false);
    }
  };

  useEffect(() => {
    loadCompanyTypes();
  }, []);

  useEffect(() => {
    resetForm();
    if (selectedCompanyTypeId) {
      void loadTemplates(selectedCompanyTypeId);
    } else {
      setTemplates([]);
    }
  }, [selectedCompanyTypeId]);

  const [showCreateModal, setShowCreateModal] = useState(false);

  const openCreateModal = () => setShowCreateModal(true);

  const closeCreateModal = () => setShowCreateModal(false);

  const startCreateChild = (template: FolderTemplate) => {
    setFormMode("create");
    setEditingTemplateId(null);
    setFolderName("");
    setParentId(template.id);
  };

  const startCreateRoot = () => {
    setFormMode("create");
    setEditingTemplateId(null);
    setFolderName("");
    setParentId("");
  };

  const startEdit = (template: FolderTemplate) => {
    setFormMode("edit");
    setEditingTemplateId(template.id);
    setFolderName(template.name);
    setParentId(template.parent_id ?? "");
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!selectedCompanyTypeId) {
      toast.error("Select a company type first");
      return;
    }

    const name = folderName.trim();
    if (!name) {
      toast.error("Folder name is required");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name,
        parent_id: parentId === "" ? null : Number(parentId),
      };

      if (formMode === "edit" && editingTemplateId) {
        await updateFolderTemplate(editingTemplateId, payload);
        toast.success("Folder template updated");
      } else {
        await createFolderTemplate(selectedCompanyTypeId, payload);
        toast.success("Folder template created");
      }

      resetForm();
      await loadTemplates(selectedCompanyTypeId);
    } catch (err: any) {
      toast.error(err?.message || "Failed to save folder template");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (template: FolderTemplate) => {
    if (!selectedCompanyTypeId) return;

    const hasChildren = templates.some((item) => item.parent_id === template.id);
    if (hasChildren) {
      toast.error("Delete child folders first");
      return;
    }

    const confirmed = window.confirm(`Delete "${template.name}"?`);
    if (!confirmed) return;

    try {
      await deleteFolderTemplate(template.id);
      toast.success("Folder template deleted");
      if (editingTemplateId === template.id) resetForm();
      await loadTemplates(selectedCompanyTypeId);
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete folder template");
    }
  };

  return (
    <AppLayout>
      <div className="mx-auto max-w-7xl space-y-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold">Folder Templates</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage the default folder structures generated for each client company type.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => selectedCompanyTypeId && loadTemplates(selectedCompanyTypeId)}
              disabled={!selectedCompanyTypeId || loadingTemplates}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border px-4 text-sm font-semibold hover:bg-accent disabled:opacity-50"
            >
              <RefreshCw size={16} className={loadingTemplates ? "animate-spin" : ""} />
              Refresh
            </button>
            <button
              type="button"
              onClick={openCreateModal}
            disabled={!selectedCompanyTypeId}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border px-4 text-sm font-semibold text-white disabled:opacity-50"
            style={{ background: "var(--cs-blue)" }}
          >
            <FolderPlus size={16} />
            Ajouter template
          </button>
          {/* Create Company Type Modal */}
          <CreateCompanyTypeModal
            open={showCreateModal}
            onClose={closeCreateModal}
            companyTypes={companyTypes}
            selectedCompanyTypeId={selectedCompanyTypeId}
            templates={templates}
            setTemplates={setTemplates}
            loadTemplates={loadTemplates}
            reloadCompanyTypes={loadCompanyTypes}
            setSelectedCompanyTypeId={setSelectedCompanyTypeId}
            setSaving={setSaving}
            setLoadingTemplates={setLoadingTemplates}
          />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_1fr_340px]">
          <section className="rounded-xl border border-border bg-card">
            <div className="flex items-center gap-2 border-b border-border px-4 py-3">
              <Building2 size={16} style={{ color: "var(--cs-blue)" }} />
              <p className="text-sm font-semibold">Company Types</p>
            </div>
            <div className="max-h-[calc(100vh-220px)] overflow-y-auto p-2">
              {loadingTypes ? (
                <div className="py-8 text-center text-sm text-muted-foreground">Loading...</div>
              ) : companyTypes.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">No company types found.</div>
              ) : (
                companyTypes.map((type) => {
                  const active = type.id === selectedCompanyTypeId;
                  return (
                    <button
                      key={type.id}
                      type="button"
                      onClick={() => setSelectedCompanyTypeId(type.id)}
                      className="mb-1 flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm transition-colors hover:bg-muted"
                      style={{
                        background: active ? "var(--cs-blue-light)" : undefined,
                        color: active ? "var(--cs-blue)" : undefined,
                        fontWeight: active ? 700 : 500,
                      }}
                    >
                      <Folder size={15} />
                      <span className="truncate">{type.name}</span>
                    </button>
                  );
                })
              )}
            </div>
          </section>

          <section className="min-w-0 rounded-xl border border-border bg-card">
            <div className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="truncate text-base font-semibold">
                  {selectedCompanyType?.name ?? "Select a company type"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {templates.length} folder template{templates.length === 1 ? "" : "s"}
                </p>
              </div>
              <button
                type="button"
                onClick={startCreateRoot}
                disabled={!selectedCompanyTypeId}
                className="inline-flex h-9 items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold text-white disabled:opacity-50"
                style={{ background: "var(--cs-blue)" }}
              >
                <Plus size={15} />
                Root Folder
              </button>
            </div>
            <div className="max-h-[calc(100vh-260px)] overflow-y-auto p-4">
              {loadingTemplates ? (
                <div className="py-14 text-center text-sm text-muted-foreground">Loading templates...</div>
              ) : (
                <TemplateTree
                  nodes={tree}
                  selectedId={editingTemplateId ?? undefined}
                  onEdit={startEdit}
                  onCreateChild={startCreateChild}
                  onDelete={handleDelete}
                />
              )}
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div className="flex items-center gap-2">
                {formMode === "edit" ? <Edit3 size={16} /> : <FolderPlus size={16} />}
                <p className="text-sm font-semibold">
                  {formMode === "edit" ? "Edit Template Folder" : "Add Template Folder"}
                </p>
              </div>
              {(folderName || parentId !== "" || formMode === "edit") && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-accent"
                  title="Clear form"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                  Folder name
                </label>
                <input
                  value={folderName}
                  onChange={(event) => setFolderName(event.target.value)}
                  placeholder="Contracts"
                  className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-muted-foreground">
                  Parent folder
                </label>
                <select
                  value={parentId}
                  onChange={(event) => setParentId(event.target.value ? Number(event.target.value) : "")}
                  className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary"
                >
                  <option value="">Root folder</option>
                  {parentOptions.map((template) => (
                    <option key={template.id} value={template.id}>
                      {"--".repeat(template.level)} {template.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={saving || !selectedCompanyTypeId}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg text-sm font-semibold text-white disabled:opacity-50"
                style={{ background: "var(--cs-blue)" }}
              >
                {saving ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                ) : (
                  <Save size={15} />
                )}
                {formMode === "edit" ? "Save Changes" : "Create Folder"}
              </button>
            </form>
          </section>
        </div>
      </div>
    </AppLayout>
  );
}
