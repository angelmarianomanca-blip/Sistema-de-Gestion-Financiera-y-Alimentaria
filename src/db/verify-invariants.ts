import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { eq, sql } from "drizzle-orm";
import { client, db } from "./index";
import {
  ahorrosMovimientos,
  categorias,
  cierresMercaderia,
  comprasSuper,
  libroMovimientos,
  movimientosStock,
  productos,
  usuarios
} from "./schema";
import { ApiError } from "@/lib/errors";
import { getPeriodoActualAR } from "@/lib/format";
import type { AuthUser } from "@/lib/session";
import { obtenerPanelFinanzas } from "@/services/finanzas.service";
import {
  anularFacturaMensual,
  cerrarVariableMercaderia,
  emitirFacturaMensual,
  obtenerInsumosNuevaFactura
} from "@/services/facturas.service";
import { actualizarUsuario, listarUsuarios } from "@/services/usuarios.service";
import { actualizarProducto } from "@/services/productos.service";
import { registrarMovimientoStock } from "@/services/stock.service";
import {
  calcularPeriodosCuotas,
  crearTarjeta
} from "@/services/tarjetas.service";
import { actualizarCategoria } from "@/services/categorias.service";
import { confirmarCompraSupermercado } from "@/services/supermercado.service";
import { crearEventoCalendario } from "@/services/calendario.service";

function collectTsFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      files.push(...collectTsFiles(full));
    } else if (e.isFile() && /\.(ts|tsx)$/.test(e.name)) {
      files.push(full);
    }
  }
  return files;
}

async function expectApiError(
  fn: () => Promise<unknown>,
  expectedStatus: number,
  expectedCode: string,
  label: string
) {
  try {
    await fn();
    assert.fail(`Se esperaba ApiError ${expectedStatus} ${expectedCode} en: ${label}`);
  } catch (err) {
    if (!(err instanceof ApiError)) {
      throw err;
    }
    assert.equal(
      err.status,
      expectedStatus,
      `${label}: status esperado ${expectedStatus}, recibido ${err.status} (${err.code}: ${err.message})`
    );
    assert.equal(
      err.code,
      expectedCode,
      `${label}: code esperado ${expectedCode}, recibido ${err.code} (${err.message})`
    );
  }
}

