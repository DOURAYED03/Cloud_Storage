import { useState } from "react";
import { X, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { type Role } from "../../context/AppContext";
import { createAdminUser } from "../../services/api";

interface AddUserModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

type AddableRole = Extract<Role, "employee" | "client">;

export function AddUserModal({ open, onClose, onSuccess }: AddUserModalProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<AddableRole>("employee");
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const reset = () => {
    setName("");
    setEmail("");
    setPassword("");
    setRole("employee");
    setSubmitting(false);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim() || !email.trim() || !password) {
      toast.error("Please fill in all fields");
      return;
    }

    if (password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }

    setSubmitting(true);
    try {
      await createAdminUser({ name: name.trim(), email: email.trim(), password, role });
      toast.success(`${name.trim()} has been added`);
      reset();
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Failed to create user");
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
              <UserPlus size={18} style={{ color: "var(--cs-blue)" }} />
            </div>
            <div>
              <h3 style={{ fontSize: "16px", fontWeight: 700 }}>Add User</h3>
              <p style={{ fontSize: "12px", color: "var(--muted-foreground)" }}>
                Create a new employee or client account
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-2 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block mb-1.5" style={{ fontSize: "12.5px", fontWeight: 500 }}>
              Full Name
            </label>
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
            <label className="block mb-1.5" style={{ fontSize: "12.5px", fontWeight: 500 }}>
              Email
            </label>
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
            <label className="block mb-1.5" style={{ fontSize: "12.5px", fontWeight: 500 }}>
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground outline-none focus:border-primary transition-colors"
              style={{ fontSize: "13px" }}
            />
          </div>

          <div>
            <label className="block mb-1.5" style={{ fontSize: "12.5px", fontWeight: 500 }}>
              Role
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as AddableRole)}
              className="w-full px-3 py-2 rounded-xl border border-border bg-background text-foreground outline-none focus:border-primary transition-colors"
              style={{ fontSize: "13px" }}
            >
              <option value="employee">Employee</option>
              <option value="client">Client</option>
            </select>
          </div>

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="flex-1 py-2.5 rounded-lg border border-border hover:bg-accent transition-colors disabled:opacity-50"
              style={{ fontSize: "13.5px", fontWeight: 500 }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-2.5 rounded-lg text-white transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
              style={{ background: "var(--cs-blue)", fontSize: "13.5px", fontWeight: 500 }}
            >
              {submitting ? (
                <>
                  <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Creating...
                </>
              ) : (
                "Create User"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
