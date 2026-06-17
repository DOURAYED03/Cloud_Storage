import { useEffect, useState } from "react";
import { Search, Plus, Filter, Edit3, Trash2, Shield } from "lucide-react";
import { toast } from "sonner";
import { AppLayout } from "../components/layout/AppLayout";
import { AddUserModal } from "../components/shared/AddUserModal";
import { ConfirmDialog } from "../components/shared/ConfirmDialog";
import { PermissionModal } from "../components/shared/PermissionModal";
import { EditUserModal } from "../components/shared/EditUserModal";
import { type Role } from "../context/AppContext";
import { useLanguage } from "../context/LanguageContext";
import { deleteAdminUser, getAdminUsers, type AdminUser } from "../services/api";
import { formatDate } from "../utils/apiData";


export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  department?: string;
  status: "active" | "inactive";
  createdAt: string;
}

const ROLE_STYLES: Record<Role, { bg: string; color: string }> = {
  admin: { bg: "rgba(22,119,255,0.1)", color: "var(--cs-blue)" },
  employee: { bg: "rgba(82,196,26,0.1)", color: "var(--cs-green)" },
  client: { bg: "rgba(114,46,209,0.1)", color: "var(--cs-purple)" },
};

const STATUS_STYLES = {
  active: { bg: "rgba(82,196,26,0.1)", color: "var(--cs-green)" },
  inactive: { bg: "rgba(255,77,79,0.1)", color: "var(--cs-red)" },
};

function Avatar({ name, role }: { name: string; role: Role }) {
  const initials = name.split(" ").map((n) => n[0]).join("").slice(0, 2);
  return (
    <div
      className="w-8 h-8 rounded-full flex items-center justify-center text-white shrink-0"
      style={{ background: ROLE_STYLES[role].color, fontSize: "11px", fontWeight: 700 }}
    >
      {initials}
    </div>
  );
}

