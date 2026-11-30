"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LogIn, KeyRound, Mail, AlertCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { FamilyLogo, StatusBadge } from "@/components/primitives";

const DEMO_USERS = [
  {
    label: "Carlos Manca",
    rol: "Admin",
    email: "admin@familia.test",
    tone: "teal" as const,
    desc: "Acceso total: facturas, cierre mercadería y usuarios"
  },
  {
    label: "Laura Manca",
    rol: "Co-gestor",
    email: "cogestor@familia.test",
    tone: "warm" as const,
    desc: "Finanzas, tarjetas, alacena y Modo Súper"
  },
  {
    label: "Lucas Manca",
    rol: "Integrante",
    email: "integrante@familia.test",
    tone: "neutral" as const,
    desc: "Alacena, consumos diarios y calendario familiar"
  }
];

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/";

  const [email, setEmail] = React.useState("admin@familia.test");
  const [password, setPassword] = React.useState("Familia2026!");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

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
        setError(data?.error?.message || "No pudimos iniciar sesión. Revisá tus datos.");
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

  function fillDemo(demoEmail: string) {
    setEmail(demoEmail);
    setPassword("Familia2026!");
    setError(null);
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <FamilyLogo size={60} />
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              Cuentas y Alacena · Familia Manca
            </h1>
            <p className="text-sm text-muted-foreground">
              Ingresá con tu cuenta familiar para organizar el mes, la despensa y el súper.
            </p>
          </div>
        </div>

        <Card className="shadow-md">
          <CardContent className="pt-6 space-y-5">
            <form onSubmit={submitLogin} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="login-email">Correo electrónico</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nombre@familia.test"
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="login-password">Contraseña</Label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pl-9"
                  />
                </div>
              </div>

              {error ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs font-medium text-destructive"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              ) : null}

              <Button
                type="submit"
                size="lg"
                className="w-full font-bold"
                disabled={loading}
              >
                <LogIn className="h-4 w-4" />
                {loading ? "Ingresando..." : "Entrar a casa"}
              </Button>
            </form>

            <div className="border-t border-border pt-4 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                <Sparkles className="h-3.5 w-3.5 text-warm" />
                <span>Accesos rápidos de prueba (clave: Familia2026!)</span>
              </div>
              <div className="space-y-2">
                {DEMO_USERS.map((u) => (
                  <button
                    key={u.email}
                    type="button"
                    onClick={() => fillDemo(u.email)}
                    className="w-full rounded-xl border border-border bg-secondary/40 hover:bg-secondary px-3 py-2 text-left transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-foreground">
                        {u.label}
                      </span>
                      <StatusBadge tone={u.tone} className="text-[10px] px-2 py-0">
                        {u.rol}
                      </StatusBadge>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {u.email} — {u.desc}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-[11px] text-muted-foreground">
          SIGFAF v1.0 · Uso privado familiar · Sesiones protegidas con cookies HttpOnly
        </p>
      </div>
    </div>
  );
}
