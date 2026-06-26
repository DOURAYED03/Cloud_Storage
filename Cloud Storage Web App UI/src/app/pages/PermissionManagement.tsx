import { useEffect, useState } from "react";
import { Save, Shield, Folder, Search, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { AppLayout } from "../components/layout/AppLayout";
import { type Role } from "../context/AppContext";
import { useLanguage } from "../context/LanguageContext";
import CompanyLogo from "../assets/company_logo.svg";
import {
  getAdminFolders,
  getAdminUsers,
  getFolderPermissions,
  saveFolderPermissions,
  type AdminUser,
  type Folder as ApiFolder,
} from "../services/api";

export interface PermissionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  department?: string;
  status: "active" | "inactive";
  createdAt: string;
}

type Perm = { view: boolean; upload: boolean; download: boolean };
type PermsMap = Record<string, Record<string, Perm>>;

const ROLE_STYLES: Record<Role, { bg: string; color: string }> = {
  admin: { bg: "rgba(22,119,255,0.1)", color: "var(--cs-blue)" },
  employee: { bg: "rgba(82,196,26,0.1)", color: "var(--cs-green)" },
  client: { bg: "rgba(114,46,209,0.1)", color: "var(--cs-purple)" },
};

function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      onClick={onChange}
      className="relative w-9 h-5 rounded-full transition-all duration-200"
      style={{ background: checked ? "var(--cs-blue)" : "var(--switch-background)" }}
    >
      <span
        className="absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-200"
        style={{ transform: checked ? "translateX(16px)" : "translateX(0)" }}
      />
    </button>
  );
}

