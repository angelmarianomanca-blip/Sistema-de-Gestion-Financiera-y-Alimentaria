import "dotenv/config";
import { client, db } from "./index";
import {
  ahorrosMovimientos,
  categorias,
  cierresMercaderia,
  comprasSuper,
  compraSuperItems,
  configuracionFamiliar,
  cuotasTarjeta,
  eventosCalendario,
  facturaRenglones,
  facturasMensuales,
  gastosFijos,
  gastosVarios,
  ingresos,
  libroMovimientos,
  movimientosStock,
  productos,
  tarjetas,
  usuarios
} from "./schema";
import { eq } from "drizzle-orm";

async function wipeDataKeepUsers() {
  const url = process.env.DATABASE_URL || "file:./local.db";
  console.log(`SIGFAF — Vaciando datos conservando cuentas de usuario en: ${url}`);

  if (url.startsWith("file:")) {
    await client.execute("PRAGMA foreign_keys = ON;");
    await client.execute("PRAGMA busy_timeout = 5000;");
  }

  // Borrar TODOS los datos operativos en orden de claves foráneas, SIN tocar `usuarios`
  await db.delete(libroMovimientos);
  await db.delete(cierresMercaderia);
  await db.delete(ahorrosMovimientos);
  await db.delete(facturaRenglones);
  await db.delete(facturasMensuales);
  await db.delete(cuotasTarjeta);
  await db.delete(gastosVarios);
  await db.delete(gastosFijos);
  await db.delete(ingresos);
  await db.delete(movimientosStock);
  await db.delete(compraSuperItems);
  await db.delete(comprasSuper);
  await db.delete(productos);
  await db.delete(categorias);
  await db.delete(tarjetas);
  await db.delete(eventosCalendario);

  // Dejar presupuestoMercaderiaDefault en 0 para arrancar limpio
  await db
    .update(configuracionFamiliar)
    .set({ presupuestoMercaderiaDefault: 0 })
    .where(eq(configuracionFamiliar.id, 1));

  const keptUsers = await db
    .select({ id: usuarios.id, nombre: usuarios.nombre, email: usuarios.email, rol: usuarios.rol })
    .from(usuarios)
    .all();

  console.log("Todos los datos operativos fueron eliminados (0 productos, 0 categorías, 0 tarjetas, 0 facturas, 0 movimientos, 0 eventos).");
  console.log(`Cuentas de usuario conservadas (${keptUsers.length}):`);
  for (const u of keptUsers) {
    console.log(`  - [${u.rol}] ${u.nombre} <${u.email}>`);
  }

  client.close();
}

wipeDataKeepUsers().catch((err) => {
  console.error("Error vaciando datos:", err);
  client.close();
  process.exit(1);
});
