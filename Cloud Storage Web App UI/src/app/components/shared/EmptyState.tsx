import { Folder } from "lucide-react";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-8 text-center">
      <div
        className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
        style={{ background: "var(--muted)", color: "var(--muted-foreground)" }}
      >
        {icon ?? <Folder size={28} />}
      </div>
      <p style={{ fontSize: "15px", fontWeight: 600, color: "var(--foreground)" }}>{title}</p>
      {description && (
        <p style={{ fontSize: "13px", color: "var(--muted-foreground)", marginTop: "6px", maxWidth: "320px" }}>
          {description}
        </p>
      )}
      {action && <div style={{ marginTop: "20px" }}>{action}</div>}
    </div>
  );
}
