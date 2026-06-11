import { useState } from "react";
import { Shield, Bell, Palette, Database, Users, Key, Server, Save } from "lucide-react";
import { toast } from "sonner";
import { AppLayout } from "../components/layout/AppLayout";
import { useApp } from "../context/AppContext";

type SettingSection = "general" | "security" | "notifications" | "storage" | "appearance";

const SECTIONS: Array<{ id: SettingSection; label: string; icon: React.ReactNode }> = [
  { id: "general", label: "General", icon: <Server size={15} /> },
  { id: "security", label: "Security", icon: <Shield size={15} /> },
  { id: "notifications", label: "Notifications", icon: <Bell size={15} /> },
  { id: "storage", label: "Storage", icon: <Database size={15} /> },
  { id: "appearance", label: "Appearance", icon: <Palette size={15} /> },
];

function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      onClick={onChange}
      className="relative w-10 h-[22px] rounded-full transition-all duration-200 shrink-0"
      style={{ background: checked ? "var(--cs-blue)" : "var(--switch-background)" }}
    >
      <span
        className="absolute top-[3px] left-[3px] w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-200"
        style={{ transform: checked ? "translateX(18px)" : "translateX(0)" }}
      />
    </button>
  );
}

function SettingRow({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-4 border-b border-border last:border-0">
      <div className="flex-1 pr-8">
        <p style={{ fontSize: "13.5px", fontWeight: 500 }}>{label}</p>
        {description && <p style={{ fontSize: "12px", color: "var(--muted-foreground)", marginTop: "2px" }}>{description}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

export function SettingsPage() {
  const { theme, toggleTheme } = useApp();
  const [activeSection, setActiveSection] = useState<SettingSection>("general");

  // State for various settings
  const [settings, setSettings] = useState({
    companyName: "Digital Bundle ",
    storageDomain: "----------",
    maxUploadSize: "50",
    sessionTimeout: "300",
    twoFactor: "not available",
    auditLogs: false,
    passwordExpiry: false,
    ipRestriction: false,
    emailNotif: false,
    uploadAlert: true,
    loginAlert: true,
    weeklyReport: false,
    autoArchive: true,
    deduplication: true,
    compression: false,
    backupEnabled: true,
  });

  const toggle = (key: keyof typeof settings) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = () => {
    toast.success("Settings saved successfully");
  };

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          {/* Section nav */}
          <div className="lg:col-span-1 bg-card border border-border rounded-xl overflow-hidden h-fit">
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                onClick={() => setActiveSection(s.id)}
                className="w-full flex items-center gap-2.5 px-4 py-3 text-left transition-colors border-b border-border last:border-0"
                style={{
                  fontSize: "13px",
                  fontWeight: activeSection === s.id ? 600 : 400,
                  background: activeSection === s.id ? "var(--cs-blue-light)" : "transparent",
                  color: activeSection === s.id ? "var(--cs-blue)" : "var(--foreground)",
                }}
              >
                <span style={{ color: activeSection === s.id ? "var(--cs-blue)" : "var(--muted-foreground)" }}>
                  {s.icon}
                </span>
                {s.label}
              </button>
            ))}
          </div>

          {/* Content */}
          <div className="lg:col-span-3 bg-card border border-border rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-border" style={{ background: "var(--muted)" }}>
              <p style={{ fontSize: "15px", fontWeight: 600 }}>
                {SECTIONS.find((s) => s.id === activeSection)?.label} Settings
              </p>
            </div>

            <div className="px-6 py-2">
              {activeSection === "general" && (
                <>
                  <SettingRow label="Company Name" description="Displayed in the app header and emails">
                    <input
                      value={settings.companyName}
                      onChange={(e) => setSettings((p) => ({ ...p, companyName: e.target.value }))}
                      className="px-3 py-1.5 rounded-lg border border-border bg-background text-foreground outline-none focus:border-primary"
                      style={{ fontSize: "13px", width: "200px" }}
                    />
                  </SettingRow>
                  <SettingRow label="Storage Domain" description="Internal hostname for your CloudStore instance">
                    <input
                      value={settings.storageDomain}
                      onChange={(e) => setSettings((p) => ({ ...p, storageDomain: e.target.value }))}
                      className="px-3 py-1.5 rounded-lg border border-border bg-background text-foreground outline-none focus:border-primary"
                      style={{ fontSize: "13px", width: "200px", fontFamily: "monospace" }}
                    />
                  </SettingRow>
                  <SettingRow label="Max Upload Size (MB)" description="Maximum file size allowed per upload">
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        value={settings.maxUploadSize}
                        onChange={(e) => setSettings((p) => ({ ...p, maxUploadSize: e.target.value }))}
                        className="px-3 py-1.5 rounded-lg border border-border bg-background text-foreground outline-none focus:border-primary"
                        style={{ fontSize: "13px", width: "100px" }}
                      />
                      <span style={{ fontSize: "12px", color: "var(--muted-foreground)" }}>MB</span>
                    </div>
                  </SettingRow>
                  <SettingRow label="Session Timeout" description="Auto-logout inactive users after this many minutes">
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        value={settings.sessionTimeout}
                        onChange={(e) => setSettings((p) => ({ ...p, sessionTimeout: e.target.value }))}
                        className="px-3 py-1.5 rounded-lg border border-border bg-background text-foreground outline-none focus:border-primary"
                        style={{ fontSize: "13px", width: "100px" }}
                      />
                      <span style={{ fontSize: "12px", color: "var(--muted-foreground)" }}>min</span>
                    </div>
                  </SettingRow>
                </>
              )}

              {activeSection === "security" && (
                <>
                  <SettingRow label="Two-Factor Authentication" description="Require 2FA for all admin accounts">
                    <Toggle checked={settings.twoFactor} onChange={() => toggle("twoFactor")} />
                  </SettingRow>
                  <SettingRow label="Full Audit Logging" description="Log all user actions including file views">
                    <Toggle checked={settings.auditLogs} onChange={() => toggle("auditLogs")} />
                  </SettingRow>
                  <SettingRow label="Password Expiry" description="Force password reset every 90 days">
                    <Toggle checked={settings.passwordExpiry} onChange={() => toggle("passwordExpiry")} />
                  </SettingRow>
                  <SettingRow label="IP Restriction" description="Restrict access to company IP ranges only">
                    <Toggle checked={settings.ipRestriction} onChange={() => toggle("ipRestriction")} />
                  </SettingRow>
                  <SettingRow label="API Key" description="Use this key for integrations">
                    <div className="flex items-center gap-2">
                      <code
                        className="px-3 py-1.5 rounded-lg border border-border"
                        style={{ fontSize: "11px", fontFamily: "monospace", background: "var(--muted)", color: "var(--muted-foreground)" }}
                      >
                        cs_prod_••••••••••••••
                      </code>
                      <button
                        onClick={() => toast.success("Key copied!")}
                        className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground"
                      >
                        <Key size={13} />
                      </button>
                    </div>
                  </SettingRow>
                </>
              )}

              {activeSection === "notifications" && (
                <>
                  <SettingRow label="Email Notifications" description="Receive email alerts for important events">
                    <Toggle checked={settings.emailNotif} onChange={() => toggle("emailNotif")} />
                  </SettingRow>
                  <SettingRow label="Upload Alerts" description="Notify when large files are uploaded">
                    <Toggle checked={settings.uploadAlert} onChange={() => toggle("uploadAlert")} />
                  </SettingRow>
                  <SettingRow label="Failed Login Alerts" description="Alert on suspicious login attempts">
                    <Toggle checked={settings.loginAlert} onChange={() => toggle("loginAlert")} />
                  </SettingRow>
                  <SettingRow label="Weekly Usage Report" description="Receive a weekly storage and activity summary">
                    <Toggle checked={settings.weeklyReport} onChange={() => toggle("weeklyReport")} />
                  </SettingRow>
                </>
              )}

              {activeSection === "storage" && (
                <>
                  <SettingRow label="Auto-Archive Old Files" description="Move files older than 12 months to archive tier">
                    <Toggle checked={settings.autoArchive} onChange={() => toggle("autoArchive")} />
                  </SettingRow>
                  <SettingRow label="Deduplication" description="Detect and remove duplicate files automatically">
                    <Toggle checked={settings.deduplication} onChange={() => toggle("deduplication")} />
                  </SettingRow>
                  <SettingRow label="File Compression" description="Compress files to save storage space">
                    <Toggle checked={settings.compression} onChange={() => toggle("compression")} />
                  </SettingRow>
                  <SettingRow label="Automatic Backup" description="Daily backup to secondary storage location">
                    <Toggle checked={settings.backupEnabled} onChange={() => toggle("backupEnabled")} />
                  </SettingRow>
                  <SettingRow label="Storage Quota" description="Total allocated storage capacity">
                    <div className="text-right">
                      <p style={{ fontSize: "13.5px", fontWeight: 600 }}>600 GB</p>
                      <p style={{ fontSize: "11px", color: "var(--muted-foreground)" }}>410 GB used (68%)</p>
                    </div>
                  </SettingRow>
                </>
              )}

              {activeSection === "appearance" && (
                <>
                  <SettingRow label="Theme" description="Choose between light and dark mode">
                    <div className="flex items-center gap-1 bg-muted rounded-xl p-1">
                      <button
                        onClick={() => theme !== "light" && toggleTheme()}
                        className="px-3 py-1.5 rounded-lg transition-all"
                        style={{
                          fontSize: "12.5px",
                          fontWeight: theme === "light" ? 600 : 400,
                          background: theme === "light" ? "var(--card)" : "transparent",
                          color: theme === "light" ? "var(--foreground)" : "var(--muted-foreground)",
                          boxShadow: theme === "light" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                        }}
                      >
                        Light
                      </button>
                      <button
                        onClick={() => theme !== "dark" && toggleTheme()}
                        className="px-3 py-1.5 rounded-lg transition-all"
                        style={{
                          fontSize: "12.5px",
                          fontWeight: theme === "dark" ? 600 : 400,
                          background: theme === "dark" ? "var(--card)" : "transparent",
                          color: theme === "dark" ? "var(--foreground)" : "var(--muted-foreground)",
                          boxShadow: theme === "dark" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                        }}
                      >
                        Dark
                      </button>
                    </div>
                  </SettingRow>
                  <SettingRow label="Primary Color" description="Accent color used throughout the app">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full" style={{ background: "var(--cs-blue)" }} />
                      <span style={{ fontSize: "12.5px", fontFamily: "monospace" }}>#1677FF</span>
                    </div>
                  </SettingRow>
                  <SettingRow label="Sidebar" description="Default sidebar state on page load">
                    <select
                      className="px-3 py-1.5 rounded-lg border border-border bg-background text-foreground outline-none"
                      style={{ fontSize: "12.5px" }}
                    >
                      <option>Expanded</option>
                      <option>Collapsed</option>
                    </select>
                  </SettingRow>
                </>
              )}
            </div>

            {/* Save button */}
            <div className="flex justify-end px-6 py-4 border-t border-border" style={{ background: "var(--muted)" }}>
              <button
                onClick={handleSave}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white hover:opacity-90 transition-opacity"
                style={{ background: "var(--cs-blue)", fontSize: "13.5px", fontWeight: 500 }}
              >
                <Save size={15} /> Save Changes
              </button>
            </div>
          </div>
        </div>

        {/* Version info */}
        <div className="text-center" style={{ fontSize: "12px", color: "var(--muted-foreground)" }}>
          CloudStore Enterprise v2.4.1 · © 2026 Digital bundle · All rights reserved
        </div>
      </div>
    </AppLayout>
  );
}
