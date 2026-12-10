"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  ArrowLeft,
  ArrowDown,
  Play,
  Square,
  Volume2,
  VolumeX,
  Smartphone,
  ShieldCheck,
  AlertCircle,
  X,
  Menu,
  Plus,
  Minus,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Mail,
  KeyRound,
  Sparkles,
  Check
} from "lucide-react";
import { FamilyLogo } from "@/components/primitives";
import { SpatialHeroCanvas } from "@/components/spatial-hero-canvas";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const HERO_SCENES = [
  "/images/scenes/scene-01.jpg",
  "/images/scenes/scene-02.jpg",
  "/images/scenes/scene-03.jpg",
  "/images/scenes/scene-04.jpg",
  "/images/scenes/scene-05.jpg"
] as const;

const NAV_SECTIONS = [
  { id: "recorrido", num: "01", label: "Recorrido" },
  { id: "manifiesto", num: "02", label: "Manifiesto" },
  { id: "simulador", num: "03", label: "Simulador" },
  { id: "arquitectura", num: "04", label: "Ingeniería" },
  { id: "preguntas", num: "05", label: "Preguntas" }
] as const;

const STOP_LABELS = [
  "El Umbral",
  "La Alacena",
  "El Mercado",
  "Corte Día 28",
  "Tu Santuario"
] as const;

type DemoSkinId = "esmeralda" | "nordica" | "terracota" | "pergamino";

interface DemoSkin {
  id: DemoSkinId;
  name: string;
  swatch: string;
  accentSwatch: string;
  heroWash: string;
  stageBg: string;
  stageCard: string;
  stageBorder: string;
  stageText: string;
  stageMuted: string;
  accentHex: string;
  warmHex: string;
  light: boolean;
}

const DEMO_SKINS: readonly DemoSkin[] = [
  {
    id: "esmeralda",
    name: "Bóveda Esmeralda",
    swatch: "#1E9E76",
    accentSwatch: "#DFB162",
    heroWash: "rgba(12, 42, 33, 0.24)",
    stageBg: "#0A1512",
    stageCard: "#101D1A",
    stageBorder: "rgba(241, 245, 242, 0.11)",
    stageText: "#F1F5F2",
    stageMuted: "#9FB4AC",
    accentHex: "#1E9E76",
    warmHex: "#DFB162",
    light: false
  },
  {
    id: "nordica",
    name: "Costa Nórdica",
    swatch: "#E0B063",
    accentSwatch: "#5F949B",
    heroWash: "rgba(14, 34, 42, 0.28)",
    stageBg: "#0D1518",
    stageCard: "#152126",
    stageBorder: "rgba(244, 245, 242, 0.12)",
    stageText: "#F4F5F2",
    stageMuted: "#97ABB0",
    accentHex: "#E0B063",
    warmHex: "#5F949B",
    light: false
  },
  {
    id: "terracota",
    name: "Tierra y Cobre",
    swatch: "#D86928",
    accentSwatch: "#E5A962",
    heroWash: "rgba(56, 26, 12, 0.26)",
    stageBg: "#120E0B",
    stageCard: "#1B1510",
    stageBorder: "rgba(244, 239, 230, 0.12)",
    stageText: "#F4EFE6",
    stageMuted: "#B0A496",
    accentHex: "#D86928",
    warmHex: "#E5A962",
    light: false
  },
  {
    id: "pergamino",
    name: "Pergamino Claro",
    swatch: "#2F6450",
    accentSwatch: "#B97C2B",
    heroWash: "rgba(223, 177, 98, 0.14)",
    stageBg: "#F7F3EA",
    stageCard: "#FFFFFF",
    stageBorder: "rgba(41, 33, 26, 0.12)",
    stageText: "#231D17",
    stageMuted: "#6A5E52",
    accentHex: "#2F6450",
    warmHex: "#B97C2B",
    light: true
  }
];

const MANIFESTO_WORDS: ReadonlyArray<{ text: string; warm?: boolean }> = [
  { text: "Un" },
  { text: "hogar" },
  { text: "merece" },
  { text: "el" },
  { text: "mismo" },
  { text: "orden" },
  { text: "y" },
  { text: "calma,", warm: true },
  { text: "que" },
  { text: "una" },
  { text: "mesa" },
  { text: "bien" },
  { text: "servida." },
  { text: "Cada" },
  { text: "ingreso," },
  { text: "cada" },
  { text: "unidad" },
  { text: "de" },
  { text: "la" },
  { text: "alacena,", warm: true },
  { text: "cada" },
  { text: "cuota" },
  { text: "controlada" },
  { text: "al" },
  { text: "centavo,", warm: true },
  { text: "se" },
  { text: "transforma" },
  { text: "en" },
  { text: "ahorro", warm: true },
  { text: "real" },
  { text: "y" },
  { text: "tiempo" },
  { text: "libre" },
  { text: "para" },
  { text: "tu" },
  { text: "familia.", warm: true }
];

interface SimItem {
  id: string;
  nombre: string;
  codigo: string;
  categoria: string;
  image: string;
  stock: number;
  minimo: number;
  precio: number;
  enCarrito: number;
}

const INITIAL_SIM_ITEMS: SimItem[] = [
  {
    id: "sim-1",
    nombre: "Leche Entera 1L",
    codigo: "LAC-001",
    categoria: "Lácteos y Frescos",
    image: "/images/mercaderia/lacteos.jpg",
    stock: 2,
    minimo: 4,
    precio: 1650,
    enCarrito: 6
  },
  {
    id: "sim-2",
    nombre: "Yerba Mate Suave 1 kg",
    codigo: "NOP-004",
    categoria: "No perecederos",
    image: "/images/mercaderia/no-perecederos.jpg",
    stock: 1,
    minimo: 2,
    precio: 4200,
    enCarrito: 2
  },
  {
    id: "sim-3",
    nombre: "Harina Común 000",
    codigo: "NOP-001",
    categoria: "No perecederos",
    image: "/images/mercaderia/bebidas-panaderia.jpg",
    stock: 2,
    minimo: 2,
    precio: 1150,
    enCarrito: 4
  },
  {
    id: "sim-4",
    nombre: "Verduras Frescas de Estación",
    codigo: "FRU-002",
    categoria: "Frutas y Verduras",
    image: "/images/mercaderia/frutas-verduras.jpg",
    stock: 0,
    minimo: 1,
    precio: 14800,
    enCarrito: 1
  }
];

const SIM_BUDGET = 65000;

const ARCH_CARDS = [
  {
    num: "01",
    eyebrow: "FINANZAS Y CORTE DÍA 28",
    title: "Factura Mensual y Tarjetas sin sorpresas",
    description:
      "Ingresos, gastos fijos recurrentes, consumos en cuotas con o sin interés y cierre automático el día 28 de cada mes. Emití la factura familiar lista para guardar en PDF A4.",
    image: "/images/scenes/scene-04.jpg",
    alt: "Escritorio nocturno de administración financiera familiar"
  },
  {
    num: "02",
    eyebrow: "ALACENA POR UNIDADES",
    title: "Semáforo de faltantes al instante",
    description:
      "Descontá o sumá unidades en 0 ms desde la cocina con botones táctiles directos. El semáforo marca en rojo lo que baja del mínimo sin alterar tus finanzas del mes.",
    image: "/images/scenes/scene-02.jpg",
    alt: "Alacena oscura organizada con frascos iluminados"
  },
  {
    num: "03",
    eyebrow: "MODO SUPERMERCADO PWA",
    title: "Carrito en vivo y pase directo a Ahorro",
    description:
      "Pensado para usar con una mano en la góndola. Compará precios contra tu Variable de Mercadería y, al cerrar el mes, el sobrante viaja solo al Fondo de Ahorros.",
    image: "/images/scenes/scene-03.jpg",
    alt: "Canasta de mercadería fresca sobre mesada de piedra oscura"
  }
] as const;

