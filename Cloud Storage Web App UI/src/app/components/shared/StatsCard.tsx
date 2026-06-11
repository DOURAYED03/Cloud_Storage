import { TrendingUp, TrendingDown } from "lucide-react";

interface StatsCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: React.ReactNode;
  iconBg: string;
  trend?: { value: string; up: boolean };
}

export function StatsCard({ title, value, subtitle, icon, iconBg, trend }: StatsCardProps) {
  return (
    <div className="bg-card border border-border rounded-xl p-5 flex flex-col gap-3 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center text-white"
          style={{ background: iconBg }}
        >
          {icon}
        </div>
        {trend && (
          <div
            className="flex items-center gap-1 px-2 py-0.5 rounded-full"
            style={{
              fontSize: "11px",
              fontWeight: 600,
              background: trend.up ? "rgba(82,196,26,0.1)" : "rgba(255,77,79,0.1)",
              color: trend.up ? "var(--cs-green)" : "var(--cs-red)",
            }}
          >
            {trend.up ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
            {trend.value}
          </div>
        )}
      </div>
      <div>
        <p style={{ fontSize: "22px", fontWeight: 700, color: "var(--foreground)", lineHeight: 1.2 }}>{value}</p>
        <p style={{ fontSize: "12.5px", color: "var(--muted-foreground)", marginTop: "4px" }}>{title}</p>
        {subtitle && (
          <p style={{ fontSize: "11px", color: "var(--muted-foreground)", marginTop: "2px" }}>{subtitle}</p>
        )}
      </div>
    </div>
  );
}
