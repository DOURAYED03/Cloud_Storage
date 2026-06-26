import { useState, useRef } from "react";
import {
  X,
  Save,
  Folder,
  FolderPlus,
  Trash2,
  Edit3,
  Check,
  ChevronRight,
  ChevronDown,
  Plus,
} from "lucide-react";
import { toast } from "sonner";
import { createCompanyType, createFolderTemplate } from "../services/companyTypeService";
import { FolderTemplate } from "../services/api";

// ─── Types ──────────────────────────────────────────────────────────────────

interface TreeNode {
  id: string;           // local temp id
  name: string;
  children: TreeNode[];
  expanded: boolean;
}

interface CreateCompanyTypeModalProps {
  open: boolean;
  onClose: () => void;
  companyTypes: { id: number; name: string }[];
  selectedCompanyTypeId: number | null;
  templates: FolderTemplate[];
  setTemplates: React.Dispatch<React.SetStateAction<FolderTemplate[]>>;
  loadTemplates: (companyTypeId: number) => Promise<void>;
  reloadCompanyTypes: () => Promise<void>;
  setSelectedCompanyTypeId: React.Dispatch<React.SetStateAction<number | null>>;
  setSaving: React.Dispatch<React.SetStateAction<boolean>>;
  setLoadingTemplates: React.Dispatch<React.SetStateAction<boolean>>;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

let _uid = 0;
const uid = () => `node_${++_uid}`;

/** Deep-clone a tree node array */
const cloneTree = (nodes: TreeNode[]): TreeNode[] =>
  nodes.map((n) => ({ ...n, children: cloneTree(n.children) }));

/** Flatten tree to a list with parentId (string) for API submission */
function flattenForSave(
  nodes: TreeNode[],
  parentId: string | null = null
): Array<{ id: string; name: string; parentId: string | null }> {
  return nodes.flatMap((n) => [
    { id: n.id, name: n.name, parentId },
    ...flattenForSave(n.children, n.id),
  ]);
}

/** Mutate (immutably) — add a child to node with matching id */
function addChild(nodes: TreeNode[], parentId: string, child: TreeNode): TreeNode[] {
  return nodes.map((n) => {
    if (n.id === parentId) {
      return { ...n, expanded: true, children: [...n.children, child] };
    }
    return { ...n, children: addChild(n.children, parentId, child) };
  });
}

/** Rename a node */
function renameNode(nodes: TreeNode[], id: string, name: string): TreeNode[] {
  return nodes.map((n) => {
    if (n.id === id) return { ...n, name };
    return { ...n, children: renameNode(n.children, id, name) };
  });
}

/** Toggle expand */
function toggleExpand(nodes: TreeNode[], id: string): TreeNode[] {
  return nodes.map((n) => {
    if (n.id === id) return { ...n, expanded: !n.expanded };
    return { ...n, children: toggleExpand(n.children, id) };
  });
}

/** Delete a node by id */
function deleteNode(nodes: TreeNode[], id: string): TreeNode[] {
  return nodes
    .filter((n) => n.id !== id)
    .map((n) => ({ ...n, children: deleteNode(n.children, id) }));
}

// ─── TreeNodeRow Component ───────────────────────────────────────────────────

interface TreeNodeRowProps {
  node: TreeNode;
  depth: number;
  onAddChild: (parentId: string) => void;
  onDelete: (id: string) => void;
  onToggle: (id: string) => void;
  onStartRename: (id: string, name: string) => void;
  editingId: string | null;
  editingName: string;
  setEditingName: (v: string) => void;
  onConfirmRename: () => void;
}

function TreeNodeRow({
  node,
  depth,
  onAddChild,
  onDelete,
  onToggle,
  onStartRename,
  editingId,
  editingName,
  setEditingName,
  onConfirmRename,
}: TreeNodeRowProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const hasChildren = node.children.length > 0;
  const isEditing = editingId === node.id;

  return (
    <div>
      <div
        className="group flex items-center gap-1.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted/60"
        style={{ paddingLeft: `${8 + depth * 20}px` }}
      >
        {/* Expand / collapse arrow */}
        <button
          type="button"
          onClick={() => hasChildren && onToggle(node.id)}
          className={`flex h-5 w-5 items-center justify-center rounded text-muted-foreground transition-colors ${hasChildren ? "hover:bg-accent cursor-pointer" : "opacity-0 pointer-events-none"}`}
        >
          {node.expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
        </button>

        {/* Folder icon */}
        <Folder size={15} style={{ color: "var(--cs-blue)", flexShrink: 0 }} />

        {/* Name / inline edit */}
        {isEditing ? (
          <input
            ref={inputRef}
            autoFocus
            value={editingName}
            onChange={(e) => setEditingName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") onConfirmRename();
              if (e.key === "Escape") onConfirmRename();
            }}
            className="flex-1 min-w-0 rounded border border-primary bg-background px-2 py-0.5 text-sm outline-none"
          />
        ) : (
          <span
            className="flex-1 min-w-0 truncate text-sm font-medium select-none"
            onDoubleClick={() => onStartRename(node.id, node.name)}
          >
            {node.name}
          </span>
        )}

        {/* Actions */}
        <div className="flex items-center gap-0.5 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
          {isEditing ? (
            <button
              type="button"
              onClick={onConfirmRename}
              className="flex h-7 w-7 items-center justify-center rounded hover:bg-background text-green-500"
              title="Confirm rename"
            >
              <Check size={13} />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onStartRename(node.id, node.name)}
              className="flex h-7 w-7 items-center justify-center rounded hover:bg-background text-muted-foreground"
              title="Rename"
            >
              <Edit3 size={13} />
            </button>
          )}
          <button
            type="button"
            onClick={() => onAddChild(node.id)}
            className="flex h-7 w-7 items-center justify-center rounded hover:bg-background text-muted-foreground"
            title="Add subfolder"
          >
            <FolderPlus size={13} />
          </button>
          <button
            type="button"
            onClick={() => onDelete(node.id)}
            className="flex h-7 w-7 items-center justify-center rounded hover:bg-destructive/10 text-destructive"
            title="Delete"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {/* Children */}
      {hasChildren && node.expanded && (
        <div>
          {node.children.map((child) => (
            <TreeNodeRow
              key={child.id}
              node={child}
              depth={depth + 1}
              onAddChild={onAddChild}
              onDelete={onDelete}
              onToggle={onToggle}
              onStartRename={onStartRename}
              editingId={editingId}
              editingName={editingName}
              setEditingName={setEditingName}
              onConfirmRename={onConfirmRename}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main Modal ──────────────────────────────────────────────────────────────

export default function CreateCompanyTypeModal({
  open,
  onClose,
  loadTemplates,
  reloadCompanyTypes,
  setSelectedCompanyTypeId,
  setSaving,
}: CreateCompanyTypeModalProps) {
  const [companyName, setCompanyName] = useState("");
  const [tree, setTree] = useState<TreeNode[]>([]);
  const [saving, setLocalSaving] = useState(false);

  // Inline rename state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  // ── Quick-add bar state ────────────────────────────────────────────────────
  const [quickName, setQuickName] = useState("");

  // ── Tree mutations ─────────────────────────────────────────────────────────

  const addRootFolder = () => {
    const name = quickName.trim() || "New Folder";
    setTree((prev) => [
      ...prev,
      { id: uid(), name, children: [], expanded: true },
    ]);
    setQuickName("");
  };

  const handleAddChild = (parentId: string) => {
    const child: TreeNode = { id: uid(), name: "New Folder", children: [], expanded: true };
    setTree((prev) => addChild(prev, parentId, child));
    // immediately enter rename
    setEditingId(child.id);
    setEditingName(child.name);
  };

  const handleDelete = (id: string) => {
    if (editingId === id) setEditingId(null);
    setTree((prev) => deleteNode(prev, id));
  };

  const handleToggle = (id: string) => {
    setTree((prev) => toggleExpand(prev, id));
  };

  const handleStartRename = (id: string, name: string) => {
    setEditingId(id);
    setEditingName(name);
  };

  const handleConfirmRename = () => {
    if (editingId && editingName.trim()) {
      setTree((prev) => renameNode(prev, editingId, editingName.trim()));
    }
    setEditingId(null);
    setEditingName("");
  };

  // ── Save All ───────────────────────────────────────────────────────────────

  const handleSaveAll = async () => {
    if (!companyName.trim()) {
      toast.error("Company type name is required");
      return;
    }
    setLocalSaving(true);
    setSaving(true);
    try {
      // 1. Create company type
      const { id: companyIdStr } = await createCompanyType(companyName.trim());
      const companyId = Number(companyIdStr);

      // 2. Flatten the tree and save sequentially, tracking real API ids per local id
      const localToApiId = new Map<string, string>();

      const saveNode = async (node: TreeNode, parentLocalId: string | null) => {
        const parentApiId = parentLocalId ? (localToApiId.get(parentLocalId) ?? null) : null;
        const result = await createFolderTemplate({
          name: node.name,
          companyTypeId: companyIdStr,
          parentId: parentApiId,
        });
        localToApiId.set(node.id, result.id);
        for (const child of node.children) {
          await saveNode(child, node.id);
        }
      };

      for (const root of tree) {
        await saveNode(root, null);
      }

      toast.success("Company type and folder templates created!");
      // Reload sidebar, auto-select the new type, and load its templates
      await reloadCompanyTypes();
      setSelectedCompanyTypeId(companyId);
      await loadTemplates(companyId);
      // reset
      setCompanyName("");
      setTree([]);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create company type";
      toast.error(msg);
    } finally {
      setLocalSaving(false);
      setSaving(false);
    }
  };

  const handleClose = () => {
    if (saving) return;
    setCompanyName("");
    setTree([]);
    setEditingId(null);
    setQuickName("");
    onClose();
  };

  if (!open) return null;

  const nodeCount = flattenForSave(tree).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={handleClose} />

      <div
        className="relative bg-card border border-border rounded-2xl shadow-2xl z-10 flex flex-col"
        style={{ width: "min(680px, 96vw)", maxHeight: "90vh" }}
      >
        {/* ── Header ─────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4 shrink-0">
          <div>
            <h2 className="text-base font-bold">Create Company Type</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Define a name and build the default folder structure.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-accent text-muted-foreground"
          >
            <X size={16} />
          </button>
        </div>

        {/* ── Body ───────────────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">

          {/* Company type name */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              Company Type Name
            </label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Healthcare, Retail, Tech..."
              autoFocus
              className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary transition-colors"
            />
          </div>

          {/* Folder Tree builder */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Folder Structure
                {nodeCount > 0 && (
                  <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                    {nodeCount} folder{nodeCount > 1 ? "s" : ""}
                  </span>
                )}
              </label>
            </div>

            {/* Quick-add root folder */}
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                value={quickName}
                onChange={(e) => setQuickName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addRootFolder()}
                placeholder="Root folder name..."
                className="flex-1 h-9 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary transition-colors"
              />
              <button
                type="button"
                onClick={addRootFolder}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-white transition-opacity"
                style={{ background: "var(--cs-blue)" }}
              >
                <Plus size={14} />
                Add Root
              </button>
            </div>

            {/* Tree display */}
            <div
              className="rounded-xl border border-border bg-background overflow-y-auto"
              style={{ minHeight: 120, maxHeight: 320 }}
            >
              {tree.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-center text-muted-foreground">
                  <Folder size={32} className="mb-2 opacity-30" />
                  <p className="text-sm">No folders yet.</p>
                  <p className="text-xs mt-0.5">Type a name above and click "Add Root".</p>
                </div>
              ) : (
                <div className="py-2">
                  {tree.map((node) => (
                    <TreeNodeRow
                      key={node.id}
                      node={node}
                      depth={0}
                      onAddChild={handleAddChild}
                      onDelete={handleDelete}
                      onToggle={handleToggle}
                      onStartRename={handleStartRename}
                      editingId={editingId}
                      editingName={editingName}
                      setEditingName={setEditingName}
                      onConfirmRename={handleConfirmRename}
                    />
                  ))}
                </div>
              )}
            </div>

            {tree.length > 0 && (
              <p className="mt-1.5 text-xs text-muted-foreground">
                💡 Hover any folder to see actions — click <strong>+</strong> to add a subfolder, or double-click a name to rename.
              </p>
            )}
          </div>
        </div>

        {/* ── Footer ─────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between border-t border-border px-6 py-4 shrink-0">
          <p className="text-xs text-muted-foreground">
            {nodeCount === 0
              ? "No folders — you can add them later."
              : `${nodeCount} folder${nodeCount > 1 ? "s" : ""} will be saved.`}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={saving}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-border px-4 text-sm font-semibold hover:bg-accent disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={saving || !companyName.trim()}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold text-white disabled:opacity-50"
              style={{ background: "var(--cs-blue)" }}
            >
              {saving ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              ) : (
                <Save size={15} />
              )}
              Save All
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
