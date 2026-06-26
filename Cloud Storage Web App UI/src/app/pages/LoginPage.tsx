import { useState, useEffect, useRef } from "react";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Moon,
  Sun,
  ArrowRight,
  Shield,
  CheckCircle2,
  FolderOpen,
  Users,
} from "lucide-react";
import { AnimatePresence, motion, useAnimation } from "motion/react";
import { toast } from "sonner";
import logo from "../../assets/logo.png";
import { useApp } from "../context/AppContext";
import { useNavigate } from "react-router-dom";
import { login, getMe } from "../services/api";
import { useLanguage } from "../context/LanguageContext";

const LOGO_BLUE = "#4DB8E8";
const LOGO_NAVY = "#1B3A5C";
const EASE = [0.4, 0, 0.2, 1] as const;
const EASE_SPRING = { type: "spring", stiffness: 260, damping: 28 } as const;

type SplashPhase = "intro" | "shrink" | "burst" | "done";

function CloudStorageIllustration() {
  return (
    <svg
      viewBox="0 0 560 420"
      role="img"
      aria-label="Secure cloud storage"
      className="h-full max-h-[105px] w-auto max-w-full drop-shadow-2xl sm:max-h-[125px] lg:max-h-[300px]"
    >
      <defs>
        <linearGradient id="cloudBody" x1="94" y1="76" x2="424" y2="320" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#DFF6FF" />
        </linearGradient>
        <linearGradient id="driveCard" x1="150" y1="188" x2="395" y2="360" gradientUnits="userSpaceOnUse">
          <stop stopColor="#193657" />
          <stop offset="1" stopColor="#0E243D" />
        </linearGradient>
        <linearGradient id="syncGlow" x1="208" y1="40" x2="512" y2="330" gradientUnits="userSpaceOnUse">
          <stop stopColor="#7EE0F8" stopOpacity="0.7" />
          <stop offset="1" stopColor="#4DB8E8" stopOpacity="0" />
        </linearGradient>
        <filter id="softShadow" x="30" y="30" width="500" height="360" filterUnits="userSpaceOnUse">
          <feDropShadow dx="0" dy="18" stdDeviation="22" floodColor="#08213A" floodOpacity="0.22" />
        </filter>
      </defs>

      <circle cx="394" cy="150" r="126" fill="url(#syncGlow)" />
      <circle cx="142" cy="296" r="76" fill="#0F2D4E" opacity="0.18" />

      <g opacity="0.32" stroke="#E8FAFF" strokeWidth="2">
        <path d="M91 279C119 242 154 224 196 224" />
        <path d="M389 146C421 154 450 174 476 205" />
        <path d="M338 311C374 309 406 295 433 269" />
      </g>

      <g filter="url(#softShadow)">
        <path
          d="M402 287H151C102 287 62 248 62 199C62 153 97 116 141 112C158 72 198 45 244 45C301 45 348 88 354 143C367 137 381 134 396 134C439 134 474 169 474 212C474 254 443 287 402 287Z"
          fill="url(#cloudBody)"
        />
        <path
          d="M151 287H402C443 287 474 254 474 212C474 198 470 185 464 174C474 226 436 264 389 264H143C111 264 83 247 69 221C79 259 112 287 151 287Z"
          fill="#BFEFFF"
          opacity="0.55"
        />
      </g>

      <g transform="translate(162 183)">
        <rect width="232" height="144" rx="22" fill="url(#driveCard)" />
        <rect x="20" y="22" width="192" height="28" rx="10" fill="#FFFFFF" opacity="0.1" />
        <rect x="20" y="66" width="96" height="52" rx="14" fill="#4DB8E8" opacity="0.95" />
        <rect x="132" y="66" width="80" height="14" rx="7" fill="#FFFFFF" opacity="0.78" />
        <rect x="132" y="91" width="58" height="10" rx="5" fill="#FFFFFF" opacity="0.34" />
        <circle cx="37" cy="36" r="5" fill="#7EE0F8" />
        <circle cx="55" cy="36" r="5" fill="#FFFFFF" opacity="0.55" />
        <path
          d="M52 102H84C96 102 106 92 106 80C106 69 98 60 87 59C83 50 74 44 64 44C52 44 42 53 41 65C38 63 34 62 30 62C20 62 12 70 12 80C12 92 21 102 52 102Z"
          fill="#FFFFFF"
          opacity="0.9"
          transform="translate(16 -1)"
        />
      </g>

      <g fill="#FFFFFF">
        <rect x="76" y="113" width="78" height="58" rx="18" opacity="0.16" />
        <path d="M105 144L116 155L138 130" stroke="#FFFFFF" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <rect x="408" y="276" width="92" height="64" rx="20" opacity="0.14" />
        <path d="M437 309H471" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" opacity="0.95" />
        <path d="M437 325H457" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" opacity="0.48" />
      </g>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Particle canvas — erupts from logo center just before the blue burst
// ---------------------------------------------------------------------------
function ParticleCanvas({
  trigger,
  stageRef,
}: {
  trigger: boolean;
  stageRef: React.RefObject<HTMLDivElement | null>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (!trigger) return;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const W = stage.offsetWidth;
    const H = stage.offsetHeight;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d")!;

    const cx = W / 2;
    const cy = H / 2;

    interface Particle {
      x: number; y: number;
      vx: number; vy: number;
      r: number; alpha: number;
      life: number; decay: number;
      color: string;
    }

    const particles: Particle[] = [];
    for (let i = 0; i < 60; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.6 + Math.random() * 2.4;
      particles.push({
        x: cx, y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 1.5 + Math.random() * 2.5,
        alpha: 0.5 + Math.random() * 0.5,
        life: 1,
        decay: 0.012 + Math.random() * 0.012,
        color: Math.random() > 0.5 ? "77,184,232" : "27,58,92",
      });
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      let alive = false;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= p.decay;
        if (p.life <= 0) continue;
        alive = true;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color},${p.life * p.alpha})`;
        ctx.fill();
      }
      if (alive) rafRef.current = requestAnimationFrame(draw);
    }
    rafRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafRef.current);
  }, [trigger, stageRef]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-30"
    />
  );
}

// ---------------------------------------------------------------------------
// Splash screen — 4 phases
// ---------------------------------------------------------------------------
function SplashScreen({ phase }: { phase: SplashPhase }) {
  const burstSize = phase === "burst" || phase === "done" ? "300vmax" : "0px";
  const burstRadius = phase === "burst" || phase === "done" ? "0%" : "50%";

  // Logo position & size per phase
  const logoVariants = {
    intro:  { left: "50%", top: "50%", x: "-50%", y: "-50%", width: 260, opacity: 1 },
    shrink: { left: 48,    top: 44,    x: 0,       y: 0,       width: 62,  opacity: 1 },
    burst:  { left: 48,    top: 44,    x: 0,       y: 0,       width: 62,  opacity: 1 },
    done:   { left: 48,    top: 44,    x: 0,       y: 0,       width: 62,  opacity: 0 },
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
    >
      {/* Black background fades out as burst comes in */}
      <motion.div
        className="absolute inset-0 bg-black"
        animate={{ opacity: phase === "intro" || phase === "shrink" ? 1 : 0 }}
        transition={{ duration: 0.55 }}
      />

      {/* Blue burst — erupts from center */}
      <motion.div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{
          background: `linear-gradient(145deg, ${LOGO_NAVY} 0%, ${LOGO_BLUE} 50%, #7ee0f8 100%)`,
        }}
        animate={{ width: burstSize, height: burstSize, borderRadius: burstRadius }}
        transition={{ duration: 0.95, ease: EASE }}
      />

      {/* Logo — large centered → small top-left */}
      <motion.div
        className="fixed z-40"
        animate={logoVariants[phase]}
        transition={
          phase === "shrink"
            ? { ...EASE_SPRING, duration: 0.85 }
            : { duration: 0.55, ease: EASE }
        }
      >
        <motion.img
          layoutId="db-logo"
          src={logo}
          alt="Digital Bundle"
          className="h-auto"
          style={{ width: "100%" }}
          initial={{ opacity: 0, scale: 0.82 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.65, ease: "easeOut" }}
        />
      </motion.div>
    </motion.div>
  );
}

