import { AlertTriangle, X } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  danger = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { t } = useLanguage();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative bg-card border border-border rounded-2xl shadow-2xl w-full max-w-sm p-6 z-10">
        <div className="flex items-start gap-4 mb-5">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: danger ? "rgba(255,77,79,0.1)" : "rgba(22,119,255,0.1)" }}
          >
            <AlertTriangle size={20} style={{ color: danger ? "var(--cs-red)" : "var(--cs-blue)" }} />
          </div>
          <div className="flex-1">
            <h3 style={{ fontSize: "15px", fontWeight: 700 }}>{title}</h3>
            <p style={{ fontSize: "13px", color: "var(--muted-foreground)", marginTop: "6px", lineHeight: 1.5 }}>{message}</p>
          </div>
          <button onClick={onCancel} className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground shrink-0">
            <X size={14} />
          </button>
        </div>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-lg border border-border hover:bg-accent transition-colors"
            style={{ fontSize: "13.5px", fontWeight: 500 }}
          >
            {cancelLabel || t("cancel")}
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-2.5 rounded-lg text-white transition-opacity hover:opacity-90"
            style={{
              background: danger ? "var(--cs-red)" : "var(--cs-blue)",
              fontSize: "13.5px",
              fontWeight: 500,
            }}
          >
            {confirmLabel || t("confirm")}
          </button>
        </div>
      </div>
    </div>
  );
}
