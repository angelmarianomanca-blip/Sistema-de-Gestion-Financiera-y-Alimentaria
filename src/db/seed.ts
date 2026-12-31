import "dotenv/config";
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { client, db } from "./index";
import { facturasMensuales, productos, usuarios } from "./schema";
import {
  addMonthsToPeriodo,
  getPeriodoActualAR
} from "@/lib/format";
import type { AuthUser } from "@/lib/session";
import {
  actualizarConfiguracionFamiliar,
  crearUsuario
} from "@/services/usuarios.service";
import { crearCategoria } from "@/services/categorias.service";
import { crearProducto } from "@/services/productos.service";
import { registrarMovimientoStock } from "@/services/stock.service";
import { crearTarjeta } from "@/services/tarjetas.service";
import { crearEventoCalendario } from "@/services/calendario.service";
import { crearMovimientoFinanciero } from "@/services/finanzas.service";
import { confirmarCompraSupermercado } from "@/services/supermercado.service";
import {
  anularFacturaMensual,
  cerrarVariableMercaderia,
  emitirFacturaMensual
} from "@/services/facturas.service";

const PRODUCTOS_SEED: Array<{
  cat: string;
  nombre: string;
  min: number;
  init: number;
  precio: number;
  habitual?: boolean;
}> = [
  // Lácteos y Frescos (8)
  { cat: "Lácteos y Frescos", nombre: "Leche Entera Larga Vida 1L", min: 4, init: 3, precio: 185000 },
  { cat: "Lácteos y Frescos", nombre: "Yogur Bebible Vainilla 1L", min: 2, init: 3, precio: 245000 },
  { cat: "Lácteos y Frescos", nombre: "Queso Cremoso Horma x 500g", min: 1, init: 1, precio: 540000 },
  { cat: "Lácteos y Frescos", nombre: "Manteca Primer Premio 200g", min: 1, init: 2, precio: 295000 },
  { cat: "Lácteos y Frescos", nombre: "Queso Rallado Reggianito 120g", min: 1, init: 2, precio: 310000 },
  { cat: "Lácteos y Frescos", nombre: "Huevos Blancos Maple x 12", min: 2, init: 1, precio: 360000 },
  { cat: "Lácteos y Frescos", nombre: "Tapas de Empanadas Criollas x12", min: 1, init: 2, precio: 195000 },
  { cat: "Lácteos y Frescos", nombre: "Dulce de Leche Clásico 400g", min: 1, init: 2, precio: 270000 },

  // Almacén (10)
  { cat: "Almacén", nombre: "Yerba Mate Suave 1kg", min: 2, init: 2, precio: 420000 },
  { cat: "Almacén", nombre: "Aceite de Girasol 1.5L", min: 2, init: 1, precio: 390000 },
  { cat: "Almacén", nombre: "Arroz Largo Fino 1kg", min: 2, init: 4, precio: 235000 },
  { cat: "Almacén", nombre: "Fideos Tirabuzón 500g", min: 3, init: 5, precio: 145000 },
  { cat: "Almacén", nombre: "Fideos Tallarines 500g", min: 2, init: 4, precio: 145000 },
  { cat: "Almacén", nombre: "Puré de Tomate Tetrabrik 520g", min: 3, init: 3, precio: 120000 },
  { cat: "Almacén", nombre: "Harina de Trigo 0000 1kg", min: 2, init: 3, precio: 135000 },
  { cat: "Almacén", nombre: "Azúcar Común Tipo A 1kg", min: 2, init: 3, precio: 140000 },
  { cat: "Almacén", nombre: "Pan Lactal Integral Grande", min: 1, init: 2, precio: 345000 },
  { cat: "Almacén", nombre: "Galletitas de Agua Pack x3", min: 2, init: 4, precio: 265000 },

  // Carnicería y Pollería (6)
  { cat: "Carnicería y Pollería", nombre: "Milanesas de Nalga x 1kg", min: 2, init: 2, precio: 1080000 },
  { cat: "Carnicería y Pollería", nombre: "Pechuga de Pollo Fresca x 1kg", min: 2, init: 3, precio: 690000 },
  { cat: "Carnicería y Pollería", nombre: "Carne Picada Especial x 1kg", min: 1, init: 2, precio: 890000 },
  { cat: "Carnicería y Pollería", nombre: "Asado de Tira x 1kg", min: 1, init: 2, precio: 1150000 },
  { cat: "Carnicería y Pollería", nombre: "Bondiola de Cerdo x 1kg", min: 1, init: 2, precio: 820000 },
  { cat: "Carnicería y Pollería", nombre: "Patitas de Pollo Rebozadas 400g", min: 1, init: 2, precio: 420000 },

  // Verdulería y Frutas (6)
  { cat: "Verdulería y Frutas", nombre: "Papa Negra Cepillada x 2kg", min: 1, init: 2, precio: 240000 },
  { cat: "Verdulería y Frutas", nombre: "Cebolla Común x 1kg", min: 1, init: 2, precio: 160000 },
  { cat: "Verdulería y Frutas", nombre: "Tomate Perita x 1kg", min: 1, init: 1, precio: 290000 },
  { cat: "Verdulería y Frutas", nombre: "Banana Ecuador x 1kg", min: 1, init: 2, precio: 260000 },
  { cat: "Verdulería y Frutas", nombre: "Manzana Roja x 1kg", min: 1, init: 2, precio: 280000 },
  { cat: "Verdulería y Frutas", nombre: "Zanahoria Fresca x 1kg", min: 1, init: 2, precio: 150000 },

  // Limpieza del Hogar (6)
  { cat: "Limpieza del Hogar", nombre: "Jabón Líquido Ropa Baja Espuma 3L", min: 1, init: 1, precio: 920000 },
  { cat: "Limpieza del Hogar", nombre: "Detergente Vajilla Concentrado 750ml", min: 1, init: 2, precio: 295000 },
  { cat: "Limpieza del Hogar", nombre: "Lavandina Clásica 2L", min: 1, init: 2, precio: 195000 },
  { cat: "Limpieza del Hogar", nombre: "Rollo de Cocina Absorbente x3", min: 2, init: 2, precio: 310000 },
  { cat: "Limpieza del Hogar", nombre: "Bolsas de Residuos 60x90 x10", min: 1, init: 2, precio: 215000 },
  { cat: "Limpieza del Hogar", nombre: "Limpiador Pisos Lavanda 1.8L", min: 1, init: 2, precio: 280000 },

  // Higiene y Bebidas (6)
  { cat: "Higiene y Bebidas", nombre: "Papel Higiénico Doble Hoja x4", min: 2, init: 1, precio: 580000 },
  { cat: "Higiene y Bebidas", nombre: "Shampoo Familiar 400ml", min: 1, init: 2, precio: 460000 },
  { cat: "Higiene y Bebidas", nombre: "Pasta Dental Triple Acción 90g", min: 2, init: 2, precio: 275000 },
  { cat: "Higiene y Bebidas", nombre: "Jabón de Tocador Pack x3", min: 1, init: 2, precio: 290000 },
  { cat: "Higiene y Bebidas", nombre: "Agua Mineral Sin Gas 6x2L", min: 2, init: 2, precio: 640000 },
  { cat: "Higiene y Bebidas", nombre: "Café Molido Torrado 500g", min: 1, init: 2, precio: 690000 }
];

