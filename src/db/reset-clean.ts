import "dotenv/config";
import bcrypt from "bcryptjs";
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

async function resetClean() {
  const url = process.env.DATABASE_URL || "file:./local.db";
  console.log(`SIGFAF — Dejando la base de datos en cero en: ${url}`);

  if (url.startsWith("file:")) {
    await client.execute("PRAGMA foreign_keys = ON;");
    await client.execute("PRAGMA busy_timeout = 5000;");
  }

  // Borrado en orden estricto respetando claves foráneas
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
  await db.delete(configuracionFamiliar);
  await db.delete(usuarios);

  // Parámetros mínimos del hogar (sin montos ficticios)
  const nombreHogar = process.env.HOGAR_NOMBRE || "Familia Manca";
  await db.insert(configuracionFamiliar).values({
    id: 1,
    nombreHogar,
    diaAdministracion: 5,
    presupuestoMercaderiaDefault: 0
  });

  // Cuenta 1: Administrador
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@familia.test").toLowerCase();
  const adminNombre = process.env.ADMIN_NAME || "Administrador";
  const adminPass = process.env.ADMIN_PASSWORD || "Familia2026!";

  // Cuenta 2: Usuario común (Integrante)
  const userEmail = (process.env.USER_EMAIL || "usuario@familia.test").toLowerCase();
  const userNombre = process.env.USER_NAME || "Usuario Familiar";
  const userPass = process.env.USER_PASSWORD || "Familia2026!";

  const [adminHash, userHash] = await Promise.all([
    bcrypt.hash(adminPass, 10),
    bcrypt.hash(userPass, 10)
  ]);

  await db.insert(usuarios).values([
    {
      email: adminEmail,
      nombre: adminNombre,
      passwordHash: adminHash,
      rol: "admin",
      activo: true
    },
    {
      email: userEmail,
      nombre: userNombre,
      passwordHash: userHash,
      rol: "integrante",
      activo: true
    }
  ]);

  console.log("Base de datos reiniciada en cero correctamente:");
  console.log(`  - Hogar: ${nombreHogar}`);
  console.log(`  - Administrador: ${adminEmail} (clave: ${adminPass})`);
  console.log(`  - Usuario común: ${userEmail} (clave: ${userPass})`);
  console.log("  - 0 productos, 0 categorías, 0 tarjetas, 0 facturas, 0 movimientos, 0 eventos.");

  client.close();
}

resetClean().catch((err) => {
  console.error("Error reiniciando la base de datos:", err);
  client.close();
  process.exit(1);
});
