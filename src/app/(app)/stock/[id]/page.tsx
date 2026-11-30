import { notFound } from "next/navigation";
import { ApiError } from "@/lib/errors";
import { requireCurrentUser } from "@/lib/session";
import { listarCategorias } from "@/services/categorias.service";
import { obtenerProductoDetalle } from "@/services/productos.service";
import { ProductoDetalleClient } from "@/components/producto-detalle-client";

export const metadata = {
  title: "Detalle de Producto"
};

export default async function ProductoDetallePage({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const user = await requireCurrentUser();
  const { id } = await params;
  const sp = await searchParams;
  const productoId = Number(id);
  if (!Number.isInteger(productoId) || productoId <= 0) {
    notFound();
  }
  const page = Math.max(1, Number(sp.page) || 1);

  let detalle;
  try {
    detalle = await obtenerProductoDetalle(user, productoId, page, 20);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      notFound();
    }
    throw err;
  }

  const categorias = await listarCategorias(user, true);

  return (
    <ProductoDetalleClient
      producto={detalle.producto}
      movimientos={detalle.movimientos}
      categorias={categorias.map((c) => ({ id: c.id, nombre: c.nombre }))}
      puedeEditar={user.rol !== "integrante"}
    />
  );
}
