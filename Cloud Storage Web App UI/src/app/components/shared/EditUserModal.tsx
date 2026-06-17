import { useEffect, useMemo, useState } from "react";
import { Save, Shield, X } from "lucide-react";
import { toast } from "sonner";
import { type Role } from "../../context/AppContext";
import { useLanguage } from "../../context/LanguageContext";
import { updateAdminUser } from "../../services/api";


interface EditUserModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  user: {
    id: string;
    name: string;
    email: string;
    role: Role;
  } | null;
}

export function EditUserModal({ open, onClose, onSuccess, user }: EditUserModalProps) {
  const { t } = useLanguage();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("employee");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open || !user) return;
    setName(user.name);
    setEmail(user.email);
    setRole(user.role);
    setPassword("");
    setSubmitting(false);
  }, [open, user]);

  const title = useMemo(() => {
    if (!user) return t("edit_user");
    return t("edit_user_title").replace("{name}", user.name);
  }, [user, t]);

  if (!open || !user) return null;

  const handleClose = () => {
    if (submitting) return;
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim() || !email.trim()) {
      toast.error(t("toast_name_email_req"));
      return;
    }

    if (password && password.length < 8) {
      toast.error(t("toast_pw_length"));
      return;
    }

    setSubmitting(true);
    try {
      await updateAdminUser(Number(user.id), {
        name: name.trim(),
        email: email.trim(),
        role,
        password: password || undefined,
      });
      toast.success(t("toast_update_success"));
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.message || t("toast_update_failed"));
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={handleClose} />
      <div className="relative bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md p-6 z-10">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: "rgba(22,119,255,0.1)" }}
            >
              <Shield size={18} style={{ color: "var(--cs-blue)" }} />
            </div>
            <div>
              <h3 style={{ fontSize: "16px", fontWeight: 700 }}>{title}</h3>
              <p style={{ fontSize: "12px", color: "var(--muted-foreground)" }}>{t("update_account_details")}</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-2 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
            type="button"
            disabled={submitting}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block mb-1.5" style={{ fontSize: "12.5px", fontWeight: 500 }}>
              {t("full_name")}
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jane Doe"
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground outline-none focus:border-primary transition-colors"
              style={{ fontSize: "13px" }}
              disabled={submitting}
              autoFocus
            />
          </div>

          <div>
            <label className="block mb-1.5" style={{ fontSize: "12.5px", fontWeight: 500 }}>
              {t("email")}
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jane@company.com"
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground outline-none focus:border-primary transition-colors"
              style={{ fontSize: "13px" }}
              disabled={submitting}
            />
          </div>

          <div>
            <label className="block mb-1.5" style={{ fontSize: "12.5px", fontWeight: 500 }}>
              {t("col_role")}
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground outline-none focus:border-primary transition-colors"
              style={{ fontSize: "13px" }}
              disabled={submitting}
            >
              <option value="employee">{t("employee")}</option>
              <option value="client">{t("client")}</option>
              <option value="admin">{t("role.admin")}</option>
            </select>
          </div>

          <div>
            <label className="block mb-1.5" style={{ fontSize: "12.5px", fontWeight: 500 }}>
              {t("password_optional")}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t("password_optional_placeholder")}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground outline-none focus:border-primary transition-colors"
              style={{ fontSize: "13px" }}
              disabled={submitting}
            />
          </div>

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="flex-1 py-2.5 rounded-lg border border-border hover:bg-accent transition-colors disabled:opacity-50"
              style={{ fontSize: "13.5px", fontWeight: 500 }}
            >
              {t("cancel")}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-2.5 rounded-lg text-white transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
              style={{ background: "var(--cs-blue)", fontSize: "13.5px", fontWeight: 500 }}
            >
              {submitting ? (
                <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Save size={14} /> {t("save_changes")}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