async function runSeed() {
  console.log("SIGFAF v1.0 — Iniciando seed idempotente vía servicios de dominio...");

  const url = process.env.DATABASE_URL || "file:./local.db";
  if (url.startsWith("file:")) {
    await client.execute("PRAGMA foreign_keys = ON;");
    await client.execute("PRAGMA busy_timeout = 5000;");
  }

  // Verificación de idempotencia: si ya fue poblado, salir limpio sin duplicar
  const existingAdmin = await db
    .select()
    .from(usuarios)
    .where(eq(usuarios.email, "admin@familia.test"))
    .get();
  const prodCountRow = await db
    .select({ cnt: sql<number>`count(*)`.mapWith(Number) })
    .from(productos)
    .get();
  const facCountRow = await db
    .select({ cnt: sql<number>`count(*)`.mapWith(Number) })
    .from(facturasMensuales)
    .get();

  if (
    existingAdmin &&
    (prodCountRow?.cnt ?? 0) >= 40 &&
    (facCountRow?.cnt ?? 0) >= 2
  ) {
    console.log(
      "Seed ya aplicado previamente (idempotencia confirmada: sin duplicados)."
    );
    client.close();
    return;
  }

  // 1. Bootstrap del administrador inicial + creación de roles vía crearUsuario()
  let adminRow = existingAdmin;
  if (!adminRow) {
    const hash = await bcrypt.hash("Familia2026!", 10);
    adminRow = await db
      .insert(usuarios)
      .values({
        email: "admin@familia.test",
        nombre: "Carlos Manca",
        passwordHash: hash,
        rol: "admin",
        activo: true
      })
      .returning()
      .get();
  }

  const adminUser: AuthUser = {
    id: adminRow.id,
    hogarId: adminRow.hogarId,
    email: adminRow.email,
    nombre: adminRow.nombre,
    rol: adminRow.rol,
    activo: true
  };

  let cogestorRow = await db
    .select()
    .from(usuarios)
    .where(eq(usuarios.email, "cogestor@familia.test"))
    .get();
  if (!cogestorRow) {
    const created = await crearUsuario(adminUser, {
      nombre: "Laura Manca",
      email: "cogestor@familia.test",
      password: "Familia2026!",
      rol: "cogestor"
    });
    cogestorRow = { ...created, hogarId: adminUser.hogarId, passwordHash: "" };
  }
  const cogestorUser: AuthUser = {
    id: cogestorRow.id,
    hogarId: cogestorRow.hogarId,
    email: cogestorRow.email,
    nombre: cogestorRow.nombre,
    rol: "cogestor",
    activo: true
  };

  let integranteRow = await db
    .select()
    .from(usuarios)
    .where(eq(usuarios.email, "integrante@familia.test"))
    .get();
  if (!integranteRow) {
    const created = await crearUsuario(adminUser, {
      nombre: "Lucas Manca",
      email: "integrante@familia.test",
      password: "Familia2026!",
      rol: "integrante"
    });
    integranteRow = { ...created, hogarId: adminUser.hogarId, passwordHash: "" };
  }
  const integranteUser: AuthUser = {
    id: integranteRow.id,
    hogarId: integranteRow.hogarId,
    email: integranteRow.email,
    nombre: integranteRow.nombre,
    rol: "integrante",
    activo: true
  };

  // 2. Configuración familiar global
  await actualizarConfiguracionFamiliar(adminUser, {
    nombreHogar: "Familia Manca",
    diaAdministracion: 5,
    presupuestoMercaderiaDefault: 42000000
  });

  // 3. 6 Categorías vía crearCategoria()
  const catNames = [
    "Lácteos y Frescos",
    "Almacén",
    "Carnicería y Pollería",
    "Verdulería y Frutas",
    "Limpieza del Hogar",
    "Higiene y Bebidas"
  ];
  const catIdByName = new Map<string, number>();
  for (let i = 0; i < catNames.length; i++) {
    const cat = await crearCategoria(adminUser, {
      nombre: catNames[i],
      orden: i + 1
    });
    catIdByName.set(cat.nombre, cat.id);
  }

  // 4. 42 Productos habituales vía crearProducto() (stock inicial por moverStock)
  const prodByName = new Map<string, { id: number; precio: number }>();
  for (const p of PRODUCTOS_SEED) {
    const created = await crearProducto(adminUser, {
      nombre: p.nombre,
      categoriaId: catIdByName.get(p.cat)!,
      stockMinimo: p.min,
      stockInicial: p.init,
      ultimoPrecio: p.precio,
      habitualSuper: p.habitual ?? true
    });
    prodByName.set(created.nombre, { id: created.id, precio: created.ultimoPrecio });
  }

  // 5. Tarjetas familiares vía crearTarjeta() (sin PAN ni CVV)
  const visa = await crearTarjeta(adminUser, {
    nombre: "Visa Galicia",
    marca: "Visa",
    ultimos4: "4821",
    diaCierre: 28,
    diaVencimiento: 8
  });
  const master = await crearTarjeta(adminUser, {
    nombre: "Mastercard BBVA",
    marca: "Mastercard",
    ultimos4: "9104",
    diaCierre: 28,
    diaVencimiento: 10
  });

  // 6. 6 Gastos Fijos recurrentes vía crearMovimientoFinanciero()
  const fijosSeed = [
    { nombre: "Alquiler Departamento", categoria: "Vivienda", importeBase: 52000000, diaVencimiento: 5 },
    { nombre: "Expensas Consorcio", categoria: "Vivienda", importeBase: 11500000, diaVencimiento: 10 },
    { nombre: "Luz y Gas", categoria: "Servicios", importeBase: 6800000, diaVencimiento: 14 },
    { nombre: "Internet Fibra + Celulares", categoria: "Servicios", importeBase: 5800000, diaVencimiento: 12 },
    { nombre: "Colegio Lucas", categoria: "Educación", importeBase: 14500000, diaVencimiento: 8 },
    { nombre: "Obra Social Familiar", categoria: "Salud", importeBase: 13200000, diaVencimiento: 15 }
  ];
  const gastosFijosCreados: Array<{ id: number; nombre: string; importeBase: number }> = [];
  for (const gf of fijosSeed) {
    const created = (await crearMovimientoFinanciero(adminUser, {
      entidad: "gasto_fijo",
      ...gf
    })) as { id: number; nombre: string; importeBase: number };
    gastosFijosCreados.push(created);
  }

  // 7. Cumpleaños y eventos en calendario (distribuidos en el año + mes actual)
  const perActual = getPeriodoActualAR();
  const [anioActual, mesActual] = perActual.split("-").map(Number);
  const perSiguiente = addMonthsToPeriodo(perActual, 1);
  const [, mesSiguiente] = perSiguiente.split("-").map(Number);

  const eventosSeed = [
    { titulo: "Cumpleaños Abuela Rosa", tipo: "cumpleanos" as const, dia: 14, mes: mesActual, montoEstimado: 6500000 },
    { titulo: "Cena Aniversario Carlos y Laura", tipo: "evento_familiar" as const, dia: 22, mes: mesActual, anio: anioActual, montoEstimado: 5500000 },
    { titulo: "Cumpleaños Lucas Manca", tipo: "cumpleanos" as const, dia: 18, mes: mesSiguiente, montoEstimado: 9500000 },
    { titulo: "Cumpleaños Laura Manca", tipo: "cumpleanos" as const, dia: 9, mes: 3, montoEstimado: 7000000 },
    { titulo: "Cumpleaños Carlos Manca", tipo: "cumpleanos" as const, dia: 24, mes: 6, montoEstimado: 7000000 },
    { titulo: "Cumpleaños Tío Martín", tipo: "cumpleanos" as const, dia: 12, mes: 8, montoEstimado: 4500000 },
    { titulo: "Día de la Familia y Asado", tipo: "cumpleanos" as const, dia: 19, mes: 10, montoEstimado: 6000000 }
  ];
  for (const ev of eventosSeed) {
    await crearEventoCalendario(adminUser, {
      ...ev,
      permitirFechaPasadaSeed: true
    });
  }

  // 8. Historia de 6 meses para gráficos analíticos sin huecos
  const perM5 = addMonthsToPeriodo(perActual, -5);
  const perM4 = addMonthsToPeriodo(perActual, -4);
  const perM3 = addMonthsToPeriodo(perActual, -3);
  const perM2 = addMonthsToPeriodo(perActual, -2);
  const perM1 = addMonthsToPeriodo(perActual, -1);

  for (const [perHist, ingC, ingL, varioC, aho] of [
    [perM5, 122000000, 74000000, 14500000, 14000000],
    [perM4, 126000000, 76000000, 16200000, 15000000],
    [perM3, 130000000, 79000000, 13800000, 16000000]
  ] as const) {
    await crearMovimientoFinanciero(adminUser, {
      entidad: "ingreso",
      periodo: perHist,
      fecha: `${perHist}-03T10:00:00-03:00`,
      descripcion: "Sueldo mensual Carlos",
      fuente: "Sueldo",
      importe: ingC
    });
    await crearMovimientoFinanciero(cogestorUser, {
      entidad: "ingreso",
      periodo: perHist,
      fecha: `${perHist}-04T10:00:00-03:00`,
      descripcion: "Honorarios Laura",
      fuente: "Honorarios",
      importe: ingL
    });
    await crearMovimientoFinanciero(adminUser, {
      entidad: "gasto_vario",
      fecha: `${perHist}-15T14:00:00-03:00`,
      descripcion: "Gastos hogar y mantenimiento",
      importe: varioC,
      modalidadPago: "contado",
      medioContado: "debito",
      cantidadCuotas: 1
    });
    await crearMovimientoFinanciero(adminUser, {
      entidad: "ahorro",
      periodo: perHist,
      fecha: `${perHist}-06T12:00:00-03:00`,
      tipo: "aporte_manual",
      importe: aho,
      descripcion: `Ahorro mensual reservado (${perHist})`
    });
  }

  // Helper de productos para tickets de supermercado
  const item = (nombre: string, cantidad: number, precioOverride?: number) => {
    const p = prodByName.get(nombre)!;
    return {
      productoId: p.id,
      cantidad,
      precioUnitario: precioOverride ?? p.precio
    };
  };

  // ==========================================================================
  // PERÍODO perM2: CERRADO CON SOBRANTE -> AHORRO AUTOMÁTICO
  // ==========================================================================
  await crearMovimientoFinanciero(adminUser, {
    entidad: "ingreso",
    periodo: perM2,
    fecha: `${perM2}-03T09:00:00-03:00`,
    descripcion: "Sueldo mensual Carlos",
    fuente: "Sueldo",
    importe: 135000000
  });
  await crearMovimientoFinanciero(cogestorUser, {
    entidad: "ingreso",
    periodo: perM2,
    fecha: `${perM2}-04T11:00:00-03:00`,
    descripcion: "Honorarios Laura",
    fuente: "Honorarios",
    importe: 82000000
  });
  await crearMovimientoFinanciero(cogestorUser, {
    entidad: "gasto_vario",
    fecha: `${perM2}-12T17:00:00-03:00`,
    descripcion: "Indumentaria deportiva Lucas",
    importe: 9600000,
    modalidadPago: "credito",
    tarjetaId: visa.id,
    cantidadCuotas: 3
  });

  const facM2 = await emitirFacturaMensual(adminUser, {
    periodo: perM2,
    gastosFijos: gastosFijosCreados.map((g) => ({
      gastoFijoId: g.id,
      descripcion: g.nombre,
      importe: g.importeBase
    })),
    partidaCumpleanos: 4500000,
    presupuestoMercaderia: 40000000,
    aplicarDescuentoExcesoAnterior: false,
    ahorroPlanificado: 18000000,
    fechaEmision: `${perM2}-05T19:00:00-03:00`
  });

  // Compras súper contado en perM2 sumando $ 338.000 -> Sobrante de $ 62.000 a Ahorro
  await confirmarCompraSupermercado(cogestorUser, {
    fecha: `${perM2}-08T18:30:00-03:00`,
    comercio: "Coto",
    items: [
      item("Leche Entera Larga Vida 1L", 12, 180000),
      item("Yerba Mate Suave 1kg", 4, 410000),
      item("Aceite de Girasol 1.5L", 4, 385000),
      item("Milanesas de Nalga x 1kg", 6, 1050000),
      item("Pechuga de Pollo Fresca x 1kg", 6, 680000),
      item("Jabón Líquido Ropa Baja Espuma 3L", 2, 910000),
      item("Papel Higiénico Doble Hoja x4", 4, 570000),
      item("Agua Mineral Sin Gas 6x2L", 4, 620000)
    ],
    pago: { modalidad: "contado", medioContado: "debito" }
  });
  await confirmarCompraSupermercado(adminUser, {
    fecha: `${perM2}-20T11:15:00-03:00`,
    comercio: "Carrefour",
    items: [
      item("Asado de Tira x 1kg", 4, 1120000),
      item("Carne Picada Especial x 1kg", 4, 880000),
      item("Queso Cremoso Horma x 500g", 4, 530000),
      item("Arroz Largo Fino 1kg", 6, 230000),
      item("Fideos Tirabuzón 500g", 8, 145000),
      item("Café Molido Torrado 500g", 4, 685000)
    ],
    pago: { modalidad: "contado", medioContado: "transferencia" }
  });

  await cerrarVariableMercaderia(adminUser, facM2.factura.id, {
    fechaCierre: `${perM2}-28T21:00:00-03:00`
  });

  // ==========================================================================
  // PERÍODO perM1: FACTURA ANULADA + REEMITIDA + EXCESO (ALERTA ACTIVA PARA perActual)
  // ==========================================================================
  await crearMovimientoFinanciero(adminUser, {
    entidad: "ingreso",
    periodo: perM1,
    fecha: `${perM1}-03T09:00:00-03:00`,
    descripcion: "Sueldo mensual Carlos",
    fuente: "Sueldo",
    importe: 140000000
  });
  await crearMovimientoFinanciero(cogestorUser, {
    entidad: "ingreso",
    periodo: perM1,
    fecha: `${perM1}-04T10:30:00-03:00`,
    descripcion: "Honorarios Laura",
    fuente: "Honorarios",
    importe: 85000000
  });

  // Compra crédito el día 20 de perM1 (entra en perM1, perActual, perActual+1)
  await crearMovimientoFinanciero(adminUser, {
    entidad: "gasto_vario",
    fecha: `${perM1}-20T16:00:00-03:00`,
    descripcion: "Service anual aire acondicionado",
    importe: 12000000,
    modalidadPago: "credito",
    tarjetaId: master.id,
    cantidadCuotas: 3
  });

  // Compra crédito el DÍA 29 de perM1 -> Corte día 28 => Cuota 1 cae en perActual!
  await crearMovimientoFinanciero(cogestorUser, {
    entidad: "gasto_vario",
    fecha: `${perM1}-29T19:00:00-03:00`,
    descripcion: "Ropa de temporada (post cierre 28)",
    importe: 10500000,
    modalidadPago: "credito",
    tarjetaId: visa.id,
    cantidadCuotas: 3
  });

  // Emitir primera factura de perM1 y ANULARLA con motivo (RF-FM6)
  const facM1Anulada = await emitirFacturaMensual(adminUser, {
    periodo: perM1,
    gastosFijos: gastosFijosCreados.map((g) => ({
      gastoFijoId: g.id,
      descripcion: g.nombre,
      importe: g.importeBase
    })),
    partidaCumpleanos: 6000000,
    presupuestoMercaderia: 40000000,
    aplicarDescuentoExcesoAnterior: false,
    ahorroPlanificado: 16000000,
    fechaEmision: `${perM1}-05T18:00:00-03:00`
  });

  await anularFacturaMensual(adminUser, facM1Anulada.factura.id, {
    motivo: "Se omitió cargar el ingreso extra por bono trimestral de Laura."
  });

  // Cargar ingreso extra y reemitir la factura definitiva de perM1
  await crearMovimientoFinanciero(cogestorUser, {
    entidad: "ingreso",
    periodo: perM1,
    fecha: `${perM1}-05T18:30:00-03:00`,
    descripcion: "Bono trimestral Laura",
    fuente: "Extra",
    importe: 12000000
  });

  const facM1Def = await emitirFacturaMensual(adminUser, {
    periodo: perM1,
    gastosFijos: gastosFijosCreados.map((g) => ({
      gastoFijoId: g.id,
      descripcion: g.nombre,
      importe: g.importeBase
    })),
    partidaCumpleanos: 6000000,
    presupuestoMercaderia: 40000000,
    aplicarDescuentoExcesoAnterior: false,
    ahorroPlanificado: 18000000,
    fechaEmision: `${perM1}-05T19:30:00-03:00`
  });

  // Compras súper contado en perM1 superando $ 400.000 -> Exceso activo para perActual
  await confirmarCompraSupermercado(cogestorUser, {
    fecha: `${perM1}-09T17:45:00-03:00`,
    comercio: "Jumbo",
    items: [
      item("Milanesas de Nalga x 1kg", 8, 1080000),
      item("Asado de Tira x 1kg", 6, 1150000),
      item("Bondiola de Cerdo x 1kg", 4, 820000),
      item("Leche Entera Larga Vida 1L", 12, 185000),
      item("Jabón Líquido Ropa Baja Espuma 3L", 2, 920000)
    ],
    pago: { modalidad: "contado", medioContado: "debito" }
  });
  await confirmarCompraSupermercado(adminUser, {
    fecha: `${perM1}-22T12:10:00-03:00`,
    comercio: "Coto",
    items: [
      item("Pechuga de Pollo Fresca x 1kg", 8, 690000),
      item("Carne Picada Especial x 1kg", 5, 890000),
      item("Queso Cremoso Horma x 500g", 5, 540000),
      item("Yerba Mate Suave 1kg", 5, 420000),
      item("Aceite de Girasol 1.5L", 5, 390000),
      item("Café Molido Torrado 500g", 4, 690000)
    ],
    pago: { modalidad: "contado", medioContado: "efectivo" }
  });
  // Compra súper con tarjeta en perM1 (informativa, NO suma a exceso de Mercadería)
  await confirmarCompraSupermercado(cogestorUser, {
    fecha: `${perM1}-25T16:00:00-03:00`,
    comercio: "Día",
    items: [
      item("Papel Higiénico Doble Hoja x4", 4, 580000),
      item("Shampoo Familiar 400ml", 3, 460000),
      item("Agua Mineral Sin Gas 6x2L", 4, 640000)
    ],
    pago: { modalidad: "credito", tarjetaId: master.id, cuotas: 2 }
  });

  await cerrarVariableMercaderia(adminUser, facM1Def.factura.id, {
    fechaCierre: `${perM1}-30T21:00:00-03:00`
  });

  // ==========================================================================
  // PERÍODO ACTUAL perActual: EN CURSO (CON ALERTA DE EXCESO PENDIENTE DE perM1)
  // ==========================================================================
  await crearMovimientoFinanciero(adminUser, {
    entidad: "ingreso",
    periodo: perActual,
    fecha: `${perActual}-03T09:00:00-03:00`,
    descripcion: "Sueldo mensual Carlos",
    fuente: "Sueldo",
    importe: 145000000
  });
  await crearMovimientoFinanciero(cogestorUser, {
    entidad: "ingreso",
    periodo: perActual,
    fecha: `${perActual}-04T11:00:00-03:00`,
    descripcion: "Honorarios Laura",
    fuente: "Honorarios",
    importe: 89000000
  });

  await crearMovimientoFinanciero(cogestorUser, {
    entidad: "gasto_vario",
    fecha: `${perActual}-07T15:30:00-03:00`,
    descripcion: "Farmacia del Barrio",
    importe: 3450000,
    modalidadPago: "contado",
    medioContado: "billetera_virtual",
    cantidadCuotas: 1
  });

  // Regla corte día 28 demostrada en el período actual:
  // Día 28 -> Cuota 1 entra en perActual
  await crearMovimientoFinanciero(adminUser, {
    entidad: "gasto_vario",
    fecha: `${perActual}-28T14:00:00-03:00`,
    descripcion: "Zapatillas escolares Lucas (compra día 28)",
    importe: 9000000,
    modalidadPago: "credito",
    tarjetaId: visa.id,
    cantidadCuotas: 3
  });
  // Día 29 -> Cuota 1 pasa automáticamente a perActual + 1
  await crearMovimientoFinanciero(adminUser, {
    entidad: "gasto_vario",
    fecha: `${perActual}-29T18:30:00-03:00`,
    descripcion: "Licuadora cocina (compra día 29 -> mes próximo)",
    importe: 15000000,
    modalidadPago: "credito",
    tarjetaId: visa.id,
    cantidadCuotas: 3
  });

  // Compras de supermercado del período actual (Contado ~58% de $420k + Crédito informativo)
  await confirmarCompraSupermercado(cogestorUser, {
    fecha: `${perActual}-06T18:10:00-03:00`,
    comercio: "Coto",
    items: [
      item("Leche Entera Larga Vida 1L", 6, 185000),
      item("Yogur Bebible Vainilla 1L", 4, 245000),
      item("Milanesas de Nalga x 1kg", 4, 1080000),
      item("Pechuga de Pollo Fresca x 1kg", 4, 690000),
      item("Papa Negra Cepillada x 2kg", 3, 240000),
      item("Banana Ecuador x 1kg", 3, 260000),
      item("Manzana Roja x 1kg", 3, 280000),
      item("Pan Lactal Integral Grande", 4, 345000),
      item("Detergente Vajilla Concentrado 750ml", 2, 295000)
    ],
    pago: { modalidad: "contado", medioContado: "debito" }
  });
  await confirmarCompraSupermercado(adminUser, {
    fecha: `${perActual}-15T11:40:00-03:00`,
    comercio: "Carrefour",
    items: [
      item("Asado de Tira x 1kg", 4, 1150000),
      item("Bondiola de Cerdo x 1kg", 3, 820000),
      item("Carne Picada Especial x 1kg", 3, 890000),
      item("Queso Rallado Reggianito 120g", 3, 310000),
      item("Puré de Tomate Tetrabrik 520g", 6, 120000)
    ],
    pago: { modalidad: "contado", medioContado: "transferencia" }
  });
  await confirmarCompraSupermercado(cogestorUser, {
    fecha: `${perActual}-18T19:00:00-03:00`,
    comercio: "Makro Mayorista",
    items: [
      item("Agua Mineral Sin Gas 6x2L", 4, 640000),
      item("Rollo de Cocina Absorbente x3", 4, 310000),
      item("Lavandina Clásica 2L", 3, 195000)
    ],
    pago: { modalidad: "credito", tarjetaId: master.id, cuotas: 3 }
  });

  // 9. Consumos diarios (registrados por integrante y cogestor) + 1 Ajuste Rápido de Alacena
  // Dejan exactamente 7 productos en estado ROJO (faltantes) listos para Modo Supermercado
  const consumosParaFaltantes: Array<[string, number, AuthUser]> = [
    ["Leche Entera Larga Vida 1L", 30, integranteUser],
    ["Aceite de Girasol 1.5L", 9, cogestorUser],
    ["Huevos Blancos Maple x 12", 1, integranteUser],
    ["Papel Higiénico Doble Hoja x4", 8, cogestorUser],
    ["Tomate Perita x 1kg", 1, integranteUser],
    ["Yerba Mate Suave 1kg", 9, integranteUser],
    ["Jabón Líquido Ropa Baja Espuma 3L", 4, cogestorUser]
  ];
  for (const [nombre, cant, actor] of consumosParaFaltantes) {
    const p = prodByName.get(nombre)!;
    await registrarMovimientoStock(actor, p.id, {
      tipo: "consumo",
      cantidad: cant,
      motivo: "Consumo doméstico acumulado del período"
    });
  }

  // 1 Ajuste Rápido de Alacena por Co-gestor (sin impacto financiero)
  const arroz = prodByName.get("Arroz Largo Fino 1kg")!;
  await registrarMovimientoStock(cogestorUser, arroz.id, {
    tipo: "ajuste_alacena",
    nuevaExistenciaReal: 7,
    motivo: "Recuento físico de alacena (paquetes abiertos)"
  });

  console.log("Seed SIGFAF completado con éxito:");
  console.log("  - Usuarios: admin@familia.test / cogestor@familia.test / integrante@familia.test (clave: Familia2026!)");
  console.log("  - 6 categorías, 42 productos habituales (7 faltantes en rojo), 2 tarjetas, 6 gastos fijos");
  console.log("  - 2 períodos cerrados (sobrante->ahorro + exceso->alerta) + 1 factura anulada + período actual activo");

  client.close();
}

runSeed().catch((err) => {
  console.error("Error ejecutando seed:", err);
  process.exit(1);
});
