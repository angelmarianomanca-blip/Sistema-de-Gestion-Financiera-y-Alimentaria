"use client";

import * as React from "react";
import Link from "next/link";
import { ShieldAlert, Home, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle
} from "./ui/alert-dialog";

// ============================================================================
// Primitivas de maquetación y dominio reutilizables (§3.1 / §10.1)
// Stack, Inline, Grid, PageHeader, EmptyState, ConfirmDialog, MoneyInput, StatusBadge
// ============================================================================

export function Stack({
  children,
  gap = "md",
  className
}: {
  children: React.ReactNode;
  gap?: "sm" | "md" | "lg";
  className?: string;
}) {
  const map = { sm: "space-y-2.5", md: "space-y-4", lg: "space-y-6" };
  return <div className={cn("min-w-0 max-w-full", map[gap], className)}>{children}</div>;
}

export function Inline({
  children,
  className
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-2.5", className)}>
      {children}
    </div>
  );
}

export function Grid({
  children,
  cols = 2,
  className
}: {
  children: React.ReactNode;
  cols?: 1 | 2 | 3 | 4;
  className?: string;
}) {
  const map = {
    1: "grid-cols-1",
    2: "grid-cols-1 md:grid-cols-2",
    3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
    4: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4"
  };
  return <div className={cn("grid gap-4", map[cols], className)}>{children}</div>;
}

export function PageHeader({
  title,
  description,
  badge,
  actions
}: {
  title: string;
  description?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
            {title}
          </h1>
          {badge}
        </div>
        {description ? (
          <p className="text-xs sm:text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export type BadgeTone = "green" | "amber" | "red" | "teal" | "warm" | "neutral";

export function StatusBadge({
  children,
  tone = "neutral",
  className
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  const tones: Record<BadgeTone, string> = {
    green:
      "bg-emerald-100 text-emerald-800 border-emerald-300/70 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
    amber:
      "bg-amber-100 text-amber-800 border-amber-300/70 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
    red: "bg-red-100 text-red-800 border-red-300/70 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800",
    teal: "bg-primary/15 text-primary border-primary/30",
    warm: "bg-warm/15 text-warm border-warm/30",
    neutral: "bg-secondary text-muted-foreground border-border"
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center space-y-3">
      {icon ? (
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-muted-foreground">
          {icon}
        </div>
      ) : null}
      <div className="space-y-1">
        <p className="text-sm font-bold text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground max-w-md mx-auto">
          {description}
        </p>
      </div>
      {action ? <div className="pt-1">{action}</div> : null}
    </div>
  );
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  destructive = false,
  loading = false,
  onConfirm,
  children
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  children?: React.ReactNode;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
        {children}
        <div className="flex justify-end gap-2 pt-2">
          <AlertDialogCancel disabled={loading}>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            destructive={destructive}
            disabled={loading}
            onClick={(e) => {
              e.preventDefault();
              void onConfirm();
            }}
          >
            {loading ? "Procesando..." : confirmLabel}
          </AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function MoneyInput({
  valueCentavos,
  onChangeCentavos,
  id,
  placeholder = "0",
  disabled = false,
  className
}: {
  valueCentavos: number;
  onChangeCentavos: (centavos: number) => void;
  id?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}) {
  const [text, setText] = React.useState<string>(() =>
    valueCentavos > 0 ? String(valueCentavos / 100) : ""
  );

  React.useEffect(() => {
    const parsed = Math.round((Number(text.replace(",", ".")) || 0) * 100);
    if (parsed !== valueCentavos) {
      setText(valueCentavos > 0 ? String(valueCentavos / 100) : "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valueCentavos]);

  return (
    <div className={cn("relative", className)}>
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">
        $
      </span>
      <Input
        id={id}
        type="number"
        inputMode="decimal"
        step="0.01"
        min="0"
        disabled={disabled}
        placeholder={placeholder}
        value={text}
        onChange={(e) => {
          const val = e.target.value;
          setText(val);
          const num = Number(val);
          onChangeCentavos(
            Number.isFinite(num) && num >= 0 ? Math.round(num * 100) : 0
          );
        }}
        className="pl-7 text-right tabular-money font-semibold"
      />
    </div>
  );
}

/**
 * Logo ilustrado familiar de Familia Manca (casita cálida verde pino con techo terracota y corazón).
 */
export function FamilyLogo({ size = 40 }: { size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className="shrink-0"
      aria-label="Logo SIGFAF Familia Manca"
    >
      <rect width="48" height="48" rx="14" fill="hsl(var(--primary))" />
      <path
        d="M9 23.5L24 11L39 23.5"
        stroke="#f5d0b5"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M33 15.5V11.5H36.5V18.5" fill="hsl(var(--warm))" />
      <path
        d="M14 22.5V35.5C14 36.88 15.12 38 16.5 38H31.5C32.88 38 34 36.88 34 35.5V22.5"
        fill="#faf7f2"
      />
      <path
        d="M24 33.2C24 33.2 18.6 29.7 18.6 26.2C18.6 24.4 20 23.2 21.6 23.2C22.6 23.2 23.5 23.8 24 24.6C24.5 23.8 25.4 23.2 26.4 23.2C28 23.2 29.4 24.4 29.4 26.2C29.4 29.7 24 33.2 24 33.2Z"
        fill="hsl(var(--warm))"
      />
    </svg>
  );
}

export function FormErrorBanner({
  error
}: {
  error: string | null | undefined;
}) {
  if (!error) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/15 px-3 py-2.5 text-xs font-medium text-destructive"
    >
      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
      <span>{error}</span>
    </div>
  );
}

export function ForbiddenView({
  modulo,
  rolesRequeridos
}: {
  modulo: string;
  rolesRequeridos: string;
}) {
  return (
    <div className="mx-auto my-8 max-w-lg rounded-2xl border border-border bg-card p-8 text-center space-y-4 shadow-sm">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-warm/15 text-warm">
        <ShieldAlert className="h-7 w-7" />
      </div>
      <div className="space-y-1.5">
        <StatusBadge tone="red">403 · Acceso restringido</StatusBadge>
        <h2 className="text-xl font-extrabold">
          Sección habilitada solo para {rolesRequeridos}
        </h2>
        <p className="text-sm text-muted-foreground">
          Tu perfil actual no posee permisos sobre <strong>{modulo}</strong>.
        </p>
      </div>
      <Button asChild>
        <Link href="/">
          <Home className="h-4 w-4" /> Volver al Inicio
        </Link>
      </Button>
    </div>
  );
}
