/* ==========================================================================
   Familia Manca · SIGFAF — Datos Iniciales Realistas del Hogar (Argentina)
   ========================================================================== */

window.SIGFAF_INITIAL_DATA = function createInitialData() {
  const productosBase = [
    // 1. Almacén (12)
    ["ALM-001", "Aceite de Girasol 1.5 L", 1, 1, 2, 365000, true],
    ["ALM-002", "Yerba Mate Tradicional 1 kg", 1, 1, 2, 435000, true],
    ["ALM-003", "Arroz Largo Fino 1 kg", 1, 4, 2, 215000, true],
    ["ALM-004", "Fideos Tallarín / Tirabuzón 500 g", 1, 3, 2, 148000, true],
    ["ALM-005", "Harina de Trigo 000 1 kg", 1, 0, 1, 135000, true],
    ["ALM-006", "Puré de Tomate Tetrabrik 520 g", 1, 5, 2, 129000, true],
    ["ALM-007", "Azúcar Blanca Común 1 kg", 1, 2, 1, 142000, true],
    ["ALM-008", "Café Molido 500 g", 1, 1, 1, 890000, true],
    ["ALM-009", "Sal Fina Paquete 500 g", 1, 3, 1, 98000, true],
    ["ALM-010", "Atún al Natural Lata 170 g", 1, 4, 1, 295000, true],
    ["ALM-011", "Lentejas Secas 400 g", 1, 3, 1, 185000, true],
    ["ALM-012", "Galletitas de Agua Pack x3", 1, 4, 2, 240000, true],
    // 2. Lácteos y Frescos (8)
    ["LAC-001", "Leche Entera Larga Vida 1 L", 2, 2, 4, 172000, true],
    ["LAC-002", "Queso Cremoso Fracción 1 kg", 2, 2, 1, 940000, true],
    ["LAC-003", "Manteca 200 g", 2, 2, 1, 310000, true],
    ["LAC-004", "Yogur Firme Vainilla Pack x2", 2, 4, 2, 235000, true],
    ["LAC-005", "Queso Rallado Sobre 150 g", 2, 3, 1, 310000, true],
    ["LAC-006", "Dulce de Leche Clásico 400 g", 2, 3, 1, 275000, true],
    ["LAC-007", "Crema de Leche 200 ml", 2, 2, 0, 245000, true],
    ["LAC-008", "Tapas de Empanadas / Tarta", 2, 3, 1, 190000, true],
    // 3. Carnes y Granja (6)
    ["CAR-001", "Docena de Huevos Blancos x12", 3, 0, 1, 380000, true],
    ["CAR-002", "Suprema de Pollo Bandeja 1 kg", 3, 2, 1, 780000, true],
    ["CAR-003", "Carne Picada Especial 1 kg", 3, 3, 1, 860000, true],
    ["CAR-004", "Milanesas Preparadas 1 kg", 3, 3, 1, 920000, true],
    ["CAR-005", "Corte Vacuno Horno 1 kg", 3, 2, 0, 1050000, true],
    ["CAR-006", "Jamón Cocido Feteado 200 g", 3, 3, 1, 330000, true],
    // 4. Verdulería y Frutas (6)
    ["VER-001", "Bolsa de Papa Cepillada 2 kg", 4, 2, 1, 260000, true],
    ["VER-002", "Cebolla Blanca Malla 1 kg", 4, 3, 1, 175000, true],
    ["VER-003", "Tomate Redondo 1 kg", 4, 3, 1, 280000, true],
    ["VER-004", "Zanahoria 1 kg", 4, 3, 1, 140000, true],
    ["VER-005", "Banana Ecuador 1 kg", 4, 3, 1, 260000, true],
    ["VER-006", "Manzana Roja 1 kg", 4, 4, 1, 290000, true],
    // 5. Bebidas (4)
    ["BEB-001", "Agua Mineral sin Gas Bidón 6 L", 5, 3, 2, 295000, true],
    ["BEB-002", "Gaseosa Cola Familiar 2.25 L", 5, 2, 0, 340000, true],
    ["BEB-003", "Té en Saquitos Caja x50", 5, 3, 1, 195000, true],
    ["BEB-004", "Jugo de Naranja 1 L", 5, 3, 1, 210000, true],
    // 6. Limpieza y Perfumería (6)
    ["LIM-001", "Papel Higiénico Doble Hoja x4", 6, 1, 2, 415000, true],
    ["LIM-002", "Detergente Lavavajillas 500 ml", 6, 3, 1, 225000, true],
    ["LIM-003", "Jabón Líquido Ropa 3 L", 6, 3, 1, 980000, true],
    ["LIM-004", "Rollo de Cocina Absorbente x3", 6, 3, 1, 330000, true],
    ["LIM-005", "Lavandina Concentrada 2 L", 6, 3, 1, 220000, true],
    ["LIM-006", "Pasta Dental / Jabón Tocador", 6, 4, 1, 270000, true]
  ];

  const productos = productosBase.map((p, idx) => ({
    id: idx + 1, codigo: p[0], nombre: p[1], categoriaId: p[2],
    existencia: p[3], stockMinimo: p[4], ultimoPrecio: p[5], habitualSuper: p[6], activo: true
  }));

  let movId = 100;
  const movimientosStock = [];
  productos.forEach(prod => {
    const inicial = prod.existencia + 2;
    movimientosStock.push({
      id: movId++, productoId: prod.id, tipo: "stock_inicial", cantidad: inicial,
      existenciaResultante: inicial, motivo: "Inventario inicial de la alacena",
      compraSuperId: null, usuarioId: 1, fecha: "02/11/2026 10:00"
    });
    movimientosStock.push({
      id: movId++, productoId: prod.id, tipo: "consumo", cantidad: -2,
      existenciaResultante: prod.existencia, motivo: "Consumo diario en casa",
      compraSuperId: null, usuarioId: prod.id % 2 === 0 ? 3 : 2, fecha: "27/11/2026 20:15"
    });
  });

  return {
    configuracion: {
      nombreHogar: "Familia Manca",
      diaAdministracion: 5,
      cierreTarjetasDefault: 28,
      presupuestoMercaderiaDefault: 42000000,
      moneda: "ARS",
      zonaHoraria: "America/Argentina/Buenos_Aires",
      fechaActualSimulada: "2026-11-29"
    },

    usuarios: [
      { id: 1, nombre: "Carlos Manca", email: "carlos@manca.familia", rol: "admin", activo: true, avatar: "CM", ultimoAcceso: "Hoy · 21:45", createdAt: "2026-09-01T12:00:00Z" },
      { id: 2, nombre: "Laura Manca", email: "laura@manca.familia", rol: "cogestor", activo: true, avatar: "LM", ultimoAcceso: "Hoy · 19:10", createdAt: "2026-09-01T12:05:00Z" },
      { id: 3, nombre: "Lucas Manca", email: "lucas@manca.familia", rol: "integrante", activo: true, avatar: "Lu", ultimoAcceso: "Hoy · 14:22", createdAt: "2026-09-01T12:10:00Z" },
      { id: 4, nombre: "Sofía Manca", email: "sofia@manca.familia", rol: "integrante", activo: false, avatar: "SM", ultimoAcceso: "12/10/2026", createdAt: "2026-09-05T15:00:00Z" }
    ],

    categorias: [
      { id: 1, nombre: "Almacén", orden: 1, activa: true, icono: "package" },
      { id: 2, nombre: "Lácteos y Frescos", orden: 2, activa: true, icono: "milk" },
      { id: 3, nombre: "Carnes y Granja", orden: 3, activa: true, icono: "beef" },
      { id: 4, nombre: "Verdulería y Frutas", orden: 4, activa: true, icono: "apple" },
      { id: 5, nombre: "Bebidas", orden: 5, activa: true, icono: "cup-soda" },
      { id: 6, nombre: "Limpieza y Perfumería", orden: 6, activa: true, icono: "sparkles" }
    ],

    productos,
    movimientosStock,

    tarjetas: [
      { id: 1, nombre: "Visa Galicia Familia Manca", marca: "Visa", ultimos4: "4821", diaCierre: 28, diaVencimiento: 8, activa: true, color: "from-emerald-800 to-stone-900" },
      { id: 2, nombre: "Mastercard BBVA Hogar", marca: "Mastercard", ultimos4: "9104", diaCierre: 28, diaVencimiento: 10, activa: true, color: "from-amber-800 to-stone-900" }
    ],

    cuotasTarjeta: [
      { id: 1, tarjetaId: 1, gastoVarioId: 1, numeroCuota: 3, totalCuotas: 6, periodoResumen: "2026-11", importeCuota: 8500000, descripcion: "Arreglo Heladera de Cocina", fechaCompra: "14/09/2026", activa: true },
      { id: 2, tarjetaId: 1, gastoVarioId: 1, numeroCuota: 4, totalCuotas: 6, periodoResumen: "2026-12", importeCuota: 8500000, descripcion: "Arreglo Heladera de Cocina", fechaCompra: "14/09/2026", activa: true },
      { id: 3, tarjetaId: 1, gastoVarioId: 2, numeroCuota: 1, totalCuotas: 3, periodoResumen: "2026-11", importeCuota: 4666668, descripcion: "Zapatillas de Lucas (compra 28/11 — entró en Nov)", fechaCompra: "28/11/2026", activa: true },
      { id: 4, tarjetaId: 1, gastoVarioId: 2, numeroCuota: 2, totalCuotas: 3, periodoResumen: "2026-12", importeCuota: 4666666, descripcion: "Zapatillas de Lucas (compra 28/11)", fechaCompra: "28/11/2026", activa: true },
      { id: 5, tarjetaId: 1, gastoVarioId: 2, numeroCuota: 3, totalCuotas: 3, periodoResumen: "2027-01", importeCuota: 4666666, descripcion: "Zapatillas de Lucas (compra 28/11)", fechaCompra: "28/11/2026", activa: true },
      { id: 6, tarjetaId: 1, gastoVarioId: 4, numeroCuota: 1, totalCuotas: 3, periodoResumen: "2026-12", importeCuota: 6200000, descripcion: "Mayorista Limpieza SUP-00014 (compra 29/11 → pasa a Dic)", fechaCompra: "29/11/2026", activa: true },
      { id: 7, tarjetaId: 1, gastoVarioId: 4, numeroCuota: 2, totalCuotas: 3, periodoResumen: "2027-01", importeCuota: 6200000, descripcion: "Mayorista Limpieza SUP-00014 (compra 29/11)", fechaCompra: "29/11/2026", activa: true },
      { id: 8, tarjetaId: 1, gastoVarioId: 4, numeroCuota: 3, totalCuotas: 3, periodoResumen: "2027-02", importeCuota: 6200000, descripcion: "Mayorista Limpieza SUP-00014 (compra 29/11)", fechaCompra: "29/11/2026", activa: true },
      { id: 9, tarjetaId: 2, gastoVarioId: 3, numeroCuota: 2, totalCuotas: 3, periodoResumen: "2026-11", importeCuota: 5400000, descripcion: "Farmacia y Óptica Familiar", fechaCompra: "18/10/2026", activa: true },
      { id: 10, tarjetaId: 2, gastoVarioId: 3, numeroCuota: 3, totalCuotas: 3, periodoResumen: "2026-12", importeCuota: 5400000, descripcion: "Farmacia y Óptica Familiar", fechaCompra: "18/10/2026", activa: true }
    ],

    ingresos: [
      { id: 1, periodo: "2026-11", fecha: "03/11/2026", descripcion: "Sueldo Carlos Manca", fuente: "Sueldo mensual", importe: 135000000, usuarioId: 1, activo: true },
      { id: 2, periodo: "2026-11", fecha: "04/11/2026", descripcion: "Sueldo Laura Manca", fuente: "Sueldo mensual", importe: 112000000, usuarioId: 2, activo: true },
      { id: 3, periodo: "2026-11", fecha: "12/11/2026", descripcion: "Trabajo extra fin de semana", fuente: "Ingreso extra", importe: 18000000, usuarioId: 1, activo: true },
      { id: 4, periodo: "2026-10", fecha: "04/10/2026", descripcion: "Ingresos Familia Manca Octubre", fuente: "Sueldos del hogar", importe: 242000000, usuarioId: 1, activo: true },
      { id: 5, periodo: "2026-09", fecha: "04/09/2026", descripcion: "Ingresos Familia Manca Septiembre", fuente: "Sueldos del hogar", importe: 235000000, usuarioId: 1, activo: true }
    ],

    gastosFijos: [
      { id: 1, nombre: "Alquiler de la casa", categoria: "Vivienda", importeBase: 52000000, diaVencimiento: 8, activo: true },
      { id: 2, nombre: "Expensas y tasas", categoria: "Vivienda", importeBase: 11500000, diaVencimiento: 10, activo: true },
      { id: 3, nombre: "Luz y Gas Natural", categoria: "Servicios", importeBase: 7800000, diaVencimiento: 12, activo: true },
      { id: 4, nombre: "Internet y Celulares", categoria: "Servicios", importeBase: 5400000, diaVencimiento: 9, activo: true },
      { id: 5, nombre: "Colegio de los chicos", categoria: "Educación", importeBase: 16500000, diaVencimiento: 10, activo: true },
      { id: 6, nombre: "Obra Social / Prepaga", categoria: "Salud", importeBase: 14800000, diaVencimiento: 15, activo: true }
    ],

    gastosVarios: [
      { id: 1, periodo: "2026-09", fecha: "14/09/2026", descripcion: "Arreglo Heladera de Cocina", importe: 51000000, modalidadPago: "credito", medioContado: null, tarjetaId: 1, cantidadCuotas: 6, compraSuperId: null, usuarioId: 1, activo: true },
      { id: 2, periodo: "2026-11", fecha: "28/11/2026", descripcion: "Zapatillas de Lucas (3 cuotas)", importe: 14000000, modalidadPago: "credito", medioContado: null, tarjetaId: 1, cantidadCuotas: 3, compraSuperId: null, usuarioId: 2, activo: true },
      { id: 3, periodo: "2026-10", fecha: "18/10/2026", descripcion: "Farmacia y Óptica Familiar", importe: 16200000, modalidadPago: "credito", medioContado: null, tarjetaId: 2, cantidadCuotas: 3, compraSuperId: null, usuarioId: 2, activo: true },
      { id: 4, periodo: "2026-11", fecha: "29/11/2026", descripcion: "Compra Súper SUP-00014 Mayorista (3 cuotas)", importe: 18600000, modalidadPago: "credito", medioContado: null, tarjetaId: 1, cantidadCuotas: 3, compraSuperId: 3, usuarioId: 1, activo: true },
      { id: 5, periodo: "2026-11", fecha: "16/11/2026", descripcion: "Regalo Cumpleaños Abuela Rosa + Torta", importe: 4800000, modalidadPago: "contado", medioContado: "transferencia", tarjetaId: null, cantidadCuotas: 1, compraSuperId: null, usuarioId: 2, activo: true },
      { id: 6, periodo: "2026-11", fecha: "21/11/2026", descripcion: "Ferretería (Arreglo canilla cocina)", importe: 2200000, modalidadPago: "contado", medioContado: "efectivo", tarjetaId: null, cantidadCuotas: 1, compraSuperId: null, usuarioId: 1, activo: true }
    ],

    ahorrosMovimientos: [
      { id: 1, periodo: "2026-09", fecha: "05/09/2026", tipo: "aporte_factura", importe: 22000000, descripcion: "Ahorro separado en cuentas de Septiembre", facturaId: 1, usuarioId: 1 },
      { id: 2, periodo: "2026-09", fecha: "30/09/2026", tipo: "sobrante_mercaderia", importe: 3450000, descripcion: "Sobrante de Mercadería de Septiembre (pasó solo a ahorros)", facturaId: 1, usuarioId: 1 },
      { id: 3, periodo: "2026-10", fecha: "05/10/2026", tipo: "aporte_factura", importe: 20000000, descripcion: "Ahorro separado en cuentas de Octubre", facturaId: 3, usuarioId: 1 },
      { id: 4, periodo: "2026-10", fecha: "22/10/2026", tipo: "aporte_manual", importe: 6500000, descripcion: "Reintegro del banco guardado en la reserva", facturaId: null, usuarioId: 2 },
      { id: 5, periodo: "2026-11", fecha: "05/11/2026", tipo: "aporte_factura", importe: 25000000, descripcion: "Ahorro separado en cuentas de Noviembre", facturaId: 4, usuarioId: 1 }
    ],

    cierresMercaderia: [
      { id: 1, periodo: "2026-09", facturaId: 1, presupuesto: 38000000, gastadoContado: 34550000, gastadoCreditoInformativo: 9200000, diferencia: 3450000, resultado: "sobrante_a_ahorro", alertaAplicadaEnFacturaId: null, fechaCierre: "30/09/2026 21:15", usuarioId: 1 },
      { id: 2, periodo: "2026-10", facturaId: 3, presupuesto: 40000000, gastadoContado: 42840000, gastadoCreditoInformativo: 12000000, diferencia: -2840000, resultado: "exceso_alerta", alertaAplicadaEnFacturaId: null, fechaCierre: "31/10/2026 20:40", usuarioId: 1 }
    ],

    facturasMensuales: [
      {
        id: 1, numeroFormateado: "0001-00000001", periodo: "2026-09", fechaEmision: "05/09/2026",
        totalIngresos: 235000000, totalGastosFijos: 102000000, totalTarjetasYVarios: 21500000, totalCumpleanos: 3000000,
        presupuestoMercaderia: 38000000, descuentoExcesoAnterior: 0, ahorroPlanificado: 22000000, sobranteNeto: 48500000,
        estado: "emitida", cierreMercaderiaEstado: "cerrado", motivoAnulacion: null, usuarioId: 1,
        renglones: [
          { grupo: "ingreso", descripcion: "Ingresos Familia Manca Septiembre", importe: 235000000 },
          { grupo: "gasto_fijo", descripcion: "Alquiler + Expensas + Servicios + Colegio + Salud", importe: 102000000 },
          { grupo: "tarjeta", descripcion: "Resumen Visa + Mastercard Septiembre", importe: 21500000 },
          { grupo: "cumpleanos", descripcion: "Aniversario Familiar", importe: 3000000 },
          { grupo: "mercaderia", descripcion: "Presupuesto Mercadería (Contado)", importe: 38000000 },
          { grupo: "ahorro", descripcion: "Ahorro Mensual Separado", importe: 22000000 }
        ]
      },
      {
        id: 2, numeroFormateado: "0001-00000002", periodo: "2026-10", fechaEmision: "04/10/2026",
        totalIngresos: 242000000, totalGastosFijos: 96500000, totalTarjetasYVarios: 24000000, totalCumpleanos: 0,
        presupuestoMercaderia: 40000000, descuentoExcesoAnterior: 0, ahorroPlanificado: 20000000, sobranteNeto: 61500000,
        estado: "anulada", cierreMercaderiaEstado: "cerrado",
        motivoAnulacion: "Faltó incluir el aumento de expensas de Octubre ($ 115.000).", usuarioId: 1, renglones: []
      },
      {
        id: 3, numeroFormateado: "0001-00000003", periodo: "2026-10", fechaEmision: "05/10/2026",
        totalIngresos: 242000000, totalGastosFijos: 106000000, totalTarjetasYVarios: 24000000, totalCumpleanos: 0,
        presupuestoMercaderia: 40000000, descuentoExcesoAnterior: 0, ahorroPlanificado: 20000000, sobranteNeto: 52000000,
        estado: "emitida", cierreMercaderiaEstado: "cerrado", motivoAnulacion: null, usuarioId: 1,
        renglones: [
          { grupo: "ingreso", descripcion: "Ingresos Familia Manca Octubre", importe: 242000000 },
          { grupo: "gasto_fijo", descripcion: "Alquiler + Expensas + Servicios + Colegio + Salud", importe: 106000000 },
          { grupo: "tarjeta", descripcion: "Resumen Visa + Mastercard Octubre", importe: 24000000 },
          { grupo: "mercaderia", descripcion: "Presupuesto Mercadería (Contado)", importe: 40000000 },
          { grupo: "ahorro", descripcion: "Ahorro Mensual Separado", importe: 20000000 }
        ]
      },
      {
        id: 4, numeroFormateado: "0001-00000004", periodo: "2026-11", fechaEmision: "05/11/2026",
        totalIngresos: 265000000, totalGastosFijos: 108000000, totalTarjetasYVarios: 25566668, totalCumpleanos: 8500000,
        presupuestoMercaderia: 42000000, descuentoExcesoAnterior: 0, ahorroPlanificado: 25000000, sobranteNeto: 55933332,
        estado: "emitida", cierreMercaderiaEstado: "abierto", motivoAnulacion: null, usuarioId: 1,
        renglones: [
          { grupo: "ingreso", descripcion: "Sueldo Carlos ($ 1.350.000) + Sueldo Laura ($ 1.120.000) + Extra ($ 180.000)", importe: 265000000 },
          { grupo: "gasto_fijo", descripcion: "Alquiler de la casa", importe: 52000000 },
          { grupo: "gasto_fijo", descripcion: "Expensas y tasas", importe: 11500000 },
          { grupo: "gasto_fijo", descripcion: "Luz y Gas Natural", importe: 7800000 },
          { grupo: "gasto_fijo", descripcion: "Internet y Celulares", importe: 5400000 },
          { grupo: "gasto_fijo", descripcion: "Colegio de los chicos", importe: 16500000 },
          { grupo: "gasto_fijo", descripcion: "Obra Social / Prepaga", importe: 14800000 },
          { grupo: "tarjeta", descripcion: "Resumen Visa Galicia (*4821) — Noviembre", importe: 13166668 },
          { grupo: "tarjeta", descripcion: "Resumen Mastercard BBVA (*9104) — Noviembre", importe: 5400000 },
          { grupo: "gasto_vario", descripcion: "Gastos varios al contado (Regalo + Ferretería)", importe: 7000000 },
          { grupo: "cumpleanos", descripcion: "Cumpleaños de Noviembre (Abuela Rosa + Sobrino Mateo)", importe: 8500000 },
          { grupo: "mercaderia", descripcion: "Variable de Mercadería del mes (compras al contado)", importe: 42000000 },
          { grupo: "ahorro", descripcion: "Ahorro mensual guardado en reserva familiar", importe: 25000000 }
        ]
      }
    ],

    comprasSuper: [
      {
        id: 1, numeroFormateado: "SUP-00011", periodo: "2026-11", fecha: "07/11/2026 11:20", comercio: "Supermercado Coto",
        total: 15840000, modalidadPago: "contado", medioContado: "debito", tarjetaId: null, cantidadCuotas: 1,
        estado: "confirmada", motivoAnulacion: null, usuarioId: 1,
        items: [
          { productoId: 1, descripcion: "Aceite de Girasol 1.5 L", cantidad: 3, precioUnitario: 360000, subtotal: 1080000 },
          { productoId: 3, descripcion: "Arroz Largo Fino 1 kg", cantidad: 4, precioUnitario: 210000, subtotal: 840000 },
          { productoId: 22, descripcion: "Suprema de Pollo Bandeja 1 kg", cantidad: 6, precioUnitario: 760000, subtotal: 4560000 },
          { productoId: 23, descripcion: "Carne Picada Especial 1 kg", cantidad: 6, precioUnitario: 840000, subtotal: 5040000 },
          { productoId: 39, descripcion: "Jabón Líquido Ropa 3 L", cantidad: 2, precioUnitario: 960000, subtotal: 1920000 },
          { productoId: 14, descripcion: "Queso Cremoso Fracción 1 kg", cantidad: 2, precioUnitario: 1200000, subtotal: 2400000 }
        ]
      },
      {
        id: 2, numeroFormateado: "SUP-00012", periodo: "2026-11", fecha: "15/11/2026 18:40", comercio: "Supermercado Vea",
        total: 13960000, modalidadPago: "contado", medioContado: "billetera_virtual", tarjetaId: null, cantidadCuotas: 1,
        estado: "confirmada", motivoAnulacion: null, usuarioId: 2,
        items: [
          { productoId: 13, descripcion: "Leche Entera Larga Vida 1 L", cantidad: 10, precioUnitario: 172000, subtotal: 1720000 },
          { productoId: 2, descripcion: "Yerba Mate Tradicional 1 kg", cantidad: 4, precioUnitario: 435000, subtotal: 1740000 },
          { productoId: 8, descripcion: "Café Molido 500 g", cantidad: 2, precioUnitario: 890000, subtotal: 1780000 },
          { productoId: 22, descripcion: "Suprema de Pollo Bandeja 1 kg", cantidad: 5, precioUnitario: 780000, subtotal: 3900000 },
          { productoId: 23, descripcion: "Carne Picada Especial 1 kg", cantidad: 4, precioUnitario: 860000, subtotal: 3440000 },
          { productoId: 33, descripcion: "Agua Mineral sin Gas Bidón 6 L", cantidad: 2, precioUnitario: 295000, subtotal: 590000 },
          { productoId: 16, descripcion: "Yogur Firme Vainilla Pack x2", cantidad: 3, precioUnitario: 263333, subtotal: 790000 }
        ]
      },
      {
        id: 3, numeroFormateado: "SUP-00014", periodo: "2026-11", fecha: "29/11/2026 11:15", comercio: "Mayorista Makro (Limpieza)",
        total: 18600000, modalidadPago: "credito", medioContado: null, tarjetaId: 1, cantidadCuotas: 3,
        estado: "confirmada", motivoAnulacion: null, usuarioId: 1,
        items: [
          { productoId: 39, descripcion: "Jabón Líquido Ropa 3 L", cantidad: 10, precioUnitario: 980000, subtotal: 9800000 },
          { productoId: 40, descripcion: "Rollo de Cocina Absorbente x3", cantidad: 16, precioUnitario: 330000, subtotal: 5280000 },
          { productoId: 38, descripcion: "Detergente Lavavajillas 500 ml", cantidad: 16, precioUnitario: 220000, subtotal: 3520000 }
        ]
      }
    ],

    carritoSuper: {
      1: { seleccionado: true, cantidad: 2, precioUnitario: 365000 },
      2: { seleccionado: true, cantidad: 2, precioUnitario: 435000 },
      5: { seleccionado: true, cantidad: 2, precioUnitario: 135000 },
      13: { seleccionado: true, cantidad: 6, precioUnitario: 172000 },
      21: { seleccionado: true, cantidad: 2, precioUnitario: 380000 },
      37: { seleccionado: true, cantidad: 2, precioUnitario: 415000 }
    },

    // Cumpleaños y fechas de la Familia Manca repartidos a lo largo de todo el año
    eventosCalendario: [
      { id: 10, titulo: "Cumpleaños Carlos Manca", tipo: "cumpleanos", dia: 19, mes: 1, anio: null, montoEstimado: 6500000, activo: true },
      { id: 11, titulo: "Inicio de Clases / Útiles", tipo: "evento_familiar", dia: 24, mes: 2, anio: 2026, montoEstimado: 9000000, activo: true },
      { id: 5, titulo: "Cumpleaños Lucas Manca", tipo: "cumpleanos", dia: 9, mes: 3, anio: null, montoEstimado: 6000000, activo: true },
      { id: 12, titulo: "Almuerzo Pascuas en Familia", tipo: "evento_familiar", dia: 5, mes: 4, anio: 2026, montoEstimado: 5500000, activo: true },
      { id: 13, titulo: "Cumpleaños Sofía Manca", tipo: "cumpleanos", dia: 16, mes: 5, anio: null, montoEstimado: 6000000, activo: true },
      { id: 14, titulo: "Día del Padre (Asado Manca)", tipo: "evento_familiar", dia: 21, mes: 6, anio: 2026, montoEstimado: 5000000, activo: true },
      { id: 15, titulo: "Vacaciones de Invierno", tipo: "recordatorio", dia: 13, mes: 7, anio: 2026, montoEstimado: 8000000, activo: true },
      { id: 16, titulo: "Día de la Niñez", tipo: "evento_familiar", dia: 16, mes: 8, anio: 2026, montoEstimado: 4500000, activo: true },
      { id: 17, titulo: "Aniversario Carlos y Laura", tipo: "evento_familiar", dia: 12, mes: 9, anio: null, montoEstimado: 5500000, activo: true },
      { id: 18, titulo: "Día de la Madre", tipo: "evento_familiar", dia: 18, mes: 10, anio: 2026, montoEstimado: 6000000, activo: true },
      { id: 1, titulo: "Cumpleaños Abuela Rosa", tipo: "cumpleanos", dia: 14, mes: 11, anio: null, montoEstimado: 5000000, activo: true },
      { id: 2, titulo: "Cumpleaños Sobrino Mateo", tipo: "cumpleanos", dia: 25, mes: 11, anio: null, montoEstimado: 3500000, activo: true },
      { id: 6, titulo: "Renovación Seguro del Hogar", tipo: "recordatorio", dia: 20, mes: 11, anio: 2026, montoEstimado: 0, activo: true },
      { id: 3, titulo: "Cena Fin de Curso", tipo: "evento_familiar", dia: 18, mes: 12, anio: 2026, montoEstimado: 6000000, activo: true },
      { id: 4, titulo: "Cumpleaños Laura Manca", tipo: "cumpleanos", dia: 22, mes: 12, anio: null, montoEstimado: 7500000, activo: true }
    ],

    libroMovimientos: [
      { id: 501, fecha: "29/11/2026 11:15", periodo: "2026-11", modulo: "Supermercado", tipo: "compra_super_credito", descripcion: "Compra SUP-00014 Mayorista Makro (Visa *4821 en 3 cuotas — pasa a Dic)", importe: -18600000, referenciaTipo: "compras_super", referenciaId: 3, usuarioId: 1 },
      { id: 500, fecha: "28/11/2026 19:20", periodo: "2026-11", modulo: "Tarjetas / Varios", tipo: "gasto_vario_credito", descripcion: "Zapatillas de Lucas (Visa *4821 en 3 cuotas — entró en Nov)", importe: -14000000, referenciaTipo: "gastos_varios", referenciaId: 2, usuarioId: 2 },
      { id: 499, fecha: "21/11/2026 16:05", periodo: "2026-11", modulo: "Finanzas", tipo: "gasto_vario_contado", descripcion: "Ferretería (Arreglo canilla cocina) — Efectivo", importe: -2200000, referenciaTipo: "gastos_varios", referenciaId: 6, usuarioId: 1 },
      { id: 498, fecha: "16/11/2026 12:30", periodo: "2026-11", modulo: "Finanzas", tipo: "gasto_vario_contado", descripcion: "Regalo Cumpleaños Abuela Rosa + Torta — Transferencia", importe: -4800000, referenciaTipo: "gastos_varios", referenciaId: 5, usuarioId: 2 },
      { id: 497, fecha: "15/11/2026 18:40", periodo: "2026-11", modulo: "Supermercado", tipo: "compra_super_contado", descripcion: "Compra SUP-00012 Supermercado Vea — Contado (Billetera Virtual)", importe: -13960000, referenciaTipo: "compras_super", referenciaId: 2, usuarioId: 2 },
      { id: 496, fecha: "12/11/2026 10:15", periodo: "2026-11", modulo: "Finanzas", tipo: "ingreso", descripcion: "Trabajo extra fin de semana", importe: 18000000, referenciaTipo: "ingresos", referenciaId: 3, usuarioId: 1 },
      { id: 495, fecha: "07/11/2026 11:20", periodo: "2026-11", modulo: "Supermercado", tipo: "compra_super_contado", descripcion: "Compra SUP-00011 Supermercado Coto — Contado (Débito)", importe: -15840000, referenciaTipo: "compras_super", referenciaId: 1, usuarioId: 1 },
      { id: 494, fecha: "05/11/2026 20:05", periodo: "2026-11", modulo: "Ahorros", tipo: "aporte_factura", descripcion: "Ahorro mensual guardado (Factura 0001-00000004)", importe: 25000000, referenciaTipo: "facturas_mensuales", referenciaId: 4, usuarioId: 1 },
      { id: 493, fecha: "05/11/2026 20:05", periodo: "2026-11", modulo: "Facturas", tipo: "emision_factura", descripcion: "Emisión Cuentas Mensuales Familia Manca 0001-00000004 (Nov 2026)", importe: 265000000, referenciaTipo: "facturas_mensuales", referenciaId: 4, usuarioId: 1 },
      { id: 492, fecha: "04/11/2026 09:30", periodo: "2026-11", modulo: "Finanzas", tipo: "ingreso", descripcion: "Sueldo Laura Manca", importe: 112000000, referenciaTipo: "ingresos", referenciaId: 2, usuarioId: 2 },
      { id: 491, fecha: "03/11/2026 09:10", periodo: "2026-11", modulo: "Finanzas", tipo: "ingreso", descripcion: "Sueldo Carlos Manca", importe: 135000000, referenciaTipo: "ingresos", referenciaId: 1, usuarioId: 1 },
      { id: 490, fecha: "31/10/2026 20:40", periodo: "2026-10", modulo: "Facturas", tipo: "cierre_mercaderia_exceso", descripcion: "Cierre Mercadería Octubre con exceso (-$ 28.400,00) → Aviso mes siguiente", importe: -2840000, referenciaTipo: "cierres_mercaderia", referenciaId: 2, usuarioId: 1 },
      { id: 489, fecha: "30/09/2026 21:15", periodo: "2026-09", modulo: "Ahorros", tipo: "sobrante_mercaderia", descripcion: "Sobrante de Mercadería de Septiembre pasado automáticamente a Ahorros", importe: 3450000, referenciaTipo: "cierres_mercaderia", referenciaId: 1, usuarioId: 1 }
    ],

    serieSeisMeses: [
      { periodo: "Jun", ingresos: 215000000, gastosTotales: 186000000, ahorroNeto: 29000000 },
      { periodo: "Jul", ingresos: 228000000, gastosTotales: 198000000, ahorroNeto: 30000000 },
      { periodo: "Ago", ingresos: 230000000, gastosTotales: 206000000, ahorroNeto: 24000000 },
      { periodo: "Sep", ingresos: 235000000, gastosTotales: 184050000, ahorroNeto: 25450000 },
      { periodo: "Oct", ingresos: 242000000, gastosTotales: 192840000, ahorroNeto: 26500000 },
      { periodo: "Nov", ingresos: 265000000, gastosTotales: 181866668, ahorroNeto: 25000000 }
    ]
  };
};
