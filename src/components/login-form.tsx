"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  LogIn,
  KeyRound,
  Mail,
  AlertCircle,
  ArrowRight,
  Wallet,
  ShoppingCart,
  CalendarDays,
  ShieldCheck
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { FamilyLogo } from "@/components/primitives";

const SLIDES = [
  {
    id: "finanzas",
    nav: "Finanzas",
    eyebrow: "Orden mensual sin planillas",
    title: "Tus cuentas y alacena, siempre en orden.",
    description:
      "Centralizá ingresos, gastos fijos, tarjetas con corte día 28 y emití tu Factura Mensual Familiar lista para guardar en PDF.",
    icon: Wallet,
    highlight: "Variable de Mercadería con cierre automático a Ahorros"
  },
  {
    id: "super",
    nav: "Alacena y Súper",
    eyebrow: "Pensado para usar en el celular",
    title: "De la alacena al carrito del súper en un toque.",
    description:
      "Semáforo de faltantes en tiempo real, descuentos táctiles en cocina y Modo Supermercado con control en vivo del presupuesto.",
    icon: ShoppingCart,
    highlight: "Actualización atómica de stock, precios y gastos"
  },
  {
    id: "calendario",
    nav: "Tarjetas y Agenda",
    eyebrow: "Todo el hogar sincronizado",
    title: "Cuotas, vencimientos y fechas especiales a la vista.",
    description:
      "Registrá compras en cuotas con o sin interés y organizá cumpleaños, vencimientos y recordatorios familiares en un solo calendario.",
    icon: CalendarDays,
    highlight: "App móvil instalable (PWA) para toda la familia"
  }
] as const;

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/";

  const emailRef = React.useRef<HTMLInputElement | null>(null);
  const [activeSlide, setActiveSlide] = React.useState(0);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % SLIDES.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, []);

  function focusLogin() {
    emailRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => emailRef.current?.focus(), 200);
  }

  async function submitLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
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
  const SlideIcon = slide.icon;

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0c1110] text-stone-100 flex flex-col justify-between selection:bg-emerald-500/30">
      {/* CAPA DE FONDO: HACES DIAGONALES SUTILES + ANILLO LUMINOSO AMBIENTAL */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        {/* Haces diagonales suaves (estilo ref 1) */}
        <div
          className="absolute -inset-[25%] opacity-40"
          style={{
            backgroundImage:
              "repeating-linear-gradient(122deg, transparent 0px, transparent 120px, rgba(255,255,255,0.035) 121px, rgba(45,106,87,0.09) 140px, transparent 190px)"
          }}
        />
        <div className="absolute -top-40 left-[12%] h-[140%] w-px rotate-[28deg] bg-gradient-to-b from-transparent via-white/25 to-transparent blur-[1px]" />
        <div className="absolute -top-40 left-[34%] h-[140%] w-px rotate-[28deg] bg-gradient-to-b from-transparent via-emerald-300/20 to-transparent blur-[2px]" />

        {/* Anillo luminoso 3D suave a la derecha (estilo ref 2, paleta Familia Manca) */}
        <div className="absolute -right-28 top-1/2 -translate-y-1/2 h-[540px] w-[540px] sm:h-[680px] sm:w-[680px] rounded-full bg-gradient-to-tr from-[#2d6a57]/35 via-[#4ea88a]/15 to-[#c2653c]/25 blur-3xl opacity-80" />
        <div className="absolute -right-24 top-1/2 -translate-y-1/2 h-[420px] w-[420px] sm:h-[540px] sm:w-[540px] rounded-full border-[22px] border-emerald-200/[0.08] shadow-[0_0_90px_rgba(78,168,138,0.22),inset_0_0_70px_rgba(194,101,60,0.12)]" />
        <div className="absolute right-6 top-1/2 -translate-y-1/2 h-[220px] w-[220px] sm:h-[290px] sm:w-[290px] rounded-full border border-white/15" />
      </div>

      {/* BARRA SUPERIOR MINIMALISTA */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 pt-6 pb-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <FamilyLogo size={38} />
          <div>
            <p className="text-sm font-extrabold tracking-tight text-white leading-none">
              Familia Manca
            </p>
            <p className="text-[11px] text-stone-400 mt-1">
              SIGFAF · Gestión del Hogar
            </p>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-stone-300">
          {SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveSlide(idx)}
              className={`pb-1 transition-colors border-b-2 ${
                activeSlide === idx
                  ? "text-white border-emerald-400"
                  : "border-transparent text-stone-400 hover:text-stone-200"
              }`}
            >
              {s.nav}
            </button>
          ))}
        </nav>

        <button
          type="button"
          onClick={focusLogin}
          className="rounded-full border border-white/25 bg-white/5 hover:bg-white/15 px-4 py-1.5 text-xs font-bold text-white transition-colors"
        >
          Iniciar sesión
        </button>
      </header>

      {/* CUERPO CENTRAL: HERO EDITORIAL + TARJETA DE ACCESO GLASS */}
      <main className="relative z-10 flex-1 flex items-center w-full max-w-6xl mx-auto px-5 sm:px-8 py-8 lg:py-12">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* COLUMNA IZQUIERDA: HERO MODERNO */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-300">
              <SlideIcon className="h-3.5 w-3.5" />
              <span>{slide.eyebrow}</span>
            </div>

            <div className="space-y-4">
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.08]">
                {slide.title}
              </h1>
              <p className="text-sm sm:text-base text-stone-300 max-w-xl leading-relaxed">
                {slide.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={focusLogin}
                className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-white/5 hover:bg-white hover:text-[#0c1110] px-6 py-2.5 text-xs sm:text-sm font-bold tracking-wide text-white transition-all"
              >
                COMENZAR AHORA
                <ArrowRight className="h-4 w-4" />
              </button>
              <span className="text-xs text-stone-400">{slide.highlight}</span>
            </div>

            {/* Indicador de 3 puntos interactivo (estilo ref 1) */}
            <div className="flex items-center gap-2.5 pt-2" role="tablist" aria-label="Características">
              {SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={activeSlide === idx}
                  aria-label={s.nav}
                  onClick={() => setActiveSlide(idx)}
                  className={`h-2.5 rounded-full transition-all ${
                    activeSlide === idx
                      ? "w-8 bg-white"
                      : "w-2.5 bg-white/30 hover:bg-white/60"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* COLUMNA DERECHA: TARJETA GLASS DE INICIO DE SESIÓN */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-white/15 bg-white/[0.06] backdrop-blur-2xl p-6 sm:p-8 shadow-[0_24px_80px_rgba(0,0,0,0.55)] space-y-6">
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-widest text-emerald-300">
                  Acceso Familiar
                </p>
                <h2 className="text-xl font-extrabold text-white">
                  Ingresá a tu hogar
                </h2>
                <p className="text-xs text-stone-400">
                  Usá tu correo y contraseña para abrir el tablero.
                </p>
              </div>

              <form onSubmit={submitLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="login-email" className="text-stone-200 text-xs">
                    Correo electrónico
                  </Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                    <Input
                      ref={emailRef}
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="tu@correo.com"
                      className="pl-10 h-11 rounded-xl border-white/15 bg-black/35 text-white placeholder:text-stone-500 focus-visible:ring-emerald-400"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="login-password" className="text-stone-200 text-xs">
                    Contraseña
                  </Label>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                    <Input
                      id="login-password"
                      type="password"
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="pl-10 h-11 rounded-xl border-white/15 bg-black/35 text-white placeholder:text-stone-500 focus-visible:ring-emerald-400"
                    />
                  </div>
                </div>

                {error ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-red-400/35 bg-red-500/15 px-3 py-2.5 text-xs font-medium text-red-200"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                ) : null}

                <Button
                  type="submit"
                  size="lg"
                  className="w-full h-11 rounded-xl font-bold bg-[#2d6a57] hover:bg-[#378069] text-white shadow-lg shadow-emerald-950/50"
                  disabled={loading}
                >
                  <LogIn className="h-4 w-4" />
                  {loading ? "Ingresando..." : "Entrar a casa"}
                </Button>
              </form>

              <div className="flex items-center gap-2 border-t border-white/10 pt-4 text-[11px] text-stone-400">
                <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>Sesión privada protegida con cookies HttpOnly · PC y Móvil PWA</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* PIE SUTIL */}
      <footer className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 pb-6 pt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-500">
        <span>SIGFAF v1.0 · Familia Manca</span>
        <span>Gestión Financiera y Alimentaria Familiar</span>
      </footer>
    </div>
  );
}
