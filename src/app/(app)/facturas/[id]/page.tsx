import { notFound } from "next/navigation";
import { ApiError } from "@/lib/errors";
import { requireCurrentUser } from "@/lib/session";
import { obtenerDetalleFactura } from "@/services/facturas.service";
import { ForbiddenView } from "@/components/primitives";
import { FacturaDetalleClient } from "@/components/factura-detalle-client";

export const metadata = {
  title: "Comprobante Factura Mensual"
};

export default async function FacturaDetallePage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireCurrentUser();
  if (user.rol === "integrante") {
    return (
      <ForbiddenView
        modulo="Comprobante de Factura Mensual"
        rolesRequeridos="Administrador y Co-gestor"
      />
    );
  }

  const { id } = await params;
  const facturaId = Number(id);
  if (!Number.isInteger(facturaId) || facturaId <= 0) {
    notFound();
  }

  let detalle;
  try {
    detalle = await obtenerDetalleFactura(user, facturaId);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      notFound();
    }
    throw err;
  }

  return (
    <FacturaDetalleClient
      data={detalle}
      esAdmin={user.rol === "admin"}
    />
  );
}