export function PermissionManagement() {
  const { t } = useLanguage();
  const [folders, setFolders] = useState<Array<{ id: string; name: string; displayName: string; owner: string }>>([]);
  const [users, setUsers] = useState<PermissionUser[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<{ id: string; name: string; displayName: string } | null>(null);
  const [perms, setPerms] = useState<PermsMap>({});
  const [search, setSearch] = useState("");
  const [loadingPerms, setLoadingPerms] = useState(false);
  const [saving, setSaving] = useState(false);
const [expandedClients, setExpandedClients] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const loadData = async () => {
      try {
        const [folderData, userData] = await Promise.all([getAdminFolders(), getAdminUsers()]);
        const mappedFolders = folderData.map((folder: ApiFolder) => ({
          id: String(folder.id),
          name: folder.name,
          displayName:
            folder.owner_role === "client" && folder.owner_name
              ? `${folder.name} - ${folder.owner_name}`
              : folder.name,
          owner: folder.owner_name || "Unassigned",
        }));
        setFolders(mappedFolders);
        setSelectedFolder((current) => current ?? mappedFolders[0] ?? null);
        setUsers(userData.map((user: AdminUser) => ({
          id: String(user.id),
          name: user.name,
          email: user.email,
          role: ((user.role_name || user.role || "employee") as Role),
          status: "active",
          createdAt: user.created_at || "",
        })));
      } catch (err: any) {
        toast.error(err.message || t("toast_failed_load_perms"));
        setFolders([]);
        setUsers([]);
        setSelectedFolder(null);
      }
    };

    loadData();
  }, []);

  useEffect(() => {
    if (!selectedFolder) return;

    const loadFolderPermissions = async () => {
      setLoadingPerms(true);
      try {
        const data = await getFolderPermissions(Number(selectedFolder.id));
        const folderPerms: Record<string, Perm> = {};
        data.forEach((entry) => {
          folderPerms[String(entry.user_id)] = {
            view: Boolean(entry.can_view),
            upload: Boolean(entry.can_upload),
            download: Boolean(entry.can_download),
          };
        });
        setPerms((prev) => ({
          ...prev,
          [selectedFolder.id]: folderPerms,
        }));
      } catch (err: any) {
        toast.error(err.message || t("toast_failed_load_folder_perms"));
      } finally {
        setLoadingPerms(false);
      }
    };

    loadFolderPermissions();
  }, [selectedFolder?.id]);

  const nonAdmins = users.filter((u) => u.role !== "admin");
  const filtered = nonAdmins.filter((u) =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.role.includes(search.toLowerCase())
  );

  const getPerms = (userId: string): Perm => {
    if (!selectedFolder) return { view: false, upload: false, download: false };
    return perms[selectedFolder.id]?.[userId] ?? { view: false, upload: false, download: false };
  };

  const toggle = (userId: string, field: keyof Perm) => {
    if (!selectedFolder) return;
    setPerms((prev) => ({
      ...prev,
      [selectedFolder.id]: {
        ...prev[selectedFolder.id],
        [userId]: {
          ...getPerms(userId),
          [field]: !getPerms(userId)[field],
        },
      },
    }));
  };

  const handleSave = async () => {
    if (!selectedFolder) return;

    setSaving(true);
    try {
      await saveFolderPermissions(
        Number(selectedFolder.id),
        nonAdmins.map((user) => {
          const p = getPerms(user.id);
          return {
            user_id: Number(user.id),
            can_view: p.view,
            can_upload: p.upload,
            can_download: p.download,
          };
        }),
      );
      toast.success(t("toast_perms_saved").replace("{name}", selectedFolder.displayName));
    } catch (err: any) {
      toast.error(err.message || t("toast_failed_save_perms"));
    } finally {
      setSaving(false);
    }
  };

  const grantAll = (userId: string) => {
    if (!selectedFolder) return;
    setPerms((prev) => ({
      ...prev,
      [selectedFolder.id]: {
        ...prev[selectedFolder.id],
        [userId]: { view: true, upload: true, download: true },
      },
    }));
  };

  const revokeAll = (userId: string) => {
    if (!selectedFolder) return;
    setPerms((prev) => ({
      ...prev,
      [selectedFolder.id]: {
        ...prev[selectedFolder.id],
        [userId]: { view: false, upload: false, download: false },
      },
    }));
  };

  return (
    <AppLayout>
        <div className="flex items-center gap-3 p-4 bg-card border-b border-border" style={{ background: "rgba(22,119,255,0.05)" }}>
          <img src={CompanyLogo} alt="Company Logo" className="h-6 w-6 mr-2" />
          <span className="text-lg font-medium" style={{ color: "var(--cs-blue)" }}>{t("permissions")}</span>
        </div>
      <div className="max-w-6xl mx-auto space-y-5">
        {/* Info banner */}
        <div
          className="flex items-start gap-3 px-4 py-3.5 rounded-xl border"
          style={{ background: "rgba(22,119,255,0.05)", borderColor: "rgba(22,119,255,0.2)" }}
        >
          <Shield size={16} style={{ color: "var(--cs-blue)", marginTop: "2px" }} />
          <div>
            <p style={{ fontSize: "13px", fontWeight: 600, color: "var(--cs-blue)" }}>{t("rbac_title")}</p>
            <p style={{ fontSize: "12px", color: "var(--muted-foreground)" }}>
              {t("rbac_desc")}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          {/* Folder selector */}
          <div className="lg:col-span-1 bg-card border border-border rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-border" style={{ background: "var(--muted)" }}>
              <p style={{ fontSize: "12px", fontWeight: 600, color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                {t("select_folder")}
              </p>
            </div>
            <div className="py-2">
              {Object.entries(
                folders.reduce<Record<string, Array<{ id: string; name: string; displayName: string; owner: string }>>>((acc, folder) => {
                  const client = folder.owner || "Unassigned";
                  if (!acc[client]) acc[client] = [];
                  acc[client].push(folder);
                  return acc;
                }, {})
              ).map(([client, clientFolders]) => (
                <div key={client} className="mb-4">
                  <div
                    className="flex items-center justify-between cursor-pointer py-2 px-4 bg-card border border-border rounded-xl hover:border-primary/30 hover:shadow-md transition-all"
                    onClick={() =>
                      setExpandedClients(prev => ({
                        ...prev,
                        [client]: !prev[client],
                      }))
                    }
                  >
                    <h3 className="font-medium">{client} ({clientFolders.length})</h3>
                    <ChevronRight
                      size={16}
                      className={expandedClients[client] ? "transform rotate-90 transition-transform" : "transition-transform"}
                    />
                  </div>
                  {expandedClients[client] &&
                    clientFolders.map(folder => (
                      <button
                        key={folder.id}
                        onClick={() => setSelectedFolder(folder)}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-left transition-colors"
                        style={{
                          fontSize: "13px",
                          fontWeight: selectedFolder?.id === folder.id ? 600 : 400,
                          background: selectedFolder?.id === folder.id ? "var(--cs-blue-light)" : "transparent",
                          color: selectedFolder?.id === folder.id ? "var(--cs-blue)" : "var(--foreground)",
                        }}
                      >
                        <Folder size={15} style={{ color: selectedFolder?.id === folder.id ? "var(--cs-blue)" : "var(--muted-foreground)" }} />
                        <span className="truncate">{folder.displayName}</span>
                      </button>
                    ))
                  }
                </div>
              ))}
            </div>
          </div>

          {/* Permission matrix */}
          <div className="lg:col-span-3 bg-card border border-border rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border" style={{ background: "var(--muted)" }}>
              <div className="flex items-center gap-2">
                <Folder size={16} style={{ color: "var(--cs-blue)" }} />
                <p style={{ fontSize: "14px", fontWeight: 600 }}>{selectedFolder?.displayName ?? t("no_folder_selected")}</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={t("filter_users_placeholder")}
                    className="pl-8 pr-3 py-1.5 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground outline-none focus:border-primary"
                    style={{ fontSize: "12px", width: "150px" }}
                  />
                </div>
                <button
                  onClick={handleSave}
                  disabled={saving || loadingPerms}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white hover:opacity-90 transition-opacity disabled:opacity-50"
                  style={{ background: "var(--cs-blue)", fontSize: "12.5px", fontWeight: 500 }}
                >
                  {saving ? (
                    <>
                      <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      {t("saving")}
                    </>
                  ) : (
                    <>
                      <Save size={13} /> {t("save")}
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Matrix header */}
            <div
              className="grid px-5 py-3 border-b border-border"
              style={{ gridTemplateColumns: "2fr repeat(3, 1fr) 1fr", gap: "8px", background: "var(--muted)/50" }}
            >
              <p style={{ fontSize: "11px", fontWeight: 600, color: "var(--muted-foreground)", textTransform: "uppercase" }}>{t("col_user")}</p>
              {[t("col_view"), t("col_upload"), t("col_download")].map((label) => (
                <p key={label} className="text-center" style={{ fontSize: "11px", fontWeight: 600, color: "var(--muted-foreground)", textTransform: "uppercase" }}>
                  {label}
                </p>
              ))}
              <p className="text-center" style={{ fontSize: "11px", fontWeight: 600, color: "var(--muted-foreground)", textTransform: "uppercase" }}>{t("col_quick")}</p>
            </div>

            {/* User rows */}
            <div className="divide-y divide-border">
              {loadingPerms ? (
                <div className="py-10 text-center" style={{ color: "var(--muted-foreground)", fontSize: "13px" }}>
                  {t("loading_permissions")}
                </div>
              ) : filtered.map((user) => {
                const p = getPerms(user.id);
                const rs = ROLE_STYLES[user.role];
                const hasAny = p.view || p.upload || p.download;
                return (
                  <div
                    key={user.id}
                    className="grid px-5 py-3.5 items-center hover:bg-muted/20 transition-colors"
                    style={{ gridTemplateColumns: "2fr repeat(3, 1fr) 1fr", gap: "8px" }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-7 h-7 rounded-full flex items-center justify-center text-white shrink-0"
                        style={{ background: rs.color, fontSize: "10px", fontWeight: 700 }}
                      >
                        {user.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate" style={{ fontSize: "13px", fontWeight: 500 }}>{user.name}</p>
                        <span
                          className="px-1.5 py-0.5 rounded"
                          style={{ fontSize: "9px", fontWeight: 700, background: rs.bg, color: rs.color, textTransform: "uppercase" }}
                        >
                          {t("role." + user.role)}
                        </span>
                      </div>
                    </div>
                    <div className="flex justify-center"><Toggle checked={p.view} onChange={() => toggle(user.id, "view")} /></div>
                    <div className="flex justify-center"><Toggle checked={p.upload} onChange={() => toggle(user.id, "upload")} /></div>
                    <div className="flex justify-center"><Toggle checked={p.download} onChange={() => toggle(user.id, "download")} /></div>
                    <div className="flex justify-center gap-1">
                      <button
                        onClick={() => hasAny ? revokeAll(user.id) : grantAll(user.id)}
                        className="px-2 py-1 rounded-lg transition-all"
                        style={{
                          fontSize: "10px",
                          fontWeight: 600,
                          background: hasAny ? "rgba(255,77,79,0.1)" : "rgba(82,196,26,0.1)",
                          color: hasAny ? "var(--cs-red)" : "var(--cs-green)",
                        }}
                      >
                        {hasAny ? t("revoke") : t("grant")}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {!loadingPerms && filtered.length === 0 && (
              <div className="py-10 text-center" style={{ color: "var(--muted-foreground)", fontSize: "13px" }}>
                {t("no_users_found")}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
