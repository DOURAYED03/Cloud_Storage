import { ShieldOff, ArrowLeft } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { useLanguage } from "../../context/LanguageContext";

export function UnauthorizedPage() {
  const { currentUser, setCurrentPage } = useApp();
  const { t } = useLanguage();

  const goHome = () => {
    if (currentUser?.role === "admin") setCurrentPage("admin-dashboard");
    else if (currentUser?.role === "employee") setCurrentPage("employee-dashboard");
    else setCurrentPage("client-portal");
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="text-center max-w-md">
        <div
          className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6"
          style={{ background: "rgba(255,77,79,0.1)" }}
        >
          <ShieldOff size={36} style={{ color: "var(--cs-red)" }} />
        </div>
        <h1 style={{ fontSize: "64px", fontWeight: 800, color: "var(--cs-red)", lineHeight: 1 }}>403</h1>
        <h2 style={{ fontSize: "22px", fontWeight: 700, marginTop: "8px" }}>{t("unauthorized_title")}</h2>
        <p style={{ fontSize: "14px", color: "var(--muted-foreground)", marginTop: "12px", lineHeight: 1.6 }}>
          {t("unauthorized_desc")}
        </p>
        <button
          onClick={goHome}
          className="mt-8 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-white transition-opacity hover:opacity-90"
          style={{ background: "var(--cs-blue)", fontSize: "14px", fontWeight: 500 }}
        >
          <ArrowLeft size={16} /> {t("back_to_dashboard")}
        </button>
      </div>
    </div>
  );
}

export function ErrorPage({ message = "Something went wrong." }: { message?: string }) {
  const { setCurrentPage } = useApp();
  const { t } = useLanguage();
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="text-center max-w-md">
        <h1 style={{ fontSize: "64px", fontWeight: 800, color: "var(--muted-foreground)", lineHeight: 1 }}>500</h1>
        <h2 style={{ fontSize: "22px", fontWeight: 700, marginTop: "8px" }}>{t("error_title")}</h2>
        <p style={{ fontSize: "14px", color: "var(--muted-foreground)", marginTop: "12px" }}>{message}</p>
        <button
          onClick={() => setCurrentPage("admin-dashboard")}
          className="mt-8 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-white transition-opacity hover:opacity-90"
          style={{ background: "var(--cs-blue)", fontSize: "14px", fontWeight: 500 }}
        >
          <ArrowLeft size={16} /> {t("go_home")}
        </button>
      </div>
    </div>
  );
}
