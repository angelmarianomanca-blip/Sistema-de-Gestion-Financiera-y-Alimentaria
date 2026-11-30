import { requireCurrentUser } from "@/lib/session";
import { listarCategorias } from "@/services/categorias.service";
import { listarProductos } from "@/services/productos.service";
import { StockClient } from "@/components/stock-client";

export const metadata = {
  title: "Alacena y Stock"
};

export default async function StockPage() {
  const user = await requireCurrentUser();
  const [productos, categorias] = await Promise.all([
    listarProductos(user),
    listarCategorias(user, true)
  ]);

  return (
    <StockClient
      productos={productos}
      categorias={categorias}
      puedeGestionarCatalogo={user.rol !== "integrante"}
    />
  );
}
