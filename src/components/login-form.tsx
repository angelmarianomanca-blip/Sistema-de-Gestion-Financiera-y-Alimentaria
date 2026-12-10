"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  ArrowLeft,
  Wallet,
  ShoppingCart,
  CalendarDays,
  ShieldCheck,
  Smartphone,
  AlertCircle,
  X,
  KeyRound,
  Mail
} from "lucide-react";
import { FamilyLogo } from "@/components/primitives";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const SLIDES = [
  {
    index: "01 / 03",
    eyebrow: "GESTIÓN FINANCIERA FAMILIAR",
    title: "Tu mesa y tus cuentas, en perfecta calma.",
    description:
      "Centralizá ingresos, gastos fijos, tarjetas con corte día 28 y emití tu Factura Mensual Familiar lista para guardar en PDF.",
    cards: [
      {
        icon: Wallet,
        title: "Cuentas sin planillas",
        text: "Ingresos, fijos, varios y fondo de ahorros unificados."
      },
      {
        icon: ShoppingCart,
        title: "Variable de Mercadería",
        text: "Control aislado del súper con pase automático a ahorro."
      },
      {
        icon: CalendarDays,
        title: "Corte Día 28 exacto",
        text: "Cuotas con o sin interés proyectadas mes a mes."
      }
    ]
  },
  {
    index: "02 / 03",
    eyebrow: "ALACENA Y MODO SUPERMERCADO",
    title: "De la alacena al carrito en un solo toque.",
    description:
      "Semáforo de faltantes en tiempo real, descuentos instantáneos en la cocina y lista inteligente pensada para usar con una mano.",
    cards: [
      {
        icon: ShoppingCart,
        title: "Lista inteligente",
        text: "Prioriza automáticamente lo que falta en rojo."
      },
      {
        icon: Wallet,
        title: "Presupuesto en vivo",
        text: "Barra cromática al instante mientras cargás el carrito."
      },
      {
        icon: ShieldCheck,
        title: "Stock auditable",
        text: "Cada compra o consumo sincroniza existencias al centavo."
      }
    ]
  },
  {
    index: "03 / 03",
    eyebrow: "AGENDA COMPARTIDA Y APP MÓVIL",
    title: "Todo el hogar sincronizado desde el celular.",
    description:
      "Cumpleaños, vencimientos de tarjetas y recordatorios familiares en un calendario multi-año con app instalable súper veloz.",
    cards: [
      {
        icon: CalendarDays,
        title: "Calendario multi-año",
        text: "12 meses, cumpleaños recurrentes y cero fechas pasadas."
      },
      {
        icon: Smartphone,
        title: "App PWA nativa",
        text: "Instalala en Android o iPhone sin tiendas ni demoras."
      },
      {
        icon: ShieldCheck,
        title: "Roles del hogar",
        text: "Administrador, Co-gestor e Integrante con privacidad real."
      }
    ]
  }
] as const;

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/";

  const emailRef = React.useRef<HTMLInputElement | null>(null);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [activeSlide, setActiveSlide] = React.useState(0);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [installTip, setInstallTip] = React.useState(false);
  const [deferredPrompt, setDeferredPrompt] =
    React.useState<BeforeInstallPromptEvent | null>(null);

  React.useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  React.useEffect(() => {
    if (!drawerOpen) return;
    const t = window.setTimeout(() => emailRef.current?.focus(), 140);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [drawerOpen]);

  async function handleInstall() {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      return;
    }
    setInstallTip((v) => !v);
  }

  async function submitLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("Ingresá tu correo electrónico y contraseña.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data?.error?.message || "No pudimos iniciar sesión. Revisá tus datos."
        );
        setLoading(false);
        return;
      }
      router.push(nextUrl.startsWith("/") ? nextUrl : "/");
      router.refresh();
    } catch {
      setError("Error de conexión con el servidor. Intentá nuevamente.");
      setLoading(false);
    }
  }

  const slide = SLIDES[activeSlide];

  return (
    <div className="relative min-h-[100svh] w-full overflow-x-hidden bg-[#0B120F] text-[#F5F1E8] flex flex-col justify-between">
      {/* ARQUITECTURA AMBIENTAL 0 KB (Cero imágenes pesadas -> carga instantánea 4G) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 68% 55% at 86% 18%, rgba(214,158,84,0.16), transparent 60%), radial-gradient(ellipse 70% 50% at 14% 92%, rgba(78,168,134,0.16), transparent 62%)"
        }}
      >
        {/* Arco arquitectónico minimalista + anillos concéntricos sutiles */}
        <svg
          className="absolute right-[-18%] sm:right-[-6%] top-1/2 -translate-y-1/2 w-[520px] sm:w-[760px] h-[520px] sm:h-[760px] opacity-35"
          viewBox="0 0 600 600"
          fill="none"
        >
          <circle cx="300" cy="300" r="275" stroke="#F5F1E8" strokeOpacity="0.12" strokeWidth="1" />
          <circle cx="300" cy="300" r="215" stroke="#D69E54" strokeOpacity="0.22" strokeWidth="1" />
          <circle cx="300" cy="300" r="145" stroke="#4EA886" strokeOpacity="0.24" strokeWidth="1" />
          <path
            d="M170 540V270C170 198 228 140 300 140C372 140 430 198 430 270V540"
            stroke="#F5F1E8"
            strokeOpacity="0.14"
            strokeWidth="1"
          />
        </svg>
      </div>

      {/* BARRA SUPERIOR FLOTANTE (Estilo Biblioteca + SIGCH) */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-8 pt-4 sm:pt-6">
        <div className="editorial-pill rounded-full px-3.5 sm:px-5 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <FamilyLogo size={34} />
            <div className="flex items-center gap-2 min-w-0">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D69E54] shrink-0" />
              <span className="font-editorial text-lg sm:text-xl tracking-[0.08em] text-[#F5F1E8] truncate">
                SIGFAF
              </span>
              <span className="hidden sm:inline eyebrow-mono text-[#B2AAA0]">
                · FAMILIA MANCA
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleInstall()}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/10 px-4 h-9 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F5F1E8] transition-colors active:scale-[0.97]"
            >
              <Smartphone className="h-3.5 w-3.5 text-[#D69E54]" />
              App Celular
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#D69E54] hover:bg-[#E3AF67] text-[#110D08] px-4 sm:px-5 h-9 text-[11px] font-bold uppercase tracking-[0.14em] shadow-[0_10px_25px_-6px_rgba(214,158,84,0.45)] transition-all active:scale-[0.97]"
            >
              Iniciar Sesión
            </button>
          </div>
        </div>

        {installTip ? (
          <div className="mt-2.5 rounded-2xl border border-[#D69E54]/30 bg-[#121B17] px-4 py-2.5 text-xs text-[#E5DFD5] flex items-center justify-between gap-3">
            <span>
              En <strong>Android (Chrome)</strong>: menú ⋮ → <em>Instalar aplicación</em>. En{" "}
              <strong>iPhone (Safari)</strong>: botón Compartir → <em>Agregar a inicio</em>.
            </span>
            <button
              type="button"
              onClick={() => setInstallTip(false)}
              className="text-[#B2AAA0] hover:text-white shrink-0"
              aria-label="Cerrar aviso"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : null}
      </header>

      {/* HERO EDITORIAL MONUMENTAL */}
      <main
        className={`relative z-10 flex-1 flex items-center w-full max-w-6xl mx-auto px-5 sm:px-8 py-8 sm:py-12 transition-opacity duration-200 ${
          drawerOpen ? "opacity-45 sm:opacity-35" : "opacity-100"
        }`}
      >
        <div className="w-full max-w-4xl space-y-7 sm:space-y-9">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-[#D69E54]" />
              <span className="eyebrow-mono text-[#D69E54]">
                {slide.index} · {slide.eyebrow}
              </span>
            </div>

            <h1 className="font-editorial text-[40px] sm:text-6xl xl:text-[72px] font-normal tracking-[-0.01em] leading-[1.01] text-[#F5F1E8] max-w-3xl">
              {slide.title}
            </h1>

            <p className="text-sm sm:text-base text-[#B6B0A6] max-w-xl leading-relaxed">
              {slide.description}
            </p>
          </div>

          {/* BOTONES PÍLDORA PRINCIPALES */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center justify-center gap-2.5 rounded-full bg-[#D69E54] hover:bg-[#E3AF67] text-[#110D08] min-h-[48px] px-7 text-xs font-bold uppercase tracking-[0.16em] shadow-[0_16px_34px_-8px_rgba(214,158,84,0.45)] transition-all active:scale-[0.97]"
            >
              Ingresar al Hogar
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveSlide((prev) => (prev + 1) % SLIDES.length)}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/[0.05] hover:bg-white/10 text-[#F5F1E8] min-h-[48px] px-6 text-xs font-semibold uppercase tracking-[0.14em] transition-all active:scale-[0.97]"
            >
              Ver siguiente módulo
            </button>
          </div>

          {/* 3 TARJETAS EDITORIALES SÓLIDAS (60fps en móvil) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            {slide.cards.map((c) => {
              const Icon = c.icon;
              return (
                <div
                  key={c.title}
                  className="rounded-2xl border border-white/[0.09] bg-[#121B17]/95 p-4 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-[#D69E54] shrink-0" />
                    <h2 className="text-sm font-bold text-[#F5F1E8]">{c.title}</h2>
                  </div>
                  <p className="text-xs text-[#A9A39A] leading-relaxed">{c.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </main>

      {/* PIE CON SELECTOR DE CARRUSEL 01 / 03 */}
      <footer className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 pb-6 pt-2 flex flex-wrap items-center justify-between gap-3">
        <span className="eyebrow-mono text-[#8A847B]">
          SIGFAF · HOGAR PRIVADO · PC & MÓVIL PWA
        </span>

        <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#121B17] px-2 py-1">
          <button
            type="button"
            onClick={() =>
              setActiveSlide((prev) => (prev - 1 + SLIDES.length) % SLIDES.length)
            }
            className="h-7 w-7 rounded-full flex items-center justify-center text-[#B6B0A6] hover:bg-white/10 hover:text-white active:scale-95"
            aria-label="Anterior"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
          <span className="font-mono text-[11px] tracking-[0.16em] text-[#F5F1E8] px-1">
            {slide.index}
          </span>
          <button
            type="button"
            onClick={() => setActiveSlide((prev) => (prev + 1) % SLIDES.length)}
            className="h-7 w-7 rounded-full flex items-center justify-center text-[#B6B0A6] hover:bg-white/10 hover:text-white active:scale-95"
            aria-label="Siguiente"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </footer>

      {/* SLIDE-OVER DRAWER DE ACCESO (Inspirado en SIGCH) */}
      {drawerOpen ? (
        <div
          className="fixed inset-0 z-40 bg-black/55"
          onClick={() => setDrawerOpen(false)}
        />
      ) : null}

      <aside
        aria-hidden={!drawerOpen}
        className={`fixed inset-y-0 right-0 z-50 w-full max-w-[460px] bg-[#0F1714] border-l border-white/12 shadow-2xl px-6 sm:px-10 py-7 flex flex-col justify-between transition-transform duration-200 ease-out ${
          drawerOpen ? "translate-x-0" : "translate-x-full pointer-events-none"
        }`}
      >
        <div className="space-y-8">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B6B0A6] hover:text-white active:scale-95"
            >
              <ArrowLeft className="h-4 w-4" /> Volver al portal
            </button>
            <FamilyLogo size={34} />
          </div>

          <div className="space-y-2">
            <p className="eyebrow-mono text-[#D69E54]">PUERTA DE ACCESO</p>
            <h2 className="font-editorial text-4xl font-normal text-[#F5F1E8] leading-tight">
              Entrar a tu Panel
            </h2>
            <p className="text-xs text-[#A9A39A] leading-relaxed">
              Ingresá con tu correo familiar para abrir el tablero de cuentas, alacena y calendario.
            </p>
          </div>

          <form noValidate onSubmit={submitLogin} className="space-y-5">
            <div className="space-y-2">
              <label
                htmlFor="login-email"
                className="block eyebrow-mono text-[#C8C2B8]"
              >
                Correo electrónico
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#52605A]" />
                <input
                  ref={emailRef}
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@correo.com"
                  className="w-full h-12 rounded-xl bg-[#F5F1E8] text-[#101815] placeholder:text-[#78827D] pl-10 pr-4 text-sm font-medium outline-none focus:ring-2 focus:ring-[#D69E54]"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="login-password"
                className="block eyebrow-mono text-[#C8C2B8]"
              >
                Contraseña
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#52605A]" />
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-12 rounded-xl bg-[#F5F1E8] text-[#101815] placeholder:text-[#78827D] pl-10 pr-4 text-sm font-medium outline-none focus:ring-2 focus:ring-[#D69E54]"
                />
              </div>
            </div>

            {error ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-400/40 bg-red-500/15 px-3.5 py-2.5 text-xs font-medium text-red-200"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-full bg-[#D69E54] hover:bg-[#E3AF67] disabled:opacity-60 text-[#110D08] text-xs font-bold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 shadow-[0_14px_30px_-8px_rgba(214,158,84,0.45)] transition-all active:scale-[0.98]"
            >
              {loading ? "Verificando acceso..." : "Entrar a casa"}
              {!loading ? <ArrowRight className="h-4 w-4" /> : null}
            </button>
          </form>
        </div>

        <div className="flex items-center gap-2 border-t border-white/10 pt-4 text-[11px] text-[#8A847B]">
          <ShieldCheck className="h-4 w-4 text-[#4EA886] shrink-0" />
          <span>Sesión cifrada con cookie HttpOnly · Familia Manca</span>
        </div>
      </aside>
    </div>
  );
}
