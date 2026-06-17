import { useEffect, useState } from "react";
import { X, Shield, Save } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "../../context/LanguageContext";
import {
  getAdminFolders,
  getUserPermissions,
  saveUserPermissions,
  type Folder as ApiFolder,
} from "../../services/api";

interface FolderPermEntry {
  folderId: string;
  folderName: string;
  displayName: string;
  view: boolean;
  upload: boolean;
  download: boolean;
}

interface PermissionModalProps {
  open: boolean;
  onClose: () => void;
  userId: string;
  targetName: string;
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      onClick={onChange}
      className="relative w-9 h-5 rounded-full transition-all duration-200 shrink-0"
      style={{ background: checked ? "var(--cs-blue)" : "var(--switch-background)" }}
    >
      <span
        className="absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform duration-200 shadow-sm"
        style={{ transform: checked ? "translateX(16px)" : "translateX(0)" }}
      />
    </button>
  );
}

export function PermissionModal({ open, onClose, userId, targetName }: PermissionModalProps) {
  const { t } = useLanguage();
  const [perms, setPerms] = useState<FolderPermEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !userId) return;

    const loadPermissions = async () => {
      setLoading(true);
      try {
        const [folders, existing] = await Promise.all([
          getAdminFolders(),
          getUserPermissions(Number(userId)),
        ]);

        const permByFolder = new Map(
          existing.map((perm) => [
            String(perm.folder_id),
            {
              view: Boolean(perm.can_view),
              upload: Boolean(perm.can_upload),
              download: Boolean(perm.can_download),
            },
          ]),
        );

        setPerms(
          folders.map((folder: ApiFolder) => {
            const current = permByFolder.get(String(folder.id));
            const displayName =
              folder.owner_role === "client" && folder.owner_name
                ? `${folder.name} - ${folder.owner_name}`
                : folder.name;

            return {
              folderId: String(folder.id),
              folderName: folder.name,
              displayName,
              view: current?.view ?? false,
              upload: current?.upload ?? false,
              download: current?.download ?? false,
            };
          }),
        );
      } catch (err: any) {
        toast.error(err.message || t("toast_load_perms_failed"));
        setPerms([]);
      } finally {
        setLoading(false);
      }
    };

    loadPermissions();
  }, [open, userId]);

  if (!open) return null;

  const toggle = (folderId: string, field: "view" | "upload" | "download") => {
    setPerms((prev) =>
      prev.map((p) => (p.folderId === folderId ? { ...p, [field]: !p[field] } : p)),
    );
  };

  const handleSave = async () => {
    if (!userId) return;

    setSaving(true);
    try {
      await saveUserPermissions(
        Number(userId),
        perms.map((perm) => ({
          folder_id: Number(perm.folderId),
          can_view: perm.view,
          can_upload: perm.upload,
          can_download: perm.download,
        })),
      );
      toast.success(t("toast_perms_saved_success"));
      onClose();
    } catch (err: any) {
      toast.error(err.message || t("toast_failed_save_perms"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg p-6 z-10">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "rgba(22,119,255,0.1)" }}>
              <Shield size={18} style={{ color: "var(--cs-blue)" }} />
            </div>
            <div>
              <h3 style={{ fontSize: "16px", fontWeight: 700 }}>{t("page.admin.permissions.title")}</h3>
              <p style={{ fontSize: "12px", color: "var(--muted-foreground)" }}>{targetName}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-accent transition-colors text-muted-foreground">
            <X size={16} />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2 px-4 py-2 mb-2 rounded-lg" style={{ background: "var(--muted)" }}>
          <p style={{ fontSize: "11px", fontWeight: 600, color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
            {t("nav_admin_folders")}
          </p>
          {[t("col_view"), t("col_upload"), t("col_download")].map((label) => (
            <p key={label} className="text-center" style={{ fontSize: "11px", fontWeight: 600, color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              {label}
            </p>
          ))}
        </div>

        <div className="space-y-2 max-h-72 overflow-y-auto">
          {loading ? (
            <div className="py-8 text-center" style={{ fontSize: "13px", color: "var(--muted-foreground)" }}>
              {t("loading_permissions")}
            </div>
          ) : perms.length === 0 ? (
            <div className="py-8 text-center" style={{ fontSize: "13px", color: "var(--muted-foreground)" }}>
              {t("no_folders_available")}
            </div>
          ) : (
            perms.map((p) => (
              <div key={p.folderId} className="grid grid-cols-4 gap-2 px-4 py-3 bg-background border border-border rounded-lg items-center">
                <p className="truncate" style={{ fontSize: "12.5px", fontWeight: 500 }}>{p.displayName}</p>
                <div className="flex justify-center">
                  <Toggle checked={p.view} onChange={() => toggle(p.folderId, "view")} />
                </div>
                <div className="flex justify-center">
                  <Toggle checked={p.upload} onChange={() => toggle(p.folderId, "upload")} />
                </div>
                <div className="flex justify-center">
                  <Toggle checked={p.download} onChange={() => toggle(p.folderId, "download")} />
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex gap-3 mt-5">
          <button
            onClick={onClose}
            disabled={saving}
            className="flex-1 py-2.5 rounded-lg border border-border hover:bg-accent transition-colors disabled:opacity-50"
            style={{ fontSize: "13.5px", fontWeight: 500 }}
          >
            {t("cancel")}
          </button>
          <button
            onClick={handleSave}
            disabled={saving || loading}
            className="flex-1 py-2.5 rounded-lg text-white flex items-center justify-center gap-2 transition-opacity hover:opacity-90 disabled:opacity-50"
            style={{ background: "var(--cs-blue)", fontSize: "13.5px", fontWeight: 500 }}
          >
            {saving ? (
              <>
                <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                {t("saving")}
              </>
            ) : (
              <>
                <Save size={14} /> {t("save_permissions")}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
