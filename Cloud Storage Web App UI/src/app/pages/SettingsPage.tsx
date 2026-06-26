import { useState, useEffect } from "react";
import { Shield, Palette, Save, User, Eye, EyeOff, HelpCircle } from "lucide-react";
import { toast } from "sonner";
import { AppLayout } from "../components/layout/AppLayout";
import { useApp } from "../context/AppContext";
import { useLanguage } from "../context/LanguageContext";
import { updateProfile } from "../services/api";
import axios from "axios";

type SettingSection = "profile" | "security" | "appearance" | "help";

const SECTIONS: Array<{ id: SettingSection; icon: React.ReactNode }> = [
  { id: "profile", icon: <User size={15} /> },
  { id: "security", icon: <Shield size={15} /> },
  { id: "appearance", icon: <Palette size={15} /> },
  { id: "help", icon: <HelpCircle size={15} /> },
];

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
  const { theme, toggleTheme, currentUser } = useApp();

  // Language
  const { language, setLanguage, t, isRtl } = useLanguage();

  const [activeSection, setActiveSection] = useState<SettingSection>("profile");

  // Profile Form
  const [profileName, setProfileName] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [profileLoading, setProfileLoading] = useState(false);

  // Initialize profile form with current user data
  useEffect(() => {
    if (currentUser) {
      const name = (currentUser as any).user_name ?? (currentUser as any).name ?? "";
      setProfileName(name);
    }
  }, [currentUser]);

  // Password change form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwLoading, setPwLoading] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);
  const calculateStrength = (pwd: string) => {
    let score = 0;
    if (pwd.length > 5) score++;
    if (pwd.length > 8) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    return Math.min(score, 4);
  };

  const handleUpdateProfile = async () => {
    if (!profileName || !profileEmail) {
      toast.error(t("toast_name_email_req"));
      return;
    }
    
    setProfileLoading(true);
    try {
      await updateProfile(profileName, profileEmail);
      toast.success(t("toast_profile_updated"));
    } catch (e: any) {
      toast.error(e.message || t("toast_failed_update_profile"));
    } finally {
      setProfileLoading(false);
    }
  };

  const handleChangePassword = async () => {
    if (pwLoading) return;

    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error(t("toast_fill_pw_fields"));
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error(t("toast_pw_mismatch"));
      return;
    }

    setPwLoading(true);
    try {
      const res = await axios.post(
        'http://localhost:8081/api/settings/change-password',
        {
          current_password: currentPassword,
          new_password: newPassword,
          confirm_password: confirmPassword,
        },
        { withCredentials: true },
      );

      const payload = res.data;
      if (payload?.status === 'success') {
        toast.success(payload.message || t("toast_pw_updated"));
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        toast.error(payload?.message || t("toast_failed_update_pw"));
      }
    } catch (e: any) {
      const message = e?.response?.data?.message || e?.message || t("toast_failed_update_pw");
      toast.error(message);
    } finally {
      setPwLoading(false);
    }
  };

  const getSectionLabel = (id: SettingSection) => {
    switch (id) {
      case "profile":
        return t("admin_profile");
      case "security":
        return t("admin_security");
      case "appearance":
        return t("admin_appearance");
      case "help":
        return t("admin_help");
    }
  };

  return (
    <AppLayout>
      <div className="flex flex-col max-w-5xl ml-6 space-y-5 p-6 flex-1 h-full">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">{t("page.admin.settings.title")}</h1>
          <p className="text-gray-500 dark:text-gray-400">{t("page.admin.settings.subtitle")}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          {/* Section nav */}
          <div className="lg:col-span-1 bg-card border border-border rounded-xl overflow-hidden h-fit shadow-sm">
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                onClick={() => setActiveSection(s.id)}
                className="w-full flex items-center gap-2.5 px-4 py-3 text-left transition-colors border-b border-border last:border-0 hover:bg-muted/50"
                style={{
                  fontSize: "14px",
                  fontWeight: activeSection === s.id ? 600 : 400,
                  background: activeSection === s.id ? "var(--cs-blue-light)" : "transparent",
                  color: activeSection === s.id ? "var(--cs-blue)" : "var(--foreground)",
                }}
              >
                <span style={{ color: activeSection === s.id ? "var(--cs-blue)" : "var(--muted-foreground)" }}>
                  {s.icon}
                </span>
                {getSectionLabel(s.id)}
              </button>
            ))}
          </div>

          {/* Content */}
          <div className="lg:col-span-3 bg-card border border-border rounded-xl overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-border bg-muted/30">
              <p className="text-lg font-semibold text-foreground">
                {getSectionLabel(activeSection)}
              </p>
            </div>

            <div className="px-6 py-2">
              {/* Profile Form */}
          {activeSection === "profile" && (
            <div className="py-4">
              <p className="text-sm font-semibold mb-4 text-foreground">{t("admin_personal_info")}</p>
              <div className="space-y-6 max-w-md">
                {/* Full Name */}
                <div>
                  <label className="block text-xs text-muted-foreground mb-1" htmlFor="profileName">{t("admin_full_name")}</label>
                  <input
                    id="profileName"
                    type="text"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    placeholder="John Doe"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:border-primary transition-colors"
                  />
                </div>
                {/* Email */}
                <div>
                  <label className="block text-xs text-muted-foreground mb-1" htmlFor="profileEmail">{t("email")}</label>
                  <input
                    id="profileEmail"
                    type="email"
                    value={profileEmail}
                    onChange={(e) => setProfileEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:border-primary transition-colors"
                  />
                </div>
                {/* Role (read‑only) */}
                <div>
                  <label className="block text-xs text-muted-foreground mb-1" htmlFor="role">{t("col_role")}</label>
                  <input
                    id="role"
                    type="text"
                    value={(currentUser as any)?.user_role ? t("role." + (currentUser as any).user_role) : "Unknown"}
                    disabled
                    className="w-full px-3 py-2 rounded-lg border border-border bg-muted text-muted-foreground cursor-not-allowed capitalize"
                  />
                </div>
                {/* Save button */}
                <div className="pt-2">
                  <button
                    onClick={handleUpdateProfile}
                    disabled={profileLoading}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white hover:opacity-90 transition-opacity disabled:opacity-60"
                    style={{ background: "var(--cs-blue)", fontSize: "14px", fontWeight: 500 }}
                  >
                    <Save size={15} /> {profileLoading ? t("admin_saving") : t("admin_save_profile")}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Password Change Form */}
          {activeSection === "security" && (
            <div className="py-4">
              <p className="text-sm font-semibold mb-4 text-foreground">{t("admin_change_password")}</p>
              <div className="space-y-6 max-w-md">
                {/* Current Password */}
                <div>
                  <label className="block text-xs text-muted-foreground mb-1" htmlFor="currentPassword">{t("admin_current_password")}</label>
                  <div className="relative">
                    <input
                      id="currentPassword"
                      type={showCurrentPassword ? "text" : "password"}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:border-primary transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className="absolute inset-y-0 right-3 flex items-center text-muted-foreground"
                    >
                      {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
                {/* New Password */}
                <div>
                  <label className="block text-xs text-muted-foreground mb-1" htmlFor="newPassword">{t("admin_new_password")}</label>
                  <div className="relative">
                    <input
                      id="newPassword"
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        setPasswordStrength(calculateStrength(e.target.value));
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:border-primary transition-colors"
                    />
                    <div className="mt-1 flex items-center space-x-2">
                      <div className="flex-1 h-2 bg-muted rounded">
                        <div
                          className="h-2 rounded"
                          style={{
                            width: `${(passwordStrength / 4) * 100}%`,
                            background:
                              passwordStrength === 0
                                ? "var(--cs-red)"
                                : passwordStrength === 1
                                ? "var(--cs-red)"
                                : passwordStrength === 2
                                ? "var(--cs-orange)"
                                : passwordStrength === 3
                                ? "var(--cs-yellow)"
                                : "var(--cs-green)",
                          }}
                        />
                      </div>
                      <span className="text-xs font-medium" style={{ color: "var(--muted-foreground)" }}>
                        {passwordStrength === 0
                          ? t("pw_strength_0")
                          : passwordStrength === 1
                          ? t("pw_strength_1")
                          : passwordStrength === 2
                          ? t("pw_strength_2")
                          : passwordStrength === 3
                          ? t("pw_strength_3")
                          : t("pw_strength_4")}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute inset-y-0 right-3 flex items-center text-muted-foreground"
                    >
                      {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
                {/* Confirm New Password */}
                <div>
                  <label className="block text-xs text-muted-foreground mb-1" htmlFor="confirmPassword">{t("admin_confirm_password")}</label>
                  <div className="relative">
                    <input
                      id="confirmPassword"
                      type={"password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:border-primary transition-colors"
                    />
                  </div>
                </div>
                {/* Update button */}
                <div className="pt-2">
                  <button
                    onClick={handleChangePassword}
                    disabled={pwLoading}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white hover:opacity-90 transition-opacity disabled:opacity-60"
                    style={{ background: "var(--cs-blue)", fontSize: "14px", fontWeight: 500 }}
                  >
                    <Save size={15} /> {pwLoading ? t("admin_updating") : t("admin_update_password")}
                  </button>
                </div>
              </div>
            </div>
          )}

              {activeSection === "appearance" && (
                <div className="py-2 pb-6 space-y-2">
                  <SettingRow label={t("admin_theme")} description={t("admin_theme_desc")}>
                    <div className="flex items-center gap-1 bg-muted rounded-xl p-1">
                      <button
                        onClick={() => theme !== "light" && toggleTheme()}
                        className="px-4 py-1.5 rounded-lg transition-all"
                        style={{
                          fontSize: "13px",
                          fontWeight: theme === "light" ? 600 : 400,
                          background: theme === "light" ? "var(--card)" : "transparent",
                          color: theme === "light" ? "var(--foreground)" : "var(--muted-foreground)",
                          boxShadow: theme === "light" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                        }}
                      >
                        {t("light_mode")}
                      </button>
                      <button
                        onClick={() => theme !== "dark" && toggleTheme()}
                        className="px-4 py-1.5 rounded-lg transition-all"
                        style={{
                          fontSize: "13px",
                          fontWeight: theme === "dark" ? 600 : 400,
                          background: theme === "dark" ? "var(--card)" : "transparent",
                          color: theme === "dark" ? "var(--foreground)" : "var(--muted-foreground)",
                          boxShadow: theme === "dark" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                        }}
                      >
                        {t("dark_mode")}
                      </button>
                    </div>
                  </SettingRow>

                  <SettingRow label={t("language")} description={t("select_language")}>
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value as any)}
                      className="px-3 py-1.5 rounded-xl border border-border bg-card text-foreground outline-none focus:border-primary cursor-pointer"
                      style={{ fontSize: "13px" }}
                    >
                      <option value="en">{t("english")}</option>
                      <option value="fr">{t("french")}</option>
                      <option value="ar">{t("arabic")}</option>
                    </select>
                  </SettingRow>
                </div>
              )}

              {/* Help & Support Section */}
              {activeSection === "help" && (
                <div className="py-4">
                  <p className="text-sm font-semibold mb-4 text-foreground">{t("admin_help")}</p>
                  <div className="space-y-4 max-w-md">
                    <SettingRow label={t("admin_docs")} description={t("admin_docs_desc")}>
                      <a href="https://example.com/docs" target="_blank" rel="noopener noreferrer" className="text-sm text-primary underline">{t("admin_view_docs")}</a>
                    </SettingRow>
                    <SettingRow label={t("admin_contact_support")} description={t("admin_support_desc")}>
                      <a href="mailto:support@example.com" className="text-sm text-primary underline">{t("admin_support_email")}</a>
                    </SettingRow>
                    <SettingRow label={t("admin_enterprise")} description={t("admin_enterprise_desc")}>
                      <a href="https://digitalbundle.tn/" target="_blank" rel="noopener noreferrer" className="text-sm text-primary underline">{t("admin_enterprise_link")}</a>
                    </SettingRow>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