const FAQ_ITEMS = [
  {
    q: "¿Cómo funciona la regla de corte el Día 28 en tarjetas de crédito?",
    a: "Todas las compras registradas hasta el día 28 inclusive (hora de Argentina) ingresan su Cuota 1 en el resumen del período actual. A partir del día 29, SIGFAF proyecta automáticamente la primera cuota en el mes siguiente, tanto para cuotas sin interés como financiadas con recargo."
  },
  {
    q: "¿Qué ocurre con la plata que sobra de la Variable de Mercadería?",
    a: "La Variable de Mercadería funciona como un sobre presupuestario aislado exclusivamente para el supermercado. Si al cerrar el período gastaste menos del tope definido, el saldo disponible se transfiere con un clic al Fondo de Ahorros Familiar dejando registro contable."
  },
  {
    q: "¿Quiénes pueden ver los sueldos, tarjetas y facturas del hogar?",
    a: "SIGFAF cuenta con tres roles reales: Administrador (control total, emisión de facturas y gestión familiar), Co-gestor (finanzas, tarjetas, alacena y súper) e Integrante, que accede únicamente a la alacena, el Modo Súper y el calendario familiar sin ver salarios ni resúmenes."
  },
  {
    q: "¿Necesito bajar algo de una tienda para usarla rápido en el celular?",
    a: "No. Es una aplicación PWA instalable directo desde Chrome en Android o Safari en iPhone. Incluye precarga inteligente de pantallas, botones táctiles optimistas de 0 ms y caché local para que responda como una app nativa incluso con señal baja en el supermercado."
  }
] as const;