async function verify() {
  const root = process.cwd();
  let passed = 0;
  const ok = (msg: string) => {
    passed++;
    console.log(`  [OK ${String(passed).padStart(2, "0")}] ${msg}`);
  };

  console.log("SIGFAF v1.0 — Ejecutando suite de verificación de invariantes (§10.4)...");

  // 1. Capas puras: cero imports directos a @/db en src/app/** ni src/actions/**
  const forbiddenDirs = [
    path.join(root, "src", "app"),
    path.join(root, "src", "actions")
  ];
  for (const dir of forbiddenDirs) {
    for (const f of collectTsFiles(dir)) {
      const content = fs.readFileSync(f, "utf8");
      assert.ok(
        !/from\s+["']@\/db(\/.*)?["']/.test(content),
        `Violación de capas: ${path.relative(root, f)} importa @/db directamente.`
      );
    }
  }
  ok("Separación estricta de capas: 0 imports de @/db en src/app/** y src/actions/**");

  // 2. Helpers transaccionales usan exclusivamente `tx`, nunca `db.`
  const stockSvcSrc = fs.readFileSync(
    path.join(root, "src", "services", "stock.service.ts"),
    "utf8"
  );
  const moverStockBlock = stockSvcSrc.slice(
    stockSvcSrc.indexOf("export async function moverStock"),
    stockSvcSrc.indexOf("export async function registrarMovimientoStock")
  );
  assert.ok(!/\bdb\./.test(moverStockBlock), "moverStock no puede invocar db.* global");

  const finSvcSrc = fs.readFileSync(
    path.join(root, "src", "services", "finanzas.service.ts"),
    "utf8"
  );
  const libroBlock = finSvcSrc.slice(
    finSvcSrc.indexOf("export async function registrarLibroMovimiento"),
    finSvcSrc.indexOf("export async function obtenerPanelFinanzas")
  );
  assert.ok(!/\bdb\./.test(libroBlock), "registrarLibroMovimiento no puede invocar db.* global");
  ok("Seguridad transaccional SQLite: moverStock y registrarLibroMovimiento usan solo tx");

  // Cargar usuarios sembrados
  const adminRow = await db.select().from(usuarios).where(eq(usuarios.email, "admin@familia.test")).get();
  const cogRow = await db.select().from(usuarios).where(eq(usuarios.email, "cogestor@familia.test")).get();
  const intRow = await db.select().from(usuarios).where(eq(usuarios.email, "integrante@familia.test")).get();
  assert.ok(adminRow && cogRow && intRow, "Los 3 usuarios semilla deben existir en DB");

  const admin: AuthUser = { id: adminRow.id, hogarId: adminRow.hogarId, email: adminRow.email, nombre: adminRow.nombre, rol: "admin", activo: true };
  const cogestor: AuthUser = { id: cogRow.id, hogarId: cogRow.hogarId, email: cogRow.email, nombre: cogRow.nombre, rol: "cogestor", activo: true };
  const integrante: AuthUser = { id: intRow.id, hogarId: intRow.hogarId, email: intRow.email, nombre: intRow.nombre, rol: "integrante", activo: true };

  // 3. RBAC: integrante bloqueado con 403 SIN_PERMISO
  await expectApiError(() => obtenerPanelFinanzas(integrante), 403, "SIN_PERMISO", "integrante -> finanzas");
  await expectApiError(() => listarUsuarios(integrante), 403, "SIN_PERMISO", "integrante -> usuarios");
  await expectApiError(() => emitirFacturaMensual(integrante, {}), 403, "SIN_PERMISO", "integrante -> emitirFactura");
  const primerProd = await db.select().from(productos).limit(1).get();
  assert.ok(primerProd, "Debe existir al menos un producto");
  await expectApiError(
    () =>
      registrarMovimientoStock(integrante, primerProd.id, {
        tipo: "ajuste_alacena",
        nuevaExistenciaReal: primerProd.existencia + 1,
        motivo: "Intento indebido"
      }),
    403,
    "SIN_PERMISO",
    "integrante -> ajuste_alacena"
  );
  ok("RBAC integrante: 403 SIN_PERMISO verificado en Finanzas, Usuarios, Facturas y Ajuste Alacena");

  // 4. RBAC: cogestor bloqueado en exclusivos de admin
  await expectApiError(() => listarUsuarios(cogestor), 403, "SIN_PERMISO", "cogestor -> usuarios");
  await expectApiError(() => emitirFacturaMensual(cogestor, {}), 403, "SIN_PERMISO", "cogestor -> emitirFactura");
  await expectApiError(() => anularFacturaMensual(cogestor, 1, { motivo: "Prueba" }), 403, "SIN_PERMISO", "cogestor -> anularFactura");
  await expectApiError(() => cerrarVariableMercaderia(cogestor, 1, {}), 403, "SIN_PERMISO", "cogestor -> cerrarMercaderia");
  await expectApiError(
    () => crearTarjeta(cogestor, { nombre: "Test", marca: "Visa", diaCierre: 28, diaVencimiento: 8 }),
    403,
    "SIN_PERMISO",
    "cogestor -> crearTarjeta"
  );
  ok("RBAC co-gestor: 403 SIN_PERMISO verificado en Usuarios, Facturas, Cierre Mercadería y Alta Tarjeta");

  // 5. Auto-protección del administrador
  await expectApiError(
    () => actualizarUsuario(admin, admin.id, { activo: false }),
    422,
    "OPERACION_SOBRE_SI_MISMO",
    "admin self-deactivate"
  );
  await expectApiError(
    () => actualizarUsuario(admin, admin.id, { rol: "cogestor" }),
    422,
    "OPERACION_SOBRE_SI_MISMO",
    "admin self-demote"
  );
  ok("Auto-protección admin: 422 OPERACION_SOBRE_SI_MISMO al intentar desactivarse o bajar su rol");

  // 6. Invariante global de stock: SUM(movimientos_stock.cantidad) === productos.existencia >= 0
  const allProds = await db.select().from(productos).all();
  assert.ok(allProds.length >= 42, `Se esperaban >= 42 productos, encontrados ${allProds.length}`);
  for (const p of allProds) {
    assert.ok(p.existencia >= 0, `Existencia negativa en ${p.nombre}: ${p.existencia}`);
    const sumRow = await db
      .select({ total: sql<number>`coalesce(sum(${movimientosStock.cantidad}), 0)`.mapWith(Number) })
      .from(movimientosStock)
      .where(eq(movimientosStock.productoId, p.id))
      .get();
    assert.equal(
      sumRow?.total ?? 0,
      p.existencia,
      `Desfasaje stock en ${p.nombre}: existencia=${p.existencia} vs SUM(movs)=${sumRow?.total}`
    );
  }
  ok(`Invariante de stock verificado en los ${allProds.length} productos (Σ movimientos === existencia >= 0)`);

  // 7. Puerta única de stock: PATCH producto con `existencia` rechazado con 422 VALIDACION
  await expectApiError(
    () => actualizarProducto(admin, primerProd.id, { existencia: 999 }),
    422,
    "VALIDACION",
    "PATCH producto con existencia directa"
  );
  ok("Puerta única de stock: actualizarProducto rechaza existencia con 422 VALIDACION (.strict())");

  // 8. Bloqueo de stock negativo: 409 STOCK_INSUFICIENTE
  await expectApiError(
    () =>
      registrarMovimientoStock(integrante, primerProd.id, {
        tipo: "consumo",
        cantidad: primerProd.existencia + 10,
        motivo: "Prueba exceso consumo"
      }),
    409,
    "STOCK_INSUFICIENTE",
    "consumo mayor a existencia"
  );
  ok("Prevención de stock negativo: consumo excedido devuelve 409 STOCK_INSUFICIENTE");

  // 9. Ajuste Rápido de Alacena es 100% neutro en finanzas (cero asientos en libro_movimientos)
  const libroAntes = await db
    .select({ cnt: sql<number>`count(*)`.mapWith(Number) })
    .from(libroMovimientos)
    .get();
  const existenciaOrig = primerProd.existencia;
  const resAjuste1 = await registrarMovimientoStock(cogestor, primerProd.id, {
    tipo: "ajuste_alacena",
    nuevaExistenciaReal: existenciaOrig + 1,
    motivo: "Verificación neutralidad financiera (+1)"
  });
  assert.equal(resAjuste1.existenciaResultante, existenciaOrig + 1);
  // Revertir exactamente a la existencia original para dejar DB limpia
  const resAjuste2 = await registrarMovimientoStock(cogestor, primerProd.id, {
    tipo: "ajuste_alacena",
    nuevaExistenciaReal: existenciaOrig,
    motivo: "Reversión verificación neutralidad (-1)"
  });
  assert.equal(resAjuste2.existenciaResultante, existenciaOrig);
  const libroDespues = await db
    .select({ cnt: sql<number>`count(*)`.mapWith(Number) })
    .from(libroMovimientos)
    .get();
  assert.equal(libroAntes?.cnt, libroDespues?.cnt, "ajuste_alacena nunca debe insertar en libro_movimientos");
  ok("Ajuste Rápido de Alacena verificado 100% neutro en Libro Diario y Variable de Mercadería");

  // 10. Regla corte día 28 vs día 29 y suma exacta al centavo
  const cuotas28 = calcularPeriodosCuotas("2026-11-28T15:00:00-03:00", 28, 3, 100000);
  assert.equal(cuotas28[0].periodoResumen, "2026-11");
  assert.equal(cuotas28[1].periodoResumen, "2026-12");
  assert.equal(cuotas28[2].periodoResumen, "2027-01");
  assert.equal(cuotas28[0].importeCuota, 33334);
  assert.equal(cuotas28[1].importeCuota, 33333);
  assert.equal(cuotas28[2].importeCuota, 33333);
  assert.equal(
    cuotas28.reduce((a, c) => a + c.importeCuota, 0),
    100000
  );

  const cuotas29 = calcularPeriodosCuotas("2026-11-29T15:00:00-03:00", 28, 3, 100000);
  assert.equal(cuotas29[0].periodoResumen, "2026-12");
  assert.equal(cuotas29[1].periodoResumen, "2027-01");
  assert.equal(cuotas29[2].periodoResumen, "2027-02");
  ok("Regla de corte día 28 vs día 29 y división exacta al centavo (resto en Cuota 1) verificados");

  // 11. Privacidad de tarjetas: rechaza PAN completo y CVV
  await expectApiError(
    () =>
      crearTarjeta(admin, {
        nombre: "Visa Test",
        marca: "Visa",
        ultimos4: "4532123456789012",
        diaCierre: 28,
        diaVencimiento: 8
      }),
    422,
    "VALIDACION",
    "tarjeta con PAN 16 dígitos"
  );
  await expectApiError(
    () =>
      crearTarjeta(admin, {
        nombre: "Visa Test",
        marca: "Visa",
        ultimos4: "1234",
        cvv: "123",
        diaCierre: 28,
        diaVencimiento: 8
      }),
    422,
    "VALIDACION",
    "tarjeta con campo extra CVV"
  );
  ok("Privacidad de tarjetas (Regla 11): PAN completo y CVV rechazados con 422 VALIDACION");

  // 12. Cierres de Variable de Mercadería (sobrante a ahorro + exceso con alerta activa)
  const cierres = await db.select().from(cierresMercaderia).all();
  const cierreSobrante = cierres.find((c) => c.resultado === "sobrante_a_ahorro");
  const cierreExceso = cierres.find((c) => c.resultado === "exceso_alerta");
  assert.ok(cierreSobrante, "Debe existir un cierre con sobrante_a_ahorro");
  assert.ok(cierreExceso, "Debe existir un cierre con exceso_alerta");

  const ahorroSobrante = await db
    .select()
    .from(ahorrosMovimientos)
    .where(eq(ahorrosMovimientos.tipo, "sobrante_mercaderia"))
    .get();
  assert.ok(ahorroSobrante, "El sobrante de mercadería debe acreditarse en ahorros_movimientos");
  assert.equal(ahorroSobrante.importe, cierreSobrante.diferencia);

  const insumosActual = await obtenerInsumosNuevaFactura(admin, getPeriodoActualAR());
  assert.ok(
    insumosActual.alertaExcesoAnterior &&
      insumosActual.alertaExcesoAnterior.montoExceso === Math.abs(cierreExceso.diferencia),
    "La alerta de exceso anterior debe precargarse en los insumos del período actual"
  );
  ok("Cierre Variable de Mercadería verificado: sobrante acreditado a Ahorro + alerta de exceso activa");

  // 13. Integridad de categorías: 409 CATEGORIA_EN_USO
  const primeraCat = await db.select().from(categorias).limit(1).get();
  assert.ok(primeraCat);
  await expectApiError(
    () => actualizarCategoria(admin, primeraCat.id, { activa: false }),
    409,
    "CATEGORIA_EN_USO",
    "desactivar categoría con productos activos"
  );
  ok("Integridad referencial de categorías: 409 CATEGORIA_EN_USO verificado");

  // 14. Rollback atómico en checkout de supermercado con 2do ítem inválido
  const comprasAntes = await db
    .select({ cnt: sql<number>`count(*)`.mapWith(Number) })
    .from(comprasSuper)
    .get();
  const prodSnapAntes = await db
    .select()
    .from(productos)
    .where(eq(productos.id, primerProd.id))
    .get();
  await expectApiError(
    () =>
      confirmarCompraSupermercado(admin, {
        comercio: "Rollback Test",
        items: [
          { productoId: primerProd.id, cantidad: 2, precioUnitario: 999900 },
          { productoId: 999999, cantidad: 1, precioUnitario: 10000 }
        ],
        pago: { modalidad: "contado", medioContado: "efectivo" }
      }),
    404,
    "NO_ENCONTRADO",
    "checkout atómico con 2do producto inexistente"
  );
  const comprasDespues = await db
    .select({ cnt: sql<number>`count(*)`.mapWith(Number) })
    .from(comprasSuper)
    .get();
  const prodSnapDespues = await db
    .select()
    .from(productos)
    .where(eq(productos.id, primerProd.id))
    .get();
  assert.equal(comprasAntes?.cnt, comprasDespues?.cnt);
  assert.equal(prodSnapAntes?.existencia, prodSnapDespues?.existencia);
  assert.equal(prodSnapAntes?.ultimoPrecio, prodSnapDespues?.ultimoPrecio);
  ok("Atomicidad de Supermercado: fallo en 2do ítem hace rollback total de stock, precio y compra");

  // 15. Regla calendario: prohibido agendar fechas anteriores a hoy (422 FECHA_PASADA)
  await expectApiError(
    () =>
      crearEventoCalendario(admin, {
        titulo: "Fecha pasada prohibida",
        tipo: "evento_familiar",
        dia: 15,
        mes: 1,
        anio: 2020
      }),
    422,
    "FECHA_PASADA",
    "agendar fecha pasada en calendario"
  );
  ok("Regla de Calendario Familiar: 422 FECHA_PASADA al intentar agendar fechas anteriores a hoy");

  console.log(`\nTODAS LAS VERIFICACIONES PASARON (${passed}/${passed}) ✅`);
  client.close();
}

verify().catch((err) => {
  console.error("\nFALLO EN VERIFICACIÓN DE INVARIANTES:", err);
  client.close();
  process.exit(1);
});