export function UserManagement() {
  const { t } = useLanguage();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<Role | "all">("all");
  const [deleteTarget, setDeleteTarget] = useState<ManagedUser | null>(null);
  const [permTarget, setPermTarget] = useState<ManagedUser | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editTarget, setEditTarget] = useState<ManagedUser | null>(null);


  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await getAdminUsers();
      setUsers(data.map((user: AdminUser) => ({
        id: String(user.id),
        name: user.name,
        email: user.email,
        role: ((user.role_name || user.role || "employee") as Role),
        status: (user.status as ManagedUser["status"]) || "active",
        createdAt: formatDate(user.created_at),
      })));
    } catch (err: any) {
      toast.error(err.message || t("toast_failed_load_users"));
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const filtered = users.filter((u) => {
    const matchSearch =
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase());
    const matchRole = roleFilter === "all" || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteAdminUser(Number(deleteTarget.id), deleteTarget.role);
      setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
      toast.success(t("toast_user_removed").replace("{name}", deleteTarget.name));
      setDeleteTarget(null);
    } catch (err: any) {
      toast.error(err.message || t("toast_delete_failed"));
    }
  };

  const toggleStatus = (user: ManagedUser) => {
    // NOTE: This UI currently does not call an API to persist the status.
    // Keeping it here to avoid runtime errors.
    setUsers((prev) =>
      prev.map((u) =>
        u.id === user.id
          ? { ...u, status: u.status === "active" ? "inactive" : "active" }
          : u,
      ),
    );
    toast.success(
      user.status === "active"
        ? t("toast_account_deactivated").replace("{name}", user.name)
        : t("toast_account_activated").replace("{name}", user.name)
    );
  };

  const roleFilters: Array<{ label: string; value: Role | "all" }> = [
    { label: t("filter_all"), value: "all" },
    { label: t("role.admin"), value: "admin" },
    { label: t("role.employee"), value: "employee" },
    { label: t("role.client"), value: "client" },
  ];

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1">
            <p style={{ fontSize: "13px", color: "var(--muted-foreground)" }}>
              {t("users_of_users_count")
                .replace("{filtered}", String(filtered.length))
                .replace("{total}", String(users.length))}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {/* Search */}
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("search_users_placeholder")}
                className="pl-9 pr-4 py-2 rounded-xl border border-border bg-card text-foreground placeholder:text-muted-foreground outline-none focus:border-primary transition-colors"
                style={{ fontSize: "13px", width: "200px" }}
              />
            </div>
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-white hover:opacity-90 transition-opacity"
              style={{ background: "var(--cs-blue)", fontSize: "13px", fontWeight: 500 }}
            >
              <Plus size={15} /> {t("add_user")}
            </button>
          </div>

        {/* Role filter pills */}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Filter size={14} className="text-muted-foreground" />
          {roleFilters.map((f) => (
            <button
              key={f.value}
              onClick={() => setRoleFilter(f.value)}
              className="px-3 py-1.5 rounded-lg border transition-all"
              style={{
                fontSize: "12.5px",
                fontWeight: roleFilter === f.value ? 600 : 400,
                background: roleFilter === f.value ? "var(--cs-blue)" : "var(--card)",
                color: roleFilter === f.value ? "white" : "var(--foreground)",
                borderColor: roleFilter === f.value ? "var(--cs-blue)" : "var(--border)",
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
          {/* Table header */}
          <div
            className="grid px-5 py-3 border-b border-border"
            style={{
              gridTemplateColumns: "2fr 2fr 1fr 1fr 1.2fr 1fr",
              gap: "12px",
              background: "var(--muted)",
            }}
          >
            {[t("col_name"), t("col_email"), t("col_role"), t("col_status"), t("col_created"), t("col_actions")].map((h) => (
              <p key={h} style={{ fontSize: "11px", fontWeight: 600, color: "var(--muted-foreground)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                {h}
              </p>
            ))}
          </div>

          {/* Rows */}
          <div className="divide-y divide-border">
            {loading ? (
              <div className="py-12 text-center" style={{ color: "var(--muted-foreground)", fontSize: "13px" }}>
                {t("loading_users")}
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-12 text-center" style={{ color: "var(--muted-foreground)", fontSize: "13px" }}>
                {t("no_users_found")}
              </div>
            ) : (
              filtered.map((user) => {
                const rs = ROLE_STYLES[user.role];
                const ss = STATUS_STYLES[user.status];
                return (
                  <div
                    key={user.id}
                    className="grid px-5 py-3.5 items-center hover:bg-muted/30 transition-colors"
                    style={{ gridTemplateColumns: "2fr 2fr 1fr 1fr 1.2fr 1fr", gap: "12px" }}
                  >
                    {/* Name */}
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={user.name} role={user.role} />
                      <div className="min-w-0">
                        <p className="truncate" style={{ fontSize: "13.5px", fontWeight: 500 }}>{user.name}</p>
                        {user.department && (
                          <p style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>{user.department}</p>
                        )}
                      </div>
                    </div>

                    {/* Email */}
                    <p className="truncate" style={{ fontSize: "12.5px", color: "var(--muted-foreground)" }}>{user.email}</p>

                    {/* Role */}
                    <span
                      className="inline-flex items-center px-2.5 py-1 rounded-full w-fit"
                      style={{ fontSize: "11px", fontWeight: 600, background: rs.bg, color: rs.color }}
                    >
                      {t("role." + user.role)}
                    </span>

                    {/* Status toggle */}
                    <button
                      onClick={() => toggleStatus(user)}
                      className="inline-flex items-center px-2.5 py-1 rounded-full w-fit cursor-pointer hover:opacity-80 transition-opacity"
                      style={{
                        fontSize: "11px",
                        fontWeight: 600,
                        background: ss.bg,
                        color: user.status === "active" ? "var(--cs-green)" : "var(--cs-red)"
                      }}
                    >
                      {user.status === "active" ? t("status_active") : t("status_inactive")}
                    </button>

                    {/* Date */}
                    <p style={{ fontSize: "12px", color: "var(--muted-foreground)" }}>{user.createdAt}</p>

                    {/* Actions */}
                    <div className="flex items-center gap-1">
                      <button
                        title={t("edit_user")}
                        onClick={() => setEditTarget(user)}
                        className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                      >
                        <Edit3 size={13} />
                      </button>

                      <button
                        title={t("assign_permissions")}
                        onClick={() => setPermTarget(user)}
                        className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                      >
                        <Shield size={13} />
                      </button>
                      <button
                        title={t("delete_user")}
                        onClick={() => setDeleteTarget(user)}
                        className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between px-5 py-3 border-t border-border" style={{ background: "var(--muted)" }}>
            <p style={{ fontSize: "12px", color: "var(--muted-foreground)" }}>
              {t("showing_results").replace("{count}", String(filtered.length))}
            </p>
            <div className="flex items-center gap-1">
              {[1, 2, 3].map((p) => (
                <button
                  key={p}
                  className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
                  style={{
                    fontSize: "12px",
                    background: p === 1 ? "var(--cs-blue)" : "transparent",
                    color: p === 1 ? "white" : "var(--muted-foreground)",
                  }}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        title={t("delete_user_title")}
        message={t("delete_user_confirm_msg").replace("{name}", deleteTarget?.name ?? "")}
        confirmLabel={t("delete_user_title")}
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <PermissionModal
        open={!!permTarget}
        onClose={() => setPermTarget(null)}
        userId={permTarget?.id ?? ""}
        targetName={permTarget?.name ?? ""}
      />

      <AddUserModal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={loadUsers}
      />

      <EditUserModal
        open={!!editTarget}
        user={editTarget}
        onClose={() => setEditTarget(null)}
        onSuccess={loadUsers}
      />
    </AppLayout>
  );
}