// ---------------------------------------------------------------------------
// Login page
// ---------------------------------------------------------------------------
export function LoginPage() {
  const { setCurrentUser, setCurrentPage, theme, toggleTheme } = useApp();
  const { t, language, setLanguage } = useLanguage();
  const navigate = useNavigate();

  const [phase, setPhase] = useState<SplashPhase>("intro");
  const [particleTrigger, setParticleTrigger] = useState(false);

  const [email, setEmail]       = useState("admin@company.com");
  const [password, setPassword] = useState("Admin@1234");
  const [showPass, setShowPass] = useState(false);
  const [remember, setRemember] = useState(false);
  const [loading, setLoading]   = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) { setPhase("done"); return; }

    // intro  → (1.2s) → trigger particles
    // particles → (300ms) → shrink logo
    // shrink → (900ms) → burst
    // burst  → (950ms) → done
    const t1 = setTimeout(() => setParticleTrigger(true),  1200);
    const t2 = setTimeout(() => setPhase("shrink"),         1500);
    const t3 = setTimeout(() => setPhase("burst"),          2400);
    const t4 = setTimeout(() => setPhase("done"),           3380);

    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); clearTimeout(t4); };
  }, []);

  const showMain = phase === "done";

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      const user = await getMe();
      const loggedInUser = { id: user.user_id, name: user.user_name, role: user.user_role };
      setCurrentUser(loggedInUser);
      localStorage.setItem('currentUser', JSON.stringify(loggedInUser));
      const target = user.user_role === "admin"
        ? "/admin/dashboard"
        : user.user_role === "employee"
        ? "/employee/dashboard"
        : "/client/portal";
      navigate(target);
      toast.success(`${t('login_welcome')}, ${user.user_name}!`);
    } catch (err: any) {
      toast.error(err.message || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      ref={stageRef}
      className="login-splash flex h-screen max-h-screen flex-col overflow-hidden bg-background lg:flex-row"
    >
      {/* Particle canvas — absolute, lives outside the splash so it renders above the layout too */}
      <ParticleCanvas trigger={particleTrigger} stageRef={stageRef} />

      <AnimatePresence>
        {phase !== "done" && <SplashScreen phase={phase} />}
      </AnimatePresence>

      {/* ── Left blue panel ─────────────────────────────────────────────── */}
      <motion.div
        className="relative flex h-[320px] shrink-0 flex-col justify-between overflow-hidden w-full lg:h-screen lg:flex-[1.05] lg:w-auto"
        style={{
          background:
            "radial-gradient(circle at 24% 20%, rgba(126,224,248,0.42) 0, transparent 34%), linear-gradient(145deg, #102B49 0%, #1B3A5C 45%, #4DB8E8 100%)",
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: showMain ? 1 : 0 }}
        transition={{ duration: 0.5, ease: EASE }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.16]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.45) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.45) 1px, transparent 1px)",
            backgroundSize: "52px 52px",
          }}
        />

        {/* Shimmer sweep on reveal */}
        {showMain && (
          <motion.div
            className="pointer-events-none absolute inset-y-0 w-1/3 -skew-x-12"
            style={{
              background:
                "linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.08) 50%, transparent 70%)",
            }}
            initial={{ left: "-40%" }}
            animate={{ left: "140%" }}
            transition={{ duration: 1.1, ease: EASE, delay: 0.3 }}
          />
        )}

        <div className="relative z-10 flex items-center justify-between px-6 pt-4 lg:px-14 lg:pt-10">
          <motion.img
            layoutId="db-logo"
            src={logo}
            alt="Digital Bundle"
            className="h-[64px] w-auto lg:h-[78px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: showMain ? 1 : 0 }}
            transition={{ duration: 0.4, delay: 0.15 }}
          />
        </div>

        <motion.div
          className="relative z-10 mx-auto flex w-full flex-1 items-center justify-center px-6 py-0 lg:max-w-2xl lg:px-14 lg:py-5"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: showMain ? 1 : 0, y: showMain ? 0 : 18 }}
          transition={{ duration: 0.55, delay: 0.3, ease: EASE }}
        >
          <CloudStorageIllustration />
        </motion.div>

        <motion.div
          className="relative z-10 px-6 pb-4 lg:px-14 lg:pb-10"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: showMain ? 1 : 0, y: showMain ? 0 : 18 }}
          transition={{ duration: 0.55, delay: 0.42, ease: EASE }}
        >
          <div className="max-w-xl">
            <h1 className="text-xl font-bold leading-tight tracking-tight text-white lg:text-4xl">
              {t('login_workspace_title')}
            </h1>
            <p className="mt-1.5 max-w-md text-xs leading-relaxed text-white/72 sm:text-sm lg:mt-3">
              {t('login_workspace_desc')}
            </p>
          </div>

          <div className="mt-3 grid max-w-xl grid-cols-3 gap-2 lg:mt-6 lg:gap-3">
            {[
              { icon: FolderOpen, key: "login_organize" },
              { icon: Users, key: "login_collaborate" },
              { icon: Shield, key: "login_control_access" },
            ].map((item) => (
              <div
                key={item.key}
                className="flex min-h-[58px] flex-col justify-between rounded-lg border border-white/14 bg-white/[0.09] p-2 shadow-sm backdrop-blur lg:min-h-[78px] lg:p-3"
              >
                <item.icon size={15} className="text-cyan-100" />
                <p className="text-xs font-semibold leading-snug text-white lg:text-sm">{t(item.key)}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </motion.div>

      {/* ── Right — login form ────────────────────────────────────────────── */}
      <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden bg-background px-6 py-6 lg:px-12 lg:py-12">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-primary/[0.08] to-transparent" />
        {showMain && (
          <motion.div
            className="absolute right-5 top-5 z-10 flex items-center gap-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.45 }}
          >
            {/* Language Selector */}
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as any)}
              className="bg-card border border-border rounded-lg px-2.5 py-1.5 text-xs font-semibold shadow-sm text-foreground focus:outline-none focus:border-primary transition-colors cursor-pointer"
            >
              <option value="en">English</option>
              <option value="fr">Français</option>
              <option value="ar">العربية</option>
            </select>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground shadow-sm transition-colors hover:border-primary/30 hover:text-foreground"
              title={theme === "light" ? t('theme.dark_mode') : t('theme.light_mode')}
            >
              {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
            </button>
          </motion.div>
        )}

        <motion.div
          className="relative z-10 w-full max-w-[430px] shrink"
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: showMain ? 1 : 0, y: showMain ? 0 : 28 }}
          transition={{ duration: 0.6, delay: 0.25, ease: EASE }}
          style={{ pointerEvents: showMain ? "auto" : "none" }}
        >
          <div className="mb-5 lg:mb-7">
            <div className="mb-4 inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-muted-foreground shadow-sm">
              <CheckCircle2 size={14} className="text-primary" />
              {t('login_protected')}
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground lg:text-3xl">{t('login_welcome')}</h2>
            <p className="text-sm text-muted-foreground mt-1.5">
              {t('login_subtitle')}
            </p>
          </div>

          <form
            onSubmit={handleLogin}
            className="rounded-lg border border-border bg-card/95 p-5 shadow-xl shadow-black/[0.05] backdrop-blur sm:p-6"
          >
            <div className="space-y-5">
            {/* Email */}
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-[13px] font-medium text-foreground">
                {t('login_email')}
              </label>
              <div className="relative group">
                <Mail
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors"
                />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="you@company.com"
                  className="w-full rounded-lg border border-border bg-input-background py-3 pl-10 pr-4 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/70 focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="text-[13px] font-medium text-foreground">
                  {t('login_password')}
                </label>
                <button
                  type="button"
                  className="text-xs font-medium text-primary hover:text-primary/80 transition-colors"
                >
                  {t('login_forgot')}
                </button>
              </div>
              <div className="relative group">
                <Lock
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors"
                />
                <input
                  id="password"
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-border bg-input-background py-3 pl-10 pr-11 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/70 focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showPass ? "Hide password" : "Show password"}
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Remember me */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setRemember(!remember)}
                className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-md border transition-all"
                style={{
                  background: remember ? "var(--primary)" : "transparent",
                  borderColor: remember ? "var(--primary)" : undefined,
                }}
                aria-pressed={remember}
              >
                {remember && (
                  <svg width="10" height="8" viewBox="0 0 10 8" fill="none" aria-hidden>
                    <path
                      d="M1 4L3.5 6.5L9 1"
                      stroke="white"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </button>
              <label
                className="text-[13px] text-muted-foreground cursor-pointer select-none"
                onClick={() => setRemember(!remember)}
              >
                {t('login_remember')}
              </label>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading || !showMain}
              className="group mt-2 flex w-full items-center justify-center gap-2 rounded-lg py-3 text-sm font-semibold text-white shadow-lg shadow-primary/20 transition-all hover:-translate-y-0.5 hover:opacity-95 hover:shadow-xl disabled:translate-y-0 disabled:opacity-60"
              style={{ background: `linear-gradient(135deg, ${LOGO_NAVY} 0%, ${LOGO_BLUE} 100%)` }}
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {t('login_signing_in')}
                </>
              ) : (
                <>
                  {t('sign_in')}
                  <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
                </>
              )}
            </button>

            <div className="rounded-lg border border-primary/15 bg-primary/[0.06] px-4 py-3 text-center text-xs leading-relaxed text-muted-foreground">
              {t('login_features')}
            </div>
          </div>
          </form>
        </motion.div>
      </div>

      <style>{`
        @media (prefers-reduced-motion: reduce) {
          .login-splash * {
            animation-duration: 0.01ms !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
    </div>
  );
}
