import { useEffect, useState } from "react";
import { UserPlus, X, Plus } from "lucide-react";
import { toast } from "sonner";
import { type Role } from "../../context/AppContext";
import { useLanguage } from "../../context/LanguageContext";
import { createAdminUser } from "../../services/api";
import { getCompanyTypes, provisionClient } from "../../services/clientProvisioningApi";
import type { CompanyType } from "../../types/clientProvisioning";
import CreateCompanyTypeModal from "../CreateCompanyTypeModal";

interface AddUserModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

type AddableRole = Extract<Role, "employee" | "client">;

export function AddUserModal({ open, onClose, onSuccess }: AddUserModalProps) {
  const { t } = useLanguage();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<AddableRole>("employee");
  const [companyTypeId, setCompanyTypeId] = useState<number | "">("");
  const [companyTypes, setCompanyTypes] = useState<CompanyType[]>([]);
  const [loadingCompanyTypes, setLoadingCompanyTypes] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showCreateTemplateModal, setShowCreateTemplateModal] = useState(false);

  const loadCompanyTypes = () => {
    if (!open || role !== "client") return;
    setLoadingCompanyTypes(true);
    getCompanyTypes()
      .then((types) => setCompanyTypes(types))
      .catch((err: any) => {
        toast.error(err.message || "Failed to load company types");
        setCompanyTypes([]);
      })
      .finally(() => setLoadingCompanyTypes(false));
  };

  useEffect(() => {
    if (!open || role !== "client" || companyTypes.length > 0) return;
    loadCompanyTypes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, role]);

  if (!open) return null;

  const reset = () => {
    setName("");
    setEmail("");
    setPassword("");
    setRole("employee");
    setCompanyTypeId("");
    setSubmitting(false);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleTemplateCreated = () => {
    loadCompanyTypes();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim() || !email.trim() || !password) {
      toast.error(t("toast_fill_all"));
      return;
    }

    if (password.length < 8) {
      toast.error(t("toast_pw_length"));
      return;
    }

    if (role === "client" && (companyTypeId === "" || Number(companyTypeId) <= 0)) {
      toast.error("Company type is required for client creation");
      return;
    }

    setSubmitting(true);
    try {
      if (role === "client") {
        await provisionClient({
          name: name.trim(),
          email: email.trim(),
          password,
          company_type_id: Number(companyTypeId),
        });
        toast.success(t("toast_user_added").replace("{name}", name.trim()));
      } else {
        await createAdminUser({ name: name.trim(), email: email.trim(), password, role });
        toast.success(t("toast_user_added").replace("{name}", name.trim()));
      }
      reset();
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.message || t("toast_create_failed"));
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={handleClose} />
      <div className="relative bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md p-6 z-10">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "rgba(22,119,255,0.1)" }}>
              <UserPlus size={18} style={{ color: "var(--cs-blue)" }} />
            </div>
            <div>
              <h3 style={{ fontSize: "16px", fontWeight: 700 }}>{t("add_user")}</h3>
              <p style={{ fontSize: "12px", color: "var(--muted-foreground)" }}>{t("create_new_account")}</p>
            </div>
          </div>
          <button onClick={handleClose} className="p-2 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground">
            <X size={16} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block mb-1.5" style={{ fontSize: "12.5px", fontWeight: 500 }}>{t("full_name")}</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jane Doe"
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground outline-none focus:border-primary transition-colors"
              style={{ fontSize: "13px" }}
              autoFocus
            />
          </div>

          <div>
            <label className="block mb-1.5" style={{ fontSize: "12.5px", fontWeight: 500 }}>{t("email")}</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="jane@company.com"
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground outline-none focus:border-primary transition-colors"
              style={{ fontSize: "13px" }}
            />
          </div>

          <div>
            <label className="block mb-1.5" style={{ fontSize: "12.5px", fontWeight: 500 }}>{t("password")}</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t("password_placeholder")}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground outline-none focus:border-primary transition-colors"
              style={{ fontSize: "13px" }}
            />
          </div>

          <div>
            <label className="block mb-1.5" style={{ fontSize: "12.5px", fontWeight: 500 }}>{t("col_role")}</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as AddableRole)}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground outline-none focus:border-primary transition-colors"
              style={{ fontSize: "13px" }}
            >
              <option value="employee">{t("employee")}</option>
              <option value="client">{t("client")}</option>
            </select>
          </div>

          {role === "client" && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block mb-1.5" style={{ fontSize: "12.5px", fontWeight: 500 }}>Company Type</label>

              </div>
                              <select
                  value={companyTypeId}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === "new") {
                      setShowCreateTemplateModal(true);
                    } else {
                      setCompanyTypeId(val ? Number(val) : "");
                    }
                  }}
                  disabled={loadingCompanyTypes}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground outline-none focus:border-primary transition-colors"
                  style={{ fontSize: "13px" }}
                >
                  <option value="">{loadingCompanyTypes ? "Loading company types..." : "Select company type"}</option>
                  {companyTypes.map((companyType) => (
                    <option key={companyType.id} value={companyType.id}>
                      {companyType.name}
                    </option>
                  ))}
                  <option value="new">Create new template…</option>
                </select>
            </div>
          )}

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
              className="flex-1 py-2.5 rounded-lg text-white transition-opacity disabled:opacity-5 flex items-center justify-center gap-2"
              style={{ background: "var(--cs-blue)", fontSize: "13.5px", fontWeight: 500 }}
            >
              {submitting ? (
                <>
                  <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {t("creating")}
                </>
              ) : (
                t("create_user")
              )}
            </button>
          </div>
        </form>
        {/* Modal for creating a new company type */}
        <CreateCompanyTypeModal
          open={showCreateTemplateModal}
          onClose={() => setShowCreateTemplateModal(false)}
          companyTypes={companyTypes}
          selectedCompanyTypeId={typeof companyTypeId === "number" ? companyTypeId : null}
          setSelectedCompanyTypeId={(id) => {
            if (typeof id === "function") {
              const resolved = (id as (prev: number | null) => number | null)(
                typeof companyTypeId === "number" ? companyTypeId : null,
              );
              if (resolved !== null) setCompanyTypeId(resolved);
            } else if (id !== null) {
              setCompanyTypeId(id);
            }
          }}
          reloadCompanyTypes={handleTemplateCreated}
          // optional props
          templates={[]}
          setTemplates={() => {}}
          loadTemplates={() => {}}
          setSaving={() => {}}
          setLoadingTemplates={() => {}}
        />
      </div>
    </div>
  );
}