function formatArsCompact(value: number): string {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0
  }).format(value);
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/";
  const openOnLoad = searchParams.get("entrar") === "1";

  // Estado del portal de login
  const [loginOpen, setLoginOpen] = React.useState(openOnLoad);
  const [mobileDrawerOpen, setMobileDrawerOpen] = React.useState(false);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const emailRef = React.useRef<HTMLInputElement | null>(null);

  // Estado PWA
  const [installTip, setInstallTip] = React.useState(false);
  const [deferredPrompt, setDeferredPrompt] =
    React.useState<BeforeInstallPromptEvent | null>(null);

  // Estado espacial del Hero 5-Stop + Scroll-Spy + Manifiesto
  const heroTrackRef = React.useRef<HTMLElement | null>(null);
  const manifestoRef = React.useRef<HTMLElement | null>(null);
  const progressRef = React.useRef<number>(0);
  const [currentStop, setCurrentStop] = React.useState(0);
  const [continuousIndex, setContinuousIndex] = React.useState(0);
  const [activeSection, setActiveSection] = React.useState<string>("recorrido");
  const [litWords, setLitWords] = React.useState(6);

  // Modo Película (auto-scroll cinematográfico)
  const [moviePlaying, setMoviePlaying] = React.useState(false);
  const movieRafRef = React.useRef<number | null>(null);

  // Audio Ambiental ("• Sala" — ruido marrón cálido filtrado a 340 Hz)
  const [soundOn, setSoundOn] = React.useState(false);
  const audioCtxRef = React.useRef<AudioContext | null>(null);
  const gainNodeRef = React.useRef<GainNode | null>(null);

  // Simulador interactivo sincronizado con Stop 03
  const [skinId, setSkinId] = React.useState<DemoSkinId>("esmeralda");
  const [opticalFocus, setOpticalFocus] = React.useState(true);
  const [focusedIdx, setFocusedIdx] = React.useState(0);
  const [simItems, setSimItems] = React.useState<SimItem[]>(INITIAL_SIM_ITEMS);

  // FAQ Acordeón (primera abierta por defecto)
  const [openFaq, setOpenFaq] = React.useState<number | null>(0);

  const activeSkin =
    DEMO_SKINS.find((s) => s.id === skinId) ?? DEMO_SKINS[0];

  // Capturar evento PWA
  React.useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  // Lock de scroll + foco en email al abrir modal de acceso
  React.useEffect(() => {
    if (!loginOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = window.setTimeout(() => emailRef.current?.focus(), 140);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLoginOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [loginOpen]);

  // Limpiar audio ambiental y Modo Película al desmontar
  React.useEffect(() => {
    return () => {
      if (movieRafRef.current) window.cancelAnimationFrame(movieRafRef.current);
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  // Motor principal de Scroll (Hero 5-Stop + Manifiesto palabra por palabra + Scroll-Spy)
  React.useEffect(() => {
    let ticking = false;
    let lastQuantizedIdx = -1;
    let lastStop = -1;
    let lastLit = -1;
    let lastSec = "";

    const update = () => {
      ticking = false;
      const vh = window.innerHeight || 800;

      // 1. Progreso del Hero espacial (310vh)
      const track = heroTrackRef.current;
      if (track) {
        const rect = track.getBoundingClientRect();
        const scrollable = Math.max(1, track.offsetHeight - vh);
        const raw = Math.max(0, Math.min(1, -rect.top / scrollable));
        progressRef.current = raw;

        const cont = raw * (HERO_SCENES.length - 1);
        const stop = Math.min(
          HERO_SCENES.length - 1,
          Math.max(0, Math.round(cont))
        );
        if (stop !== lastStop) {
          lastStop = stop;
          setCurrentStop(stop);
        }
        // Cuantizado suave para el fallback móvil sin saturar re-renders
        const q = Math.round(cont * 25) / 25;
        if (q !== lastQuantizedIdx && rect.bottom > 0) {
          lastQuantizedIdx = q;
          setContinuousIndex(q);
        }
      }

      // 2. Iluminación progresiva palabra por palabra del Manifiesto
      const man = manifestoRef.current;
      if (man) {
        const r = man.getBoundingClientRect();
        const start = vh * 0.86;
        const end = vh * 0.16;
        const prog = Math.max(0, Math.min(1, (start - r.top) / Math.max(1, start - end + r.height * 0.35)));
        const count = Math.round(prog * MANIFESTO_WORDS.length);
        if (count !== lastLit) {
          lastLit = count;
          setLitWords(count);
        }
      }

      // 3. Scroll-Spy de secciones del Header flotante
      let detected = "recorrido";
      for (const sec of NAV_SECTIONS) {
        const el = document.getElementById(sec.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= vh * 0.42) {
          detected = sec.id;
        }
      }
      if (detected !== lastSec) {
        lastSec = detected;
        setActiveSection(detected);
      }
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Cancelar Modo Película si el usuario toca la rueda o desliza
  const stopMovie = React.useCallback(() => {
    if (movieRafRef.current) {
      window.cancelAnimationFrame(movieRafRef.current);
      movieRafRef.current = null;
    }
    setMoviePlaying(false);
  }, []);

  function toggleMovieMode() {
    if (moviePlaying) {
      stopMovie();
      return;
    }
    const track = heroTrackRef.current;
    if (!track) return;

    setMoviePlaying(true);
    const startY = window.scrollY;
    const targetY = Math.max(0, track.offsetTop + track.offsetHeight - window.innerHeight);
    const distance = targetY - startY;
    if (distance <= 20) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      setMoviePlaying(false);
      return;
    }

    const duration = Math.max(5500, Math.min(14000, (distance / 2200) * 11500));
    const startTime = performance.now();

    const cancelOnInput = () => {
      stopMovie();
      window.removeEventListener("wheel", cancelOnInput);
      window.removeEventListener("touchstart", cancelOnInput);
      window.removeEventListener("keydown", cancelOnInput);
    };

    window.addEventListener("wheel", cancelOnInput, { passive: true });
    window.addEventListener("touchstart", cancelOnInput, { passive: true });
    window.addEventListener("keydown", cancelOnInput);

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      // Curva suave sinusoidal de cámara
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      window.scrollTo(0, startY + distance * ease);
      if (t < 1) {
        movieRafRef.current = window.requestAnimationFrame(step);
      } else {
        cancelOnInput();
      }
    };
    movieRafRef.current = window.requestAnimationFrame(step);
  }

  function scrollToStop(index: number) {
    stopMovie();
    const track = heroTrackRef.current;
    if (!track) return;
    const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
    const target = track.offsetTop + (index / (HERO_SCENES.length - 1)) * scrollable;
    window.scrollTo({ top: target, behavior: "smooth" });
  }

  function scrollToSection(id: string) {
    stopMovie();
    setMobileDrawerOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function toggleAmbientSound() {
    if (soundOn) {
      if (gainNodeRef.current && audioCtxRef.current) {
        gainNodeRef.current.gain.setTargetAtTime(
          0.0001,
          audioCtxRef.current.currentTime,
          0.2
        );
      }
      setSoundOn(false);
      return;
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!audioCtxRef.current) {
        const ctx = new AudioCtx();
        const bufferSize = ctx.sampleRate * 3;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = buffer.getChannelData(0);
        let lastOut = 0.0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          output[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = output[i];
          output[i] *= 2.4;
        }
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 340;

        const gain = ctx.createGain();
        gain.gain.value = 0.0001;

        source.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        source.start();

        audioCtxRef.current = ctx;
        gainNodeRef.current = gain;
      }

      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        void ctx.resume();
      }
      if (gainNodeRef.current) {
        gainNodeRef.current.gain.setTargetAtTime(0.065, ctx.currentTime, 0.35);
      }
      setSoundOn(true);
    } catch {
      setSoundOn(false);
    }
  }

  async function handleInstall() {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      return;
    }
    setInstallTip((v) => !v);
  }

  function updateSimQty(id: string, delta: number) {
    setSimItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, enCarrito: Math.max(0, Math.min(20, item.enCarrito + delta)) }
          : item
      )
    );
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

  // Cálculos en vivo del Simulador
  const simSpent = simItems.reduce((acc, it) => acc + it.enCarrito * it.precio, 0);
  const simRemaining = SIM_BUDGET - simSpent;
  const simPct = Math.round((simSpent / SIM_BUDGET) * 100);
  const simBarColor =
    simPct > 100 ? "#E05252" : simPct >= 80 ? "#DFB162" : activeSkin.accentHex;

  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-[#07100E] text-[#F1F5F2] selection:bg-[#DFB162]/30 selection:text-[#F1F5F2]">
      {/* ====================================================================
          HEADER FLOTANTE DUAL-PILL (.arko-pill, estilo Biblioteca Personal)
          ==================================================================== */}
      <header className="fixed top-3.5 sm:top-5 inset-x-0 z-40 px-3.5 sm:px-6 pointer-events-none">
        {/* Escritorio: 2 píldoras flotantes separadas */}
        <div className="hidden md:flex items-center justify-between max-w-6xl mx-auto gap-3">
          {/* Píldora Izquierda: Marca + Scroll-Spy + CTA Mi Hogar */}
          <div className="pointer-events-auto arko-pill rounded-full pl-2.5 pr-2 py-1.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollToSection("recorrido")}
              className="flex items-center gap-2 pl-1 pr-2 group"
            >
              <FamilyLogo size={28} />
              <span className="font-editorial text-lg tracking-[0.06em] text-[#F1F5F2] group-hover:text-[#DFB162] transition-colors">
                SIGFAF
              </span>
            </button>

            <span className="h-4 w-px bg-white/15" />

            <nav aria-label="Secciones de portada" className="flex items-center gap-0.5">
              {NAV_SECTIONS.map((sec) => {
                const isActive = activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => scrollToSection(sec.id)}
                    className={`rounded-full px-3 py-1.5 text-[11px] font-medium tracking-wide transition-all ${
                      isActive
                        ? "bg-white/14 text-[#F1F5F2] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                        : "text-[#9FB4AC] hover:text-[#F1F5F2] hover:bg-white/[0.06]"
                    }`}
                  >
                    {sec.label}
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={() => setLoginOpen(true)}
              className="ml-1 rounded-full bg-[#1E9E76] hover:bg-[#24B487] text-white px-4 py-1.5 text-[11px] font-bold tracking-wide shadow-[0_8px_22px_-4px_rgba(30,158,118,0.6)] transition-all active:scale-95"
            >
              Mi Hogar
            </button>
          </div>

          {/* Píldora Derecha: App PWA + Audio • Sala + Ingresar */}
          <div className="pointer-events-auto arko-pill rounded-full px-2 py-1.5 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleInstall()}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium text-[#C7D6D0] hover:text-white hover:bg-white/[0.08] transition-colors active:scale-95"
              title="Instalar app móvil PWA"
            >
              <Smartphone className="h-3.5 w-3.5 text-[#DFB162]" />
              <span>App</span>
            </button>

            <button
              type="button"
              onClick={toggleAmbientSound}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors active:scale-95 ${
                soundOn
                  ? "bg-[#DFB162]/18 text-[#DFB162]"
                  : "text-[#9FB4AC] hover:text-white hover:bg-white/[0.08]"
              }`}
              title="Ambiente sonoro suave de sala"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  soundOn ? "bg-[#DFB162] animate-pulse" : "bg-[#9FB4AC]/60"
                }`}
              />
              {soundOn ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              <span>Sala</span>
            </button>

            <button
              type="button"
              onClick={() => setLoginOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] hover:bg-white/14 px-3.5 py-1.5 text-[11px] font-semibold text-[#F1F5F2] transition-all active:scale-95"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#1E9E76]" />
              <span>Ingresar</span>
            </button>
          </div>
        </div>

        {/* Móvil: Píldora compacta + acceso rápido */}
        <div className="flex md:hidden items-center justify-between arko-pill rounded-full pl-3 pr-2 h-12 pointer-events-auto">
          <button
            type="button"
            onClick={() => scrollToSection("recorrido")}
            className="flex items-center gap-2 min-w-0"
          >
            <FamilyLogo size={28} />
            <span className="font-editorial text-lg tracking-[0.06em] text-[#F1F5F2]">
              SIGFAF
            </span>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLoginOpen(true)}
              className="rounded-full bg-[#1E9E76] text-white px-3.5 h-8 text-[11px] font-bold tracking-wide active:scale-95"
            >
              Ingresar
            </button>
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Abrir menú"
              className="h-8 w-8 rounded-full border border-white/15 bg-white/[0.05] flex items-center justify-center text-[#F1F5F2] active:scale-90"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Aviso rápido de instalación PWA */}
        {installTip ? (
          <div className="pointer-events-auto max-w-xl mx-auto mt-2.5 rounded-2xl border border-[#DFB162]/35 bg-[#0D1A17]/95 px-4 py-2.5 text-xs text-[#E4ECE8] shadow-2xl flex items-center justify-between gap-3">
            <span>
              En <strong>Android (Chrome)</strong>: menú ⋮ →{" "}
              <em>Instalar aplicación</em>. En{" "}
              <strong>iPhone (Safari)</strong>: botón Compartir →{" "}
              <em>Agregar a inicio</em>.
            </span>
            <button
              type="button"
              onClick={() => setInstallTip(false)}
              className="text-[#9FB4AC] hover:text-white shrink-0"
              aria-label="Cerrar aviso"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : null}
      </header>

      {/* CAJÓN MÓVIL NUMERADO (01..05, estilo Biblioteca Personal) */}
      {mobileDrawerOpen ? (
        <div
          className="fixed inset-0 z-50 bg-[#07100E]/92 backdrop-blur-md p-6 flex flex-col justify-between md:hidden"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            className="space-y-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FamilyLogo size={32} />
                <div>
                  <div className="font-editorial text-xl leading-none">
                    SIGFAF
                  </div>
                  <div className="eyebrow-mono text-[#DFB162] mt-1">
                    Familia Manca
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Cerrar menú"
                className="h-10 w-10 rounded-full border border-white/15 bg-white/[0.06] flex items-center justify-center"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="divide-y divide-white/10">
              {NAV_SECTIONS.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => scrollToSection(sec.id)}
                  className="w-full py-4 flex items-center justify-between text-left group"
                >
                  <span className="flex items-baseline gap-4">
                    <span className="font-mono text-xs text-[#DFB162]">
                      {sec.num}
                    </span>
                    <span className="font-editorial text-3xl text-[#F1F5F2]">
                      {sec.label}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#9FB4AC]" />
                </button>
              ))}
            </nav>
          </div>

          <div
            className="space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setMobileDrawerOpen(false);
                  void handleInstall();
                }}
                className="h-11 rounded-full border border-white/15 bg-white/[0.05] text-xs font-semibold flex items-center justify-center gap-2"
              >
                <Smartphone className="h-4 w-4 text-[#DFB162]" /> App Celular
              </button>
              <button
                type="button"
                onClick={toggleAmbientSound}
                className="h-11 rounded-full border border-white/15 bg-white/[0.05] text-xs font-semibold flex items-center justify-center gap-2"
              >
                {soundOn ? (
                  <Volume2 className="h-4 w-4 text-[#DFB162]" />
                ) : (
                  <VolumeX className="h-4 w-4 text-[#9FB4AC]" />
                )}
                {soundOn ? "Sala Activa" : "Audio Sala"}
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileDrawerOpen(false);
                setLoginOpen(true);
              }}
              className="w-full h-12 rounded-full bg-[#1E9E76] text-white text-xs font-bold uppercase tracking-[0.16em]"
            >
              Iniciar Sesión en Mi Hogar
            </button>
          </div>
        </div>
      ) : null}

      {/* ====================================================================
          SECCIÓN 1: HERO ESPACIAL 5-STOP CON WEBGL DEPTH PARALLAX (310vh)
          ==================================================================== */}
      <section
        id="recorrido"
        ref={heroTrackRef}
        className="relative h-[310vh] w-full"
      >
        <div className="sticky top-0 h-[100svh] w-full overflow-hidden bg-[#07100E]">
          {/* Motor WebGL Depth-Map Parallax + Portal Wave (o CSS 60fps en móvil) */}
          <SpatialHeroCanvas
            scenes={HERO_SCENES}
            progressRef={progressRef}
            currentStop={currentStop}
            continuousIndex={continuousIndex}
          />

          {/* Tinte ambiental dinámico conectado a los skins de Stop 03 */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-colors duration-700"
            style={{ backgroundColor: activeSkin.heroWash }}
          />

          {/* Scrim editorial para lectura nítida */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#07100E]/88 via-[#07100E]/48 to-[#07100E]/18"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07100E] via-transparent to-[#07100E]/45"
          />

          {/* CONTENEDOR DE LAS 5 PARADAS ESPACIALES */}
          <div className="relative z-10 h-full max-w-6xl mx-auto px-5 sm:px-10 flex items-center">
            <div className="relative w-full max-w-2xl min-h-[340px] sm:min-h-[380px]">
              {/* STOP 01: EL UMBRAL DEL HOGAR */}
              <div
                className={`spatial-stop absolute inset-0 flex flex-col justify-center space-y-5 sm:space-y-6 ${
                  currentStop === 0 ? "is-current" : ""
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="h-px w-8 bg-[#DFB162]" />
                  <span className="eyebrow-mono text-[#DFB162]">
                    01 / 05 · EL UMBRAL DEL HOGAR
                  </span>
                </div>
                <h1 className="spatial-headline font-editorial text-[42px] sm:text-6xl lg:text-[72px] font-normal leading-[0.98] tracking-[-0.015em] text-[#F1F5F2]">
                  Donde las cuentas y la mesa cobran{" "}
                  <em className="italic text-[#DFB162]">calma</em>
                </h1>
                <p className="text-sm sm:text-base text-[#CAD7D2] max-w-lg leading-relaxed">
                  Un santuario privado para la Familia Manca: finanzas
                  mensuales, tarjetas con corte día 28, alacena viva y modo
                  supermercado a velocidad instantánea en PC y celular.
                </p>
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={toggleMovieMode}
                    className="inline-flex items-center gap-2 rounded-full bg-[#1E9E76] hover:bg-[#24B487] text-white h-11 px-5 text-xs font-bold uppercase tracking-[0.14em] shadow-[0_14px_32px_-6px_rgba(30,158,118,0.65)] transition-all active:scale-95"
                  >
                    {moviePlaying ? (
                      <>
                        <Square className="h-3.5 w-3.5 fill-current" /> Detener
                        Película
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5 fill-current" /> Modo
                        Película
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection("simulador")}
                    className="inline-flex items-center gap-2 rounded-full border border-white/22 bg-[#07100E]/55 hover:bg-white/12 text-[#F1F5F2] h-11 px-5 text-xs font-semibold tracking-wide transition-all active:scale-95"
                  >
                    Probar Simulador <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoginOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#DFB162]/40 bg-[#DFB162]/12 hover:bg-[#DFB162]/22 text-[#F4DDA8] h-11 px-5 text-xs font-semibold tracking-wide transition-all active:scale-95"
                  >
                    Ingresar <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* STOP 02: LA ALACENA ORDENADA */}
              <div
                className={`spatial-stop absolute inset-0 flex flex-col justify-center space-y-5 sm:space-y-6 ${
                  currentStop === 1 ? "is-current" : ""
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="h-px w-8 bg-[#DFB162]" />
                  <span className="eyebrow-mono text-[#DFB162]">
                    02 / 05 · LA ALACENA ORDENADA
                  </span>
                </div>
                <h2 className="spatial-headline font-editorial text-[38px] sm:text-6xl font-normal leading-[1.02] text-[#F1F5F2]">
                  Sabés qué falta comprar{" "}
                  <em className="italic text-[#DFB162]">antes</em> de abrir la
                  heladera
                </h2>
                <p className="text-sm sm:text-base text-[#CAD7D2] max-w-lg leading-relaxed">
                  Registrá consumos y reposiciones con botones directos{" "}
                  <strong className="text-white">−</strong> y{" "}
                  <strong className="text-white">+</strong> desde la cocina. El
                  semáforo avisa en rojo qué reponer sin alterar el balance.
                </p>
                <div className="grid grid-cols-3 gap-3 max-w-md pt-2">
                  {[
                    { val: "0.0 s", label: "Toque optimista" },
                    { val: "3 Niveles", label: "Semáforo vivo" },
                    { val: "100 %", label: "Stock auditable" }
                  ].map((st) => (
                    <div
                      key={st.label}
                      className="rounded-2xl border border-white/12 bg-[#0A1613]/75 px-3.5 py-3"
                    >
                      <div className="font-editorial text-2xl sm:text-3xl text-[#DFB162] leading-none">
                        {st.val}
                      </div>
                      <div className="text-[11px] text-[#9FB4AC] mt-1.5">
                        {st.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* STOP 03: EL MERCADO Y LA MERCADERÍA + 4 LIVE SKINS */}
              <div
                className={`spatial-stop absolute inset-0 flex flex-col justify-center space-y-5 sm:space-y-6 ${
                  currentStop === 2 ? "is-current" : ""
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="h-px w-8 bg-[#DFB162]" />
                  <span className="eyebrow-mono text-[#DFB162]">
                    03 / 05 · EL MERCADO Y LA MERCADERÍA
                  </span>
                </div>
                <h2 className="spatial-headline font-editorial text-[38px] sm:text-6xl font-normal leading-[1.02] text-[#F1F5F2]">
                  Controlás el carrito al{" "}
                  <em className="italic text-[#DFB162]">centavo</em> en tiempo
                  real
                </h2>
                <p className="text-sm sm:text-base text-[#CAD7D2] max-w-lg leading-relaxed">
                  Presupuesto aislado para el súper, barra cromática instantánea
                  y pase automático del sobrante a tu Fondo de Ahorros. Elegí la
                  atmósfera que prefieras para tu hogar:
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {DEMO_SKINS.map((sk) => {
                    const active = sk.id === skinId;
                    return (
                      <button
                        key={sk.id}
                        type="button"
                        onClick={() => setSkinId(sk.id)}
                        className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold border transition-all active:scale-95 ${
                          active
                            ? "bg-[#F1F5F2] text-[#07100E] border-white shadow-lg"
                            : "bg-[#0A1613]/75 text-[#D8E3DF] border-white/15 hover:border-white/35"
                        }`}
                      >
                        <span
                          className="h-3 w-3 rounded-full border border-black/20"
                          style={{ backgroundColor: sk.swatch }}
                        />
                        <span>{sk.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* STOP 04: EL RESUMEN Y CORTE DÍA 28 */}
              <div
                className={`spatial-stop absolute inset-0 flex flex-col justify-center space-y-5 sm:space-y-6 ${
                  currentStop === 3 ? "is-current" : ""
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="h-px w-8 bg-[#DFB162]" />
                  <span className="eyebrow-mono text-[#DFB162]">
                    04 / 05 · RESUMEN Y CORTE DÍA 28
                  </span>
                </div>
                <h2 className="spatial-headline font-editorial text-[38px] sm:text-6xl font-normal leading-[1.02] text-[#F1F5F2]">
                  Cuotas con o sin interés, proyectadas{" "}
                  <em className="italic text-[#DFB162]">sin sorpresas</em>
                </h2>
                <p className="text-sm sm:text-base text-[#CAD7D2] max-w-lg leading-relaxed">
                  Cargá tus compras con tarjeta desde Tarjetas o Gastos Varios.
                  Hasta el día 28 ingresan en este mes; desde el 29 pasan solas
                  al siguiente y cerrás con Factura Mensual en PDF A4.
                </p>
                <div className="grid grid-cols-2 gap-3 max-w-sm pt-2">
                  <div className="rounded-2xl border border-white/12 bg-[#0A1613]/75 px-4 py-3.5">
                    <div className="font-editorial text-3xl text-[#1E9E76] leading-none">
                      Día 28
                    </div>
                    <div className="text-[11px] text-[#9FB4AC] mt-1.5">
                      Corte automático hora AR
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/12 bg-[#0A1613]/75 px-4 py-3.5">
                    <div className="font-editorial text-3xl text-[#DFB162] leading-none">
                      PDF A4
                    </div>
                    <div className="text-[11px] text-[#9FB4AC] mt-1.5">
                      Factura familiar imprimible
                    </div>
                  </div>
                </div>
              </div>

              {/* STOP 05: EL SANTUARIO FAMILIAR */}
              <div
                className={`spatial-stop absolute inset-0 flex flex-col justify-center space-y-5 sm:space-y-6 ${
                  currentStop === 4 ? "is-current" : ""
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="h-px w-8 bg-[#DFB162]" />
                  <span className="eyebrow-mono text-[#DFB162]">
                    05 / 05 · EL SANTUARIO FAMILIAR
                  </span>
                </div>
                <h2 className="spatial-headline font-editorial text-[40px] sm:text-6xl font-normal leading-[1.01] text-[#F1F5F2]">
                  La economía de tu casa,{" "}
                  <em className="italic text-[#DFB162]">lista para habitarse</em>
                </h2>
                <p className="text-sm sm:text-base text-[#CAD7D2] max-w-lg leading-relaxed">
                  Sin planillas rotas ni aplicaciones lentas. Entrá con tu
                  cuenta familiar o instalala en la pantalla de tu teléfono en
                  dos toques.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setLoginOpen(true)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#1E9E76] hover:bg-[#24B487] text-white h-12 px-7 text-xs font-bold uppercase tracking-[0.16em] shadow-[0_16px_34px_-6px_rgba(30,158,118,0.65)] transition-all active:scale-95"
                  >
                    Iniciar Sesión <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleInstall()}
                    className="inline-flex items-center gap-2 rounded-full bg-[#F1F5F2] hover:bg-white text-[#07100E] h-12 px-6 text-xs font-bold uppercase tracking-[0.14em] transition-all active:scale-95"
                  >
                    <Smartphone className="h-4 w-4" /> Instalar en Celular
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* RIEL DERECHO DE 5 PUNTOS + ETIQUETA + SALTO AL SIMULADOR (Desktop) */}
          <div className="hidden md:flex flex-col items-end gap-4 absolute right-6 lg:right-10 top-1/2 -translate-y-1/2 z-20">
            <div className="flex flex-col items-end gap-2.5">
              {STOP_LABELS.map((label, idx) => {
                const active = idx === currentStop;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => scrollToStop(idx)}
                    className="group flex items-center gap-3 py-1"
                    aria-label={`Ir a parada ${idx + 1}: ${label}`}
                  >
                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.16em] transition-all ${
                        active
                          ? "bg-[#0B1614]/90 border border-white/15 text-[#F1F5F2] opacity-100 translate-x-0"
                          : "text-[#9FB4AC] opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0"
                      }`}
                    >
                      0{idx + 1} · {label}
                    </span>
                    <span
                      className={`block rounded-full transition-all duration-300 ${
                        active
                          ? "h-6 w-2 bg-[#1E9E76] shadow-[0_0_16px_rgba(30,158,118,0.9)]"
                          : "h-2 w-2 bg-white/35 group-hover:bg-white/75"
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => scrollToSection("simulador")}
              className="mt-2 rounded-full border border-white/15 bg-[#0B1614]/75 hover:bg-[#0B1614] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#DFB162] transition-colors"
            >
              Simulador ↓
            </button>
          </div>

          {/* BARRA INFERIOR DE ESCENA (Indicador móvil + Scroll cue) */}
          <div className="absolute bottom-5 inset-x-0 z-20 px-5 sm:px-10">
            <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-[#9FB4AC]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#1E9E76]" />
                <span>
                  {moviePlaying
                    ? "Recorrido automático · tocá para pausar"
                    : currentStop === 0
                      ? "Deslizá para recorrer el hogar"
                      : STOP_LABELS[currentStop]}
                </span>
              </div>

              {/* Controles rápidos táctiles en móvil para saltar entre las 5 escenas */}
              <div className="flex md:hidden items-center gap-1.5 rounded-full border border-white/15 bg-[#0B1614]/85 px-2 py-1">
                <button
                  type="button"
                  onClick={() => scrollToStop(Math.max(0, currentStop - 1))}
                  disabled={currentStop === 0}
                  aria-label="Escena anterior"
                  className="h-7 w-7 rounded-full flex items-center justify-center text-[#D8E3DF] disabled:opacity-35 active:scale-90"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="font-mono text-[11px] text-[#F1F5F2] px-1">
                  0{currentStop + 1} / 05
                </span>
                <button
                  type="button"
                  onClick={() =>
                    scrollToStop(
                      Math.min(HERO_SCENES.length - 1, currentStop + 1)
                    )
                  }
                  disabled={currentStop === HERO_SCENES.length - 1}
                  aria-label="Escena siguiente"
                  className="h-7 w-7 rounded-full flex items-center justify-center text-[#D8E3DF] disabled:opacity-35 active:scale-90"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECCIÓN 2: MANIFIESTO ILUMINADO PALABRA POR PALABRA AL HACER SCROLL
          ==================================================================== */}
      <section
        id="manifiesto"
        ref={manifestoRef}
        className="relative py-28 sm:py-36 px-5 sm:px-8 overflow-hidden"
      >
        {/* Anillos concéntricos arquitectónicos 680x680 */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[540px] sm:w-[680px] h-[540px] sm:h-[680px] opacity-65"
          viewBox="0 0 680 680"
          fill="none"
        >
          <circle
            cx="340"
            cy="340"
            r="320"
            stroke="rgba(241,245,242,0.06)"
            strokeWidth="1"
          />
          <circle
            cx="340"
            cy="340"
            r="240"
            stroke="rgba(223,177,98,0.12)"
            strokeWidth="1"
          />
          <circle
            cx="340"
            cy="340"
            r="160"
            stroke="rgba(30,158,118,0.16)"
            strokeWidth="1"
          />
        </svg>

        <div className="relative z-10 max-w-4xl mx-auto text-center space-y-8">
          <p className="eyebrow-mono text-[#DFB162]">
            02 · EL MANIFIESTO DEL HOGAR
          </p>

          <p className="font-editorial text-[30px] sm:text-[44px] lg:text-[52px] leading-[1.18] tracking-[-0.01em] font-normal">
            {MANIFESTO_WORDS.map((w, i) => (
              <span
                key={`${w.text}-${i}`}
                className={`manifesto-word ${i < litWords ? "is-lit" : ""} ${
                  w.warm ? "is-warm" : ""
                }`}
              >
                {w.text}
              </span>
            ))}
          </p>

          <div className="pt-4 flex items-center justify-center gap-4 text-xs text-[#9FB4AC]">
            <span className="h-px w-10 bg-white/15" />
            <span>Diseñado a medida para la Familia Manca · PC & Móvil PWA</span>
            <span className="h-px w-10 bg-white/15" />
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECCIÓN 3: SIMULADOR INTERACTIVO EN VIVO + FOCO ÓPTICO + 4 SKINS
          ==================================================================== */}
      <section
        id="simulador"
        className="relative py-20 sm:py-28 px-5 sm:px-8 border-t border-white/[0.06]"
      >
        <div className="max-w-5xl mx-auto space-y-8">
          {/* Cabecera del Simulador */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div className="space-y-3">
              <p className="eyebrow-mono text-[#1E9E76]">
                03 · LA MESA DE CONTROL EN VIVO
              </p>
              <h2 className="font-editorial text-4xl sm:text-5xl font-normal text-[#F1F5F2] leading-[1.05]">
                Probá la velocidad{" "}
                <em className="italic text-[#DFB162]">antes</em> de entrar
              </h2>
              <p className="text-sm text-[#9FB4AC] max-w-xl">
                Tocá cualquier fila para enfocarla y sumá o restá unidades del
                carrito: el presupuesto de Mercadería y el pase a Ahorros se
                recalculan al instante.
              </p>
            </div>

            {/* Selector de Skins + Foco Óptico */}
            <div className="flex flex-wrap items-center gap-2">
              {DEMO_SKINS.map((sk) => {
                const active = sk.id === skinId;
                return (
                  <button
                    key={sk.id}
                    type="button"
                    onClick={() => setSkinId(sk.id)}
                    title={sk.name}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold border transition-all active:scale-95 ${
                      active
                        ? "border-white bg-white/14 text-white"
                        : "border-white/12 bg-white/[0.03] text-[#9FB4AC] hover:text-white"
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: sk.swatch }}
                    />
                    <span className="hidden sm:inline">{sk.name}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setOpticalFocus((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-semibold border transition-all active:scale-95 ${
                  opticalFocus
                    ? "border-[#DFB162]/50 bg-[#DFB162]/15 text-[#DFB162]"
                    : "border-white/12 bg-white/[0.03] text-[#9FB4AC]"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Foco Óptico: {opticalFocus ? "ON" : "OFF"}</span>
              </button>
            </div>
          </div>

          {/* ESCENARIO INTERACTIVO DE MERCADERÍA */}
          <div
            className="rounded-3xl p-5 sm:p-8 border transition-colors duration-500 shadow-[0_30px_80px_-24px_rgba(0,0,0,0.75)] space-y-6"
            style={{
              backgroundColor: activeSkin.stageBg,
              borderColor: activeSkin.stageBorder,
              color: activeSkin.stageText
            }}
          >
            {/* Cabecera del Presupuesto de Mercadería */}
            <div
              className="rounded-2xl p-4 sm:p-5 border space-y-3"
              style={{
                backgroundColor: activeSkin.stageCard,
                borderColor: activeSkin.stageBorder
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div
                    className="eyebrow-mono"
                    style={{ color: activeSkin.stageMuted }}
                  >
                    VARIABLE DE MERCADERÍA · SIMULACIÓN EN VIVO
                  </div>
                  <div className="flex items-baseline gap-3 mt-1">
                    <span className="font-editorial text-3xl sm:text-4xl leading-none">
                      {formatArsCompact(Math.max(0, simRemaining))}
                    </span>
                    <span
                      className="text-xs font-medium"
                      style={{
                        color:
                          simRemaining < 0 ? "#E05252" : activeSkin.accentHex
                      }}
                    >
                      {simRemaining < 0
                        ? `Excedido por ${formatArsCompact(Math.abs(simRemaining))}`
                        : "disponible para pasar a Ahorros"}
                    </span>
                  </div>
                </div>

                <div className="text-right tabular-money text-xs space-y-0.5">
                  <div>
                    <span style={{ color: activeSkin.stageMuted }}>
                      Carrito:{" "}
                    </span>
                    <strong>{formatArsCompact(simSpent)}</strong>
                  </div>
                  <div style={{ color: activeSkin.stageMuted }}>
                    Tope mensual: {formatArsCompact(SIM_BUDGET)} ({simPct}%)
                  </div>
                </div>
              </div>

              {/* Barra cromática progresiva */}
              <div
                className="h-2 w-full rounded-full overflow-hidden"
                style={{
                  backgroundColor: activeSkin.light
                    ? "rgba(35,29,23,0.1)"
                    : "rgba(255,255,255,0.09)"
                }}
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(100, Math.max(4, simPct))}%`,
                    backgroundColor: simBarColor
                  }}
                />
              </div>
            </div>

            {/* Lista de productos con Foco Óptico interactivo */}
            <div className="space-y-2.5">
              {simItems.map((item, idx) => {
                const isFocused = idx === focusedIdx;
                const faltante = item.stock <= item.minimo;
                const subtotal = item.enCarrito * item.precio;

                return (
                  <div
                    key={item.id}
                    onClick={() => setFocusedIdx(idx)}
                    className="rounded-2xl border px-4 py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 cursor-pointer transition-all duration-300"
                    style={{
                      backgroundColor: activeSkin.stageCard,
                      borderColor: isFocused
                        ? activeSkin.accentHex
                        : activeSkin.stageBorder,
                      opacity: opticalFocus && !isFocused ? 0.48 : 1,
                      filter:
                        opticalFocus && !isFocused ? "blur(1.1px)" : "none",
                      transform: isFocused ? "scale(1.005)" : "scale(0.995)"
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="relative h-12 w-16 sm:h-13 sm:w-20 shrink-0 rounded-xl overflow-hidden border border-white/10">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.image}
                          alt={item.nombre}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-sm truncate">
                            {item.nombre}
                          </span>
                          {faltante ? (
                            <span className="rounded-full bg-red-500/15 text-red-400 px-2 py-0.5 text-[10px] font-bold">
                              Falta comprar
                            </span>
                          ) : (
                            <span className="rounded-full bg-emerald-500/15 text-emerald-400 px-2 py-0.5 text-[10px] font-bold">
                              OK
                            </span>
                          )}
                        </div>
                        <div
                          className="text-xs mt-0.5 tabular-money flex items-center gap-2 flex-wrap"
                          style={{ color: activeSkin.stageMuted }}
                        >
                          <span>{item.codigo}</span>
                          <span>·</span>
                          <span>
                            Stock {item.stock} (mín {item.minimo})
                          </span>
                          <span>·</span>
                          <span>{formatArsCompact(item.precio)} c/u</span>
                        </div>
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-3 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="text-right tabular-money text-xs hidden sm:block">
                        <div className="font-bold">
                          {formatArsCompact(subtotal)}
                        </div>
                        <div style={{ color: activeSkin.stageMuted }}>
                          en carrito
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setFocusedIdx(idx);
                            updateSimQty(item.id, -1);
                          }}
                          aria-label={`Restar ${item.nombre}`}
                          className="h-9 w-9 rounded-xl border flex items-center justify-center transition-transform active:scale-90"
                          style={{ borderColor: activeSkin.stageBorder }}
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="w-7 text-center font-mono text-sm font-bold">
                          {item.enCarrito}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setFocusedIdx(idx);
                            updateSimQty(item.id, 1);
                          }}
                          aria-label={`Sumar ${item.nombre}`}
                          className="h-9 w-9 rounded-xl text-white flex items-center justify-center transition-transform active:scale-90"
                          style={{ backgroundColor: activeSkin.accentHex }}
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* DOCK FLOTANTE INFERIOR (.arko-pill, estilo barra de lector de Biblioteca) */}
            <div className="pt-2 flex justify-center">
              <div className="arko-pill rounded-full px-3 py-2 flex flex-wrap items-center justify-center gap-2 text-[#F1F5F2]">
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 text-[11px] font-mono text-[#9FB4AC]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#1E9E76]" />
                  Respuesta 0 ms
                </span>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setFocusedIdx(
                        (i) => (i - 1 + simItems.length) % simItems.length
                      )
                    }
                    aria-label="Producto anterior"
                    className="h-8 w-8 rounded-full hover:bg-white/10 flex items-center justify-center active:scale-90"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="font-mono text-[11px] px-1 text-[#D8E3DF]">
                    0{focusedIdx + 1} / 0{simItems.length}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setFocusedIdx((i) => (i + 1) % simItems.length)
                    }
                    aria-label="Producto siguiente"
                    className="h-8 w-8 rounded-full hover:bg-white/10 flex items-center justify-center active:scale-90"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setLoginOpen(true)}
                  className="rounded-full bg-[#1E9E76] hover:bg-[#24B487] text-white px-4 h-8 text-[11px] font-bold tracking-wide inline-flex items-center gap-1.5 transition-all active:scale-95"
                >
                  Entrar a mi hogar <ArrowRight className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={toggleAmbientSound}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-full px-2.5 h-8 text-[11px] text-[#9FB4AC] hover:text-white hover:bg-white/10"
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      soundOn ? "bg-[#DFB162]" : "bg-white/35"
                    }`}
                  />
                  <span>Sala</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECCIÓN 4: PULL-QUOTE EDITORIAL + 3 TARJETAS FOTOGRÁFICAS
          ==================================================================== */}
      <section
        id="arquitectura"
        className="relative py-20 sm:py-28 px-5 sm:px-8 border-t border-white/[0.06]"
      >
        <div className="max-w-6xl mx-auto space-y-16">
          {/* Pull-Quote */}
          <figure className="max-w-3xl mx-auto text-center space-y-5">
            <span className="inline-block h-px w-12 bg-[#DFB162]/65" />
            <blockquote className="font-editorial italic text-3xl sm:text-4xl lg:text-[44px] leading-[1.18] text-[#F1F5F2] font-normal">
              “Administrar una casa no debería sentirse como pelear con una
              planilla, sino como ordenar la mesa antes de cenar.”
            </blockquote>
            <figcaption className="eyebrow-mono text-[#9FB4AC]">
              ARQUITECTURA INTEGRAL · FINANZAS + ALACENA + AGENDA
            </figcaption>
          </figure>

          {/* 3 Tarjetas Fotográficas de Módulos */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ARCH_CARDS.map((card) => (
              <article
                key={card.num}
                className="group rounded-3xl bg-[#101D1A] border border-white/[0.09] overflow-hidden flex flex-col justify-between transition-colors hover:border-[#1E9E76]/45"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={card.image}
                    alt={card.alt}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#101D1A] via-[#101D1A]/30 to-transparent"
                  />
                  <span className="absolute top-3.5 left-4 rounded-full bg-[#07100E]/75 border border-white/15 px-2.5 py-1 font-mono text-[10px] tracking-[0.16em] text-[#DFB162]">
                    {card.num}
                  </span>
                </div>

                <div className="px-6 pb-7 pt-2 space-y-2.5">
                  <p className="eyebrow-mono text-[#1E9E76]">{card.eyebrow}</p>
                  <h3 className="font-editorial text-2xl sm:text-[26px] leading-snug text-[#F1F5F2]">
                    {card.title}
                  </h3>
                  <p className="text-sm text-[#9FB4AC] leading-relaxed">
                    {card.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECCIÓN 5: ACORDEÓN DE PREGUNTAS (Split 12-Columnas)
          ==================================================================== */}
      <section
        id="preguntas"
        className="relative py-20 sm:py-28 px-5 sm:px-8 border-t border-white/[0.06]"
      >
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Izquierda: Título + CTAs */}
          <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-28">
            <p className="eyebrow-mono text-[#DFB162]">
              05 · PREGUNTAS FRECUENTES
            </p>
            <h2 className="font-editorial text-4xl sm:text-5xl font-normal leading-[1.06] text-[#F1F5F2]">
              Claridad antes de abrir la puerta
            </h2>
            <p className="text-sm text-[#9FB4AC] leading-relaxed">
              Cada regla del sistema está diseñada para la realidad económica
              cotidiana: pesos argentinos, tarjetas con cierre el 28, compras en
              el súper y privacidad entre integrantes.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setLoginOpen(true)}
                className="inline-flex items-center gap-2 rounded-full bg-[#1E9E76] hover:bg-[#24B487] text-white h-11 px-6 text-xs font-bold uppercase tracking-[0.14em] transition-all active:scale-95"
              >
                Iniciar Sesión <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => void handleInstall()}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/10 text-[#F1F5F2] h-11 px-5 text-xs font-semibold transition-all active:scale-95"
              >
                <Smartphone className="h-4 w-4 text-[#DFB162]" /> Instalar App
              </button>
            </div>
          </div>

          {/* Derecha: Acordeón con líneas finas y cruz rotatoria 45° */}
          <div className="lg:col-span-7 divide-y divide-white/10 border-y border-white/10">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="py-5">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between gap-4 text-left group"
                  >
                    <span className="font-editorial text-2xl sm:text-[26px] text-[#F1F5F2] group-hover:text-[#DFB162] transition-colors">
                      {item.q}
                    </span>
                    <span
                      className={`h-8 w-8 shrink-0 rounded-full border border-white/15 flex items-center justify-center text-[#DFB162] transition-transform duration-300 ${
                        isOpen ? "rotate-45 bg-[#DFB162]/15" : "rotate-0"
                      }`}
                    >
                      <Plus className="h-4 w-4" />
                    </span>
                  </button>
                  <div
                    className={`grid transition-all duration-300 ease-out ${
                      isOpen
                        ? "grid-rows-[1fr] opacity-100 mt-3"
                        : "grid-rows-[0fr] opacity-0 mt-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p className="text-sm text-[#9FB4AC] leading-relaxed pr-8">
                        {item.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ====================================================================
          PIE MINIMALISTA EDITORIAL
          ==================================================================== */}
      <footer className="border-t border-white/[0.08] py-10 px-5 sm:px-8">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <FamilyLogo size={30} />
            <div>
              <div className="font-editorial text-lg leading-none">
                SIGFAF · Familia Manca
              </div>
              <div className="text-[11px] text-[#7D948C] mt-1">
                Sistema Integral de Gestión Financiera y Alimentaria Familiar
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs text-[#9FB4AC]">
            <button
              type="button"
              onClick={() => scrollToSection("recorrido")}
              className="hover:text-white transition-colors"
            >
              Volver arriba ↑
            </button>
            <button
              type="button"
              onClick={() => setLoginOpen(true)}
              className="rounded-full border border-white/15 px-4 py-1.5 text-[#F1F5F2] hover:bg-white/10 transition-colors"
            >
              Entrar al Hogar
            </button>
          </div>
        </div>
      </footer>

      {/* ====================================================================
          OVERLAY SPLIT-SCREEN DE INICIO DE SESIÓN (Estilo /login Biblioteca)
          ==================================================================== */}
      {loginOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Iniciar sesión en SIGFAF"
          className="fixed inset-0 z-50 bg-[#07100E] grid grid-cols-1 lg:grid-cols-12 overflow-y-auto"
        >
          {/* Mitad Izquierda: Fotografía atmosférica + cita editorial */}
          <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden flex-col justify-between p-10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/scenes/scene-05.jpg"
              alt="Santuario familiar nocturno"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#07100E] via-[#07100E]/45 to-[#07100E]/35"
            />

            <div className="relative z-10 flex items-center gap-3">
              <FamilyLogo size={38} />
              <div>
                <div className="font-editorial text-2xl leading-none text-[#F1F5F2]">
                  SIGFAF
                </div>
                <div className="eyebrow-mono text-[#DFB162] mt-1">
                  Familia Manca · Hogar Privado
                </div>
              </div>
            </div>

            <div className="relative z-10 max-w-md space-y-4">
              <span className="inline-block h-px w-10 bg-[#DFB162]" />
              <p className="font-editorial italic text-4xl leading-[1.15] text-[#F1F5F2]">
                “Una casa en orden devuelve horas de paz a quienes la habitan.”
              </p>
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#CAD7D2]">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[#1E9E76]" /> Corte Día 28
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[#1E9E76]" /> Alacena 0 ms
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[#1E9E76]" /> PWA Móvil
                </span>
              </div>
            </div>
          </div>

          {/* Mitad Derecha: Puerta de Acceso con inputs oscuros profundos */}
          <div className="lg:col-span-6 flex flex-col justify-between px-6 sm:px-12 py-8 min-h-[100svh] bg-[#07100E]">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setLoginOpen(false)}
                className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] hover:bg-white/10 px-4 h-9 text-xs font-medium text-[#CAD7D2] hover:text-white transition-colors active:scale-95"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Volver al recorrido
              </button>
              <div className="lg:hidden">
                <FamilyLogo size={34} />
              </div>
            </div>

            <div className="w-full max-w-md mx-auto py-8 space-y-8">
              <div className="space-y-2.5">
                <p className="eyebrow-mono text-[#DFB162]">PUERTA DE ACCESO</p>
                <h2 className="font-editorial text-4xl sm:text-5xl font-normal text-[#F1F5F2] leading-tight">
                  Entrar a tu Hogar
                </h2>
                <p className="text-sm text-[#9FB4AC] leading-relaxed">
                  Ingresá con tu correo familiar para abrir el tablero de
                  finanzas, tarjetas, alacena y calendario.
                </p>
              </div>

              <form noValidate onSubmit={submitLogin} className="space-y-5">
                <div className="space-y-2">
                  <label
                    htmlFor="sigfaf-login-email"
                    className="block eyebrow-mono text-[#C7D6D0]"
                  >
                    Correo electrónico
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7D948C]" />
                    <input
                      ref={emailRef}
                      id="sigfaf-login-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="tu@correo.com"
                      className="w-full h-12 rounded-xl bg-[#101D1A] border border-white/12 text-[#F1F5F2] placeholder:text-[#667D75] pl-10 pr-4 text-sm outline-none focus:border-[#1E9E76] focus:ring-2 focus:ring-[#1E9E76]/25 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="sigfaf-login-password"
                    className="block eyebrow-mono text-[#C7D6D0]"
                  >
                    Contraseña
                  </label>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7D948C]" />
                    <input
                      id="sigfaf-login-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full h-12 rounded-xl bg-[#101D1A] border border-white/12 text-[#F1F5F2] placeholder:text-[#667D75] pl-10 pr-11 text-sm outline-none focus:border-[#1E9E76] focus:ring-2 focus:ring-[#1E9E76]/25 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={
                        showPassword
                          ? "Ocultar contraseña"
                          : "Mostrar contraseña"
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 h-7 w-7 rounded-lg flex items-center justify-center text-[#7D948C] hover:text-[#F1F5F2]"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {error ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-red-400/35 bg-red-500/12 px-3.5 py-3 text-xs font-medium text-red-200"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-300" />
                    <span>{error}</span>
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-full bg-[#1E9E76] hover:bg-[#24B487] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-[0.18em] inline-flex items-center justify-center gap-2 shadow-[0_16px_34px_-6px_rgba(30,158,118,0.6)] transition-all active:scale-[0.98]"
                >
                  {loading ? "Verificando acceso..." : "Iniciar Sesión"}
                  {!loading ? <ArrowRight className="h-4 w-4" /> : null}
                </button>
              </form>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-4 text-[11px] text-[#7D948C]">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#1E9E76] shrink-0" />
                <span>Sesión cifrada con cookie HttpOnly · Familia Manca</span>
              </span>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
