"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AppErrorBoundary({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto my-10 max-w-lg rounded-2xl border border-border bg-card p-8 text-center space-y-4 shadow-sm">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <AlertTriangle className="h-7 w-7" />
      </div>
      <div className="space-y-1.5">
        <h2 className="text-xl font-extrabold">Algo salió mal al cargar esta vista</h2>
        <p className="text-sm text-muted-foreground">
          {error.message || "Ocurrió un error inesperado. Podés reintentar o volver al inicio."}
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-2 pt-2">
        <Button onClick={reset} variant="default">
          <RotateCcw className="h-4 w-4" /> Reintentar
        </Button>
        <Button asChild variant="outline">
          <Link href="/">
            <Home className="h-4 w-4" /> Volver al Inicio
          </Link>
        </Button>
      </div>
    </div>
  );
}
