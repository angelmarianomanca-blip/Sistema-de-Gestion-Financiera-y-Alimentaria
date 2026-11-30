/* ==========================================================================
   SIGFAF v1.0 — Controlador Principal del Mockup Interactivo (17 Pantallas)
   Incluye: Router, Shell Híbrido (PC Sidebar + Celular PWA BottomNav), Modales,
   Reglas de Negocio en Vivo (Corte Día 28, Cierre Mercadería, moverStock) y Gráficos Canvas
   ========================================================================== */

window.App = (function () {
  const { MESES_NOMBRE, formatARS, formatARSCompact, nextPeriodo, getRoleMeta, brandLogo, icon, escapeHtml } = window.UI;

  const ALL_SCREENS = [
    { route: "/login", label: "1. /login · Inicio de Sesión + Roles" },
    { route: "/", label: "2. / · Tablero Bento + Alertas + Gráficos" },
    { route: "/finanzas", label: "3. /finanzas · Ingresos, Fijos, Varios y Ahorros" },
    { route: "/tarjetas", label: "4. /tarjetas · Tarjetas (Cierre Día 28)" },
    { route: "/tarjetas/[id]", label: "5. /tarjetas/[id] · Resumen Mensual y Cuotas" },
    { route: "/facturas", label: "6. /facturas · Listado Mensual Familiar" },
    { route: "/facturas/nueva", label: "7. /facturas/nueva · Emisión Vista Dividida" },
    { route: "/facturas/[id]", label: "8. /facturas/[id] · Comprobante A4 / PDF (CR-01)" },
    { route: "/stock", label: "9. /stock · Inventario Semáforo + Botones 44px" },
    { route: "/stock/[id]", label: "10. /stock/[id] · Ficha e Historial Stock" },
    { route: "/stock/categorias", label: "11. /stock/categorias · Categorías Alacena" },
    { route: "/supermercado", label: "12. /supermercado · Modo Súper + Sticky Bar" },
    { route: "/supermercado/historial", label: "13. /supermercado/historial · Tickets y Anulación" },
    { route: "/calendario", label: "14. /calendario · Cumpleaños, Día 28 y Pagos" },
    { route: "/movimientos", label: "15. /movimientos · Libro Diario Auditable" },
    { route: "/usuarios", label: "16. /usuarios · Usuarios RBAC + Config Hogar" },
    { route: "/perfil", label: "17. /perfil · Mi Perfil + Guía Instalación PWA" }
  ];

  let state = createFreshState();

  function createFreshState() {
    const data = window.SIGFAF_INITIAL_DATA();
    return {
      route: "/",
      device: window.innerWidth < 900 ? "mobile" : "desktop",
      darkMode: false,
      periodoActivo: "2026-11",
      currentUser: data.usuarios[0],
      mobileMenuOpen: false,
      finanzasTab: "ingresos",
      selectedTarjetaId: 1,
      tarjetaPeriodoResumen: "2026-11",
      selectedFacturaId: 4,
      selectedProductoId: 13,
      stockSearch: "",
      stockCategoriaFilter: "all",
      stockSoloFaltantes: false,
      superFilter: "todos",
      calendarioMes: 11,
      calendarioAnio: 2026,
      libroModuloFilter: "all",
      libroSearch: "",
      pwaGuideTab: "android",
      nuevaFacturaDraft: {
        periodo: "2026-12",
        aplicarExcesoAnterior: true,
        partidaCumpleanos: 13500000,
        presupuestoMercaderia: 42000000,
        ahorroPlanificado: 25000000,
        fijosSeleccionados: {}
      },
      data
    };
  }

  function getDashboardMetrics(periodo) {
    const d = state.data;
    const ingresosArr = d.ingresos.filter(i => i.activo && i.periodo === periodo);
    const ingresosMes = ingresosArr.reduce((a, b) => a + b.importe, 0);

    const facturaActiva = d.facturasMensuales.find(f => f.periodo === periodo && f.estado === "emitida") || null;
    const presupuestoMerc = facturaActiva ? facturaActiva.presupuestoMercaderia : d.configuracion.presupuestoMercaderiaDefault;

    const gastadoContado = d.comprasSuper
      .filter(c => c.estado === "confirmada" && c.periodo === periodo && c.modalidadPago === "contado")
      .reduce((a, c) => a + c.total, 0);

    const disponible = presupuestoMerc - gastadoContado;
    const porcentaje = presupuestoMerc > 0 ? (gastadoContado / presupuestoMerc) * 100 : 0;
    const ahorroAcumulado = d.ahorrosMovimientos.reduce((a, m) => a + m.importe, 0);

    const fijosTotal = facturaActiva
      ? facturaActiva.totalGastosFijos
      : d.gastosFijos.filter(g => g.activo).reduce((a, g) => a + g.importeBase, 0);
    const tarjetasTotal = d.cuotasTarjeta
      .filter(c => c.activa && c.periodoResumen === periodo)
      .reduce((a, c) => a + c.importeCuota, 0);
    const variosContado = d.gastosVarios
      .filter(g => g.activo && g.periodo === periodo && g.modalidadPago === "contado")
      .reduce((a, g) => a + g.importe, 0);
    const ahorroMes = facturaActiva ? facturaActiva.ahorroPlanificado : 25000000;

    const compromisosFactura = facturaActiva
      ? (facturaActiva.totalIngresos - facturaActiva.sobranteNeto)
      : (fijosTotal + tarjetasTotal + variosContado + presupuestoMerc + ahorroMes);

    const mesNum = Number(periodo.split("-")[1]);
    const cumpleanosMes = d.eventosCalendario.filter(e => e.activo && e.mes === mesNum);

    return {
      ingresosMes,
      cantIngresos: ingresosArr.length,
      compromisosFactura,
      facturaActiva,
      ahorroAcumulado,
      cumpleanosMes,
      mercaderia: { presupuesto: presupuestoMerc, gastadoContado, disponible, porcentaje },
      distribucion: [
        { label: "Gastos Fijos", valor: fijosTotal, color: "#0f766e" },
        { label: "Tarjetas / Cuotas", valor: tarjetasTotal, color: "#2563eb" },
        { label: "Mercadería Contado", valor: gastadoContado, color: "#d97706" },
        { label: "Gastos Varios Cont.", valor: variosContado, color: "#7c3aed" },
        { label: "Ahorro del Mes", valor: ahorroMes, color: "#16a34a" }
      ]
    };
  }

  function getVisualAlerts(periodo) {
    const d = state.data;
    const alertas = [];
    const faltantes = d.productos.filter(p => p.activo && p.existencia <= p.stockMinimo);
    if (faltantes.length > 0) {
      alertas.push({
        categoria: "Stock Crítico",
        severidad: "danger",
        titulo: `${faltantes.length} producto(s) en estado Faltante`,
        detalle: `Ej.: ${faltantes.slice(0, 3).map(p => p.nombre).join(", ")}${faltantes.length > 3 ? "..." : ""}.`,
        accionTexto: "Ir a Modo Súper",
        accionJs: "App.navigate('/supermercado')"
      });
    }
    const excesoPendiente = d.cierresMercaderia.find(c => c.resultado === "exceso_alerta" && !c.alertaAplicadaEnFacturaId);
    if (excesoPendiente) {
      alertas.push({
        categoria: "Alerta Descuento",
        severidad: "danger",
        titulo: `Exceso de Mercadería (${excesoPendiente.periodo}): ${formatARS(Math.abs(excesoPendiente.diferencia))}`,
        detalle: `Generada automáticamente al cerrar ${excesoPendiente.periodo} para descontar/prever en la liquidación siguiente.`,
        accionTexto: state.currentUser.rol === "admin" ? "Aplicar en Factura" : "Ver Facturas",
        accionJs: state.currentUser.rol === "admin" ? "App.navigate('/facturas/nueva')" : "App.navigate('/facturas')"
      });
    }
    alertas.push({
      categoria: "Administración / TC",
      severidad: "info",
      titulo: `Cierre Tarjetas día ${d.configuracion.cierreTarjetasDefault} ejecutado · Próx. Día Admin: ${d.configuracion.diaAdministracion}/12`,
      detalle: `Compras desde hoy (29/11) con Visa o Mastercard entran directamente en el resumen 2026-12.`,
      accionTexto: "Ver Tarjetas",
      accionJs: "App.navigate('/tarjetas')"
    });
    const mesNum = Number(periodo.split("-")[1]);
    const cumples = d.eventosCalendario.filter(e => e.activo && e.mes === mesNum);
    if (cumples.length > 0) {
      const sumaEst = cumples.reduce((a, e) => a + (e.montoEstimado || 0), 0);
      alertas.push({
        categoria: "Cumpleaños",
        severidad: "warning",
        titulo: `${cumples.length} evento(s) en el mes (${formatARSCompact(sumaEst)} previstos)`,
        detalle: cumples.map(c => `${c.dia}/${c.mes} ${c.titulo}`).join(" · "),
        accionTexto: "Calendario",
        accionJs: "App.navigate('/calendario')"
      });
    }
    return alertas;
  }

  function calculateNuevaFacturaPreview() {
    const draft = state.nuevaFacturaDraft;
    const p = draft.periodo;
    const ingresosCargados = state.data.ingresos.filter(i => i.activo && i.periodo === p).reduce((a, b) => a + b.importe, 0);
    const ingresos = ingresosCargados > 0 ? ingresosCargados : 265000000;
    const totalFijos = state.data.gastosFijos
      .filter(g => g.activo && draft.fijosSeleccionados[g.id] !== false)
      .reduce((a, g) => a + g.importeBase, 0);
    const cuotasMes = state.data.cuotasTarjeta.filter(c => c.activa && c.periodoResumen === p).reduce((a, c) => a + c.importeCuota, 0);
    const variosCont = state.data.gastosVarios.filter(g => g.activo && g.periodo === p && g.modalidadPago === "contado").reduce((a, g) => a + g.importe, 0);
    const excesoObj = state.data.cierresMercaderia.find(c => c.resultado === "exceso_alerta" && !c.alertaAplicadaEnFacturaId);
    const excesoPendienteMonto = excesoObj ? Math.abs(excesoObj.diferencia) : 2840000;
    const descuentoAplicado = draft.aplicarExcesoAnterior ? excesoPendienteMonto : 0;
    const mesNum = Number(p.split("-")[1]);
    const eventosMes = state.data.eventosCalendario.filter(e => e.activo && e.mes === mesNum);

    const sobranteNeto =
      ingresos - totalFijos - (cuotasMes + variosCont) - draft.partidaCumpleanos -
      draft.presupuestoMercaderia - descuentoAplicado - draft.ahorroPlanificado;

    const nextNum = state.data.facturasMensuales.length + 1;
    return {
      ingresos,
      totalFijos,
      tarjetasYVarios: cuotasMes + variosCont,
      excesoPendienteMonto,
      eventosMes,
      sobranteNeto,
      proximoNumero: `0001-${String(nextNum).padStart(8, "0")}`
    };
  }

  function getSuperCartSummary() {
    let itemsSeleccionados = 0, unidadesTotales = 0, totalCentavos = 0;
    state.data.productos.filter(p => p.activo).forEach(p => {
      const c = state.data.carritoSuper[p.id];
      if (c && c.seleccionado && c.cantidad > 0) {
        itemsSeleccionados += 1;
        unidadesTotales += c.cantidad;
        totalCentavos += c.cantidad * c.precioUnitario;
      }
    });
    return { itemsSeleccionados, unidadesTotales, totalCentavos };
  }

  function calcularPeriodosCuotas(fechaDDMMYYYY, diaCierre, cantidadCuotas, importeTotalCentavos) {
    const partes = fechaDDMMYYYY.split("/");
    const dia = Number(partes[0]) || 29;
    const mes = Number(partes[1]) || 11;
    const anio = Number(partes[2]) || 2026;
    let periodoBase = `${anio}-${String(mes).padStart(2, "0")}`;
    if (dia > diaCierre) periodoBase = nextPeriodo(periodoBase);
    const baseCuota = Math.floor(importeTotalCentavos / cantidadCuotas);
    const resto = importeTotalCentavos - baseCuota * cantidadCuotas;
    const resultado = [];
    let pActual = periodoBase;
    for (let i = 1; i <= cantidadCuotas; i++) {
      resultado.push({ numeroCuota: i, totalCuotas: cantidadCuotas, periodoResumen: pActual, importeCuota: i === 1 ? baseCuota + resto : baseCuota });
      pActual = nextPeriodo(pActual);
    }
    return resultado;
  }

  function registrarLibro(modulo, tipo, descripcion, importe, refTipo, refId) {
    const nextId = state.data.libroMovimientos.reduce((m, x) => Math.max(m, x.id), 500) + 1;
    state.data.libroMovimientos.unshift({
      id: nextId, fecha: "29/11/2026 22:45", periodo: state.periodoActivo,
      modulo, tipo, descripcion, importe, referenciaTipo: refTipo, referenciaId: refId, usuarioId: state.currentUser.id
    });
  }

  function getNavItemsForRole(rol) {
    return [
      { route: "/", label: "Inicio", icon: "home", roles: ["admin", "cogestor", "integrante"] },
      { route: "/finanzas", label: "Finanzas", icon: "wallet", roles: ["admin", "cogestor"] },
      { route: "/tarjetas", label: "Tarjetas", icon: "card", roles: ["admin", "cogestor"] },
      { route: "/facturas", label: "Facturas", icon: "receipt", roles: ["admin", "cogestor"] },
      { route: "/stock", label: "Stock", icon: "box", roles: ["admin", "cogestor", "integrante"] },
      { route: "/supermercado", label: "Modo Súper", icon: "cart", roles: ["admin", "cogestor", "integrante"] },
      { route: "/calendario", label: "Calendario", icon: "calendar", roles: ["admin", "cogestor", "integrante"] },
      { route: "/movimientos", label: "Movimientos", icon: "book", roles: ["admin", "cogestor"] },
      { route: "/usuarios", label: "Usuarios", icon: "users", roles: ["admin"] },
      { route: "/perfil", label: "Mi Perfil / PWA", icon: "user", roles: ["admin", "cogestor", "integrante"] }
    ].filter(i => i.roles.includes(rol));
  }

  function isRouteActive(navRoute, currentRoute) {
    if (navRoute === "/") return currentRoute === "/";
    return currentRoute === navRoute || currentRoute.startsWith(navRoute + "/");
  }

  function renderCurrentScreen() {
    switch (state.route) {
      case "/login": return window.ScreensDashboard.renderLogin(state);
      case "/": return window.ScreensDashboard.renderHome(state);
      case "/finanzas": return window.ScreensDashboard.renderFinanzas(state);
      case "/tarjetas": return window.ScreensTarjetasFacturas.renderTarjetas(state);
      case "/tarjetas/[id]": return window.ScreensTarjetasFacturas.renderTarjetaDetalle(state);
      case "/facturas": return window.ScreensTarjetasFacturas.renderFacturasList(state);
      case "/facturas/nueva": return window.ScreensTarjetasFacturas.renderNuevaFactura(state);
      case "/facturas/[id]": return window.ScreensTarjetasFacturas.renderFacturaDetalle(state);
      case "/stock": return window.ScreensStockSuper.renderStock(state);
      case "/stock/[id]": return window.ScreensStockSuper.renderProductoDetalle(state);
      case "/stock/categorias": return window.ScreensStockSuper.renderCategorias(state);
      case "/supermercado": return window.ScreensStockSuper.renderSupermercado(state);
      case "/supermercado/historial": return window.ScreensStockSuper.renderSuperHistorial(state);
      case "/calendario": return window.ScreensOtros.renderCalendario(state);
      case "/movimientos": return window.ScreensOtros.renderMovimientos(state);
      case "/usuarios": return window.ScreensOtros.renderUsuarios(state);
      case "/perfil": return window.ScreensOtros.renderPerfil(state);
      default: return window.ScreensDashboard.renderHome(state);
    }
  }

  function renderStudioBar() {
    return `
      <header id="studio-bar" class="no-print sticky top-0 z-40 bg-stone-900 text-stone-100 border-b border-stone-700 px-3 py-2">
        <div class="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-2.5 py-1 rounded-md bg-[#c2653c] text-white font-extrabold tracking-wide">FAMILIA MANCA · PROTOTIPO</span>
            <select onchange="App.navigate(this.value)" class="bg-stone-800 text-white border border-stone-600 rounded-md px-2.5 py-1.5 text-xs font-semibold max-w-[290px]">
              ${ALL_SCREENS.map(s => `<option value="${s.route}" ${s.route === state.route ? "selected" : ""}>${s.label}</option>`).join("")}
            </select>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <div class="inline-flex rounded-md overflow-hidden border border-stone-600">
              <button onclick="App.setDevice('desktop')" class="px-2.5 py-1 font-bold flex items-center gap-1 ${state.device === 'desktop' ? 'bg-[#2d6a57] text-white' : 'bg-stone-800 text-stone-300'}">${icon("monitor", 13)} Escritorio</button>
              <button onclick="App.setDevice('mobile')" class="px-2.5 py-1 font-bold flex items-center gap-1 ${state.device === 'mobile' ? 'bg-[#2d6a57] text-white' : 'bg-stone-800 text-stone-300'}">${icon("smartphone", 13)} Celular</button>
            </div>
            <select onchange="App.switchRole(this.value)" class="bg-stone-800 text-white border border-stone-600 rounded-md px-2 py-1 font-semibold">
              <option value="admin" ${state.currentUser.rol === "admin" ? "selected" : ""}>Carlos Manca (Admin)</option>
              <option value="cogestor" ${state.currentUser.rol === "cogestor" ? "selected" : ""}>Laura Manca (Co-gestor)</option>
              <option value="integrante" ${state.currentUser.rol === "integrante" ? "selected" : ""}>Lucas Manca (Integrante)</option>
            </select>
            <select onchange="App.setPeriodoActivo(this.value)" class="bg-slate-800 text-white border border-slate-600 rounded-md px-2 py-1 font-mono-num font-bold">
              <option value="2026-11" ${state.periodoActivo === "2026-11" ? "selected" : ""}>Período 2026-11 (Actual)</option>
              <option value="2026-10" ${state.periodoActivo === "2026-10" ? "selected" : ""}>Período 2026-10 (Exceso)</option>
              <option value="2026-09" ${state.periodoActivo === "2026-09" ? "selected" : ""}>Período 2026-09 (Sobrante)</option>
            </select>
            <button onclick="App.toggleTheme()" class="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600 font-semibold flex items-center gap-1">
              ${state.darkMode ? `${icon("sun", 13)} Claro` : `${icon("moon", 13)} Oscuro`}
            </button>
            <button onclick="App.resetDemoData()" title="Restaurar datos iniciales" class="px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-300">${icon("refresh", 13)}</button>
          </div>
        </div>
      </header>
    `;
  }

  function renderDesktopLayout(screenHtml) {
    if (state.route === "/login") return `<main id="main-viewport">${screenHtml}</main>`;
    const navItems = getNavItemsForRole(state.currentUser.rol);
    const alertasCount = getVisualAlerts(state.periodoActivo).length;
    const faltantesCount = state.data.productos.filter(p => p.activo && p.existencia <= p.stockMinimo).length;
    const rm = getRoleMeta(state.currentUser.rol);

    return `
      <div class="flex min-h-[calc(100vh-49px)]">
        <aside id="desktop-sidebar" class="w-64 shrink-0 bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] flex flex-col justify-between">
          <div class="p-4 space-y-5">
            <div onclick="App.navigate('/')" class="flex items-center gap-2.5 cursor-pointer px-1">
              ${brandLogo(38)}
              <div class="min-w-0">
                <div class="font-extrabold text-sm leading-tight tracking-tight truncate">${escapeHtml(state.data.configuracion.nombreHogar)}</div>
                <div class="text-[11px] text-[var(--text-muted)] truncate">Cuentas y Alacena</div>
              </div>
            </div>
            <nav class="space-y-1">
              ${navItems.map(item => {
                const active = isRouteActive(item.route, state.route);
                return `
                  <button onclick="App.navigate('${item.route}')" class="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    active ? "bg-[var(--primary)] text-white shadow-sm" : "text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-main)]"
                  }">
                    <span class="flex items-center gap-2.5">${icon(item.icon, 17)}<span>${item.label}</span></span>
                    ${item.route === "/stock" && faltantesCount > 0 ? `<span class="px-1.5 py-0.5 text-[10px] font-mono-num rounded-full ${active ? "bg-white/25 text-white" : "bg-[#c2653c] text-white"}">${faltantesCount}</span>` : ""}
                  </button>
                `;
              }).join("")}
            </nav>
          </div>
          <div class="p-4 border-t border-[var(--border-subtle)]">
            <div class="flex items-center gap-2.5">
              <div class="w-8 h-8 rounded-full bg-teal-700/15 text-teal-700 dark:text-teal-300 font-extrabold text-xs flex items-center justify-center">${state.currentUser.avatar}</div>
              <div class="min-w-0 flex-1">
                <div class="text-xs font-bold truncate">${escapeHtml(state.currentUser.nombre)}</div>
                <span class="s-badge ${rm.badge} text-[10px]">${rm.short}</span>
              </div>
              <button onclick="App.navigate('/login')" title="Cerrar sesión" class="s-btn s-btn-ghost p-1.5">${icon("logout", 15)}</button>
            </div>
          </div>
        </aside>
        <div class="flex-1 flex flex-col min-w-0">
          <header id="desktop-topbar" class="h-14 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] px-6 flex items-center justify-between gap-4">
            <div class="flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <span class="font-semibold text-[var(--text-main)]">${escapeHtml(state.data.configuracion.nombreHogar)}</span>
              <span>·</span>
              <span class="px-2 py-0.5 rounded-full s-muted font-mono-num text-[11px]">${state.route}</span>
            </div>
            <div class="flex items-center gap-3">
              <button onclick="App.navigate('/')" class="s-btn s-btn-outline py-1.5 px-3 text-xs">
                ${icon("bell", 15, "text-amber-500")} Alertas Visuales
                <span class="px-1.5 py-0.2 rounded-full bg-amber-500 text-white text-[11px] font-mono-num">${alertasCount}</span>
              </button>
              <button onclick="App.navigate('/perfil')" class="s-btn s-btn-outline py-1.5 px-3 text-xs">${icon("smartphone", 14)} PWA Instalable</button>
            </div>
          </header>
          <main id="main-viewport" class="flex-1 p-6 max-w-6xl w-full mx-auto">${screenHtml}</main>
        </div>
      </div>
    `;
  }

  function renderMobileLayout(screenHtml) {
    const alertasCount = getVisualAlerts(state.periodoActivo).length;
    const faltantesCount = state.data.productos.filter(p => p.activo && p.existencia <= p.stockMinimo).length;
    const navRoleItems = getNavItemsForRole(state.currentUser.rol);

    return `
      <div class="mobile-stage-bg">
        <div class="phone-frame">
          <div class="phone-notch">
            <span class="font-mono-num">22:35 · Familia Manca</span>
            <span>5G · 98%</span>
          </div>
          ${state.route !== "/login" ? `
            <div id="mobile-topbar" class="px-3.5 py-2.5 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] flex items-center justify-between shrink-0">
              <div onclick="App.navigate('/')" class="flex items-center gap-2 cursor-pointer">
                ${brandLogo(30)}
                <div>
                  <div class="text-xs font-extrabold leading-none">${escapeHtml(state.data.configuracion.nombreHogar)}</div>
                  <div class="text-[10px] text-[var(--text-muted)] mt-0.5">${state.periodoActivo} · ${escapeHtml(state.currentUser.nombre.split(" ")[0])}</div>
                </div>
              </div>
              <div class="flex items-center gap-1.5">
                <button onclick="App.navigate('/')" class="s-btn s-btn-outline py-1 px-2 text-xs">${icon("bell", 14, "text-amber-500")} <span class="font-mono-num">${alertasCount}</span></button>
                <button onclick="App.navigate('/login')" class="s-btn s-btn-ghost p-1.5">${icon("logout", 15)}</button>
              </div>
            </div>
          ` : ""}
          <div class="phone-scroll-area p-3.5">${screenHtml}</div>
          ${state.route !== "/login" ? `
            ${state.mobileMenuOpen ? `
              <div class="absolute inset-0 bg-black/50 z-30 flex flex-col justify-end" onclick="App.toggleMobileMenuSheet()">
                <div class="bg-[var(--bg-surface)] rounded-t-2xl p-4 space-y-3 border-t border-[var(--border-color)]" onclick="event.stopPropagation()">
                  <div class="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
                    <span class="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">Todos los módulos (${getRoleMeta(state.currentUser.rol).label})</span>
                    <button onclick="App.toggleMobileMenuSheet()" class="s-btn s-btn-ghost p-1">${icon("x", 16)}</button>
                  </div>
                  <div class="grid grid-cols-2 gap-2">
                    ${navRoleItems.map(i => `<button onclick="App.navigate('${i.route}')" class="s-btn s-btn-outline justify-start text-xs py-2.5">${icon(i.icon, 15)} ${i.label}</button>`).join("")}
                  </div>
                </div>
              </div>
            ` : ""}
            <nav id="mobile-bottom-nav" class="h-16 bg-[var(--bg-surface)] border-t border-[var(--border-color)] grid grid-cols-5 shrink-0 z-20">
              ${[
                { route: "/", label: "Inicio", icon: "home" },
                { route: "/stock", label: "Stock", icon: "box", badge: faltantesCount },
                { route: "/supermercado", label: "Súper", icon: "cart" },
                { route: "/calendario", label: "Calendario", icon: "calendar" }
              ].map(b => {
                const active = isRouteActive(b.route, state.route);
                return `
                  <button onclick="App.navigate('${b.route}')" class="relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${active ? "text-teal-700 dark:text-teal-400" : "text-[var(--text-muted)]"}">
                    ${icon(b.icon, 19)}
                    <span>${b.label}</span>
                    ${b.badge ? `<span class="absolute top-1.5 right-3 px-1 min-w-[16px] h-4 rounded-full bg-red-600 text-white text-[10px] font-mono-num flex items-center justify-center">${b.badge}</span>` : ""}
                  </button>
                `;
              }).join("")}
              <button onclick="App.toggleMobileMenuSheet()" class="flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${state.mobileMenuOpen ? "text-teal-700" : "text-[var(--text-muted)]"}">
                ${icon("menu", 19)}<span>Menú</span>
              </button>
            </nav>
          ` : ""}
        </div>
      </div>
    `;
  }

  function render() {
    const activeEl = document.activeElement;
    const activeTag = activeEl ? activeEl.tagName : null;
    const activePlaceholder = activeEl && activeEl.getAttribute ? activeEl.getAttribute("placeholder") : null;
    const selectionStart = activeEl && typeof activeEl.selectionStart === "number" ? activeEl.selectionStart : null;

    document.documentElement.classList.toggle("dark", state.darkMode);
    const screenHtml = renderCurrentScreen();
    const root = document.getElementById("app-root");
    root.innerHTML = renderStudioBar() + (state.device === "mobile" ? renderMobileLayout(screenHtml) : renderDesktopLayout(screenHtml));

    if (activeTag === "INPUT" && activePlaceholder) {
      const target = root.querySelector(`input[placeholder="${CSS.escape(activePlaceholder)}"]`);
      if (target) {
        target.focus();
        if (selectionStart !== null) { try { target.setSelectionRange(selectionStart, selectionStart); } catch (_) {} }
      }
    }
    if (state.route === "/" && state.currentUser.rol !== "integrante") {
      requestAnimationFrame(drawCharts);
    }
  }

  function drawCharts() {
    drawBarChart6Meses();
    drawDonutChartMes();
  }

  function drawBarChart6Meses() {
    const canvas = document.getElementById("chart-seis-meses");
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(300, rect.width || 520);
    const h = Number(canvas.getAttribute("height") || 220);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.height = h + "px";

    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const textColor = state.darkMode ? "#cbd5e1" : "#475569";
    const gridColor = state.darkMode ? "rgba(148,163,184,0.16)" : "rgba(148,163,184,0.28)";
    const series = state.data.serieSeisMeses;
    const maxVal = 280000000;
    const padLeft = 56, padRight = 14, padTop = 14, padBottom = 30;
    const chartW = w - padLeft - padRight;
    const chartH = h - padTop - padBottom;

    ctx.font = "600 10px Inter, sans-serif";
    ctx.fillStyle = textColor;
    for (let i = 0; i <= 4; i++) {
      const y = padTop + (chartH / 4) * i;
      const valM = ((maxVal * (4 - i)) / 4 / 100000000).toFixed(1);
      ctx.strokeStyle = gridColor;
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(w - padRight, y);
      ctx.stroke();
      ctx.fillText(`$${valM}M`, 6, y + 3);
    }

    const groupW = chartW / series.length;
    const barW = Math.min(18, (groupW - 16) / 3);
    series.forEach((item, idx) => {
      const gx = padLeft + idx * groupW + groupW / 2;
      const bars = [
        { val: item.ingresos, color: "#2d6a57" },
        { val: item.gastosTotales, color: "#c2653c" },
        { val: item.ahorroNeto, color: "#1f7a4c" }
      ];
      bars.forEach((b, bIdx) => {
        const bh = Math.max(3, (b.val / maxVal) * chartH);
        const bx = gx - (barW * 1.5) - 2 + bIdx * (barW + 2);
        const by = padTop + chartH - bh;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.roundRect(bx, by, barW, bh, [4, 4, 0, 0]);
        ctx.fill();
      });
      ctx.fillStyle = textColor;
      ctx.textAlign = "center";
      ctx.fillText(item.periodo, gx, h - 10);
      ctx.textAlign = "left";
    });
  }

  function drawDonutChartMes() {
    const canvas = document.getElementById("chart-distribucion");
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const size = 165;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = size + "px";
    canvas.style.height = size + "px";

    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, size, size);

    const dist = getDashboardMetrics(state.periodoActivo).distribucion;
    const total = dist.reduce((a, b) => a + Math.max(0, b.valor), 0) || 1;
    let angle = -Math.PI / 2;
    const cx = size / 2, cy = size / 2, rOut = 72, rIn = 45;

    dist.forEach(seg => {
      const slice = (Math.max(0, seg.valor) / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, rOut, angle, angle + slice);
      ctx.closePath();
      ctx.fillStyle = seg.color;
      ctx.fill();
      angle += slice;
    });

    ctx.beginPath();
    ctx.arc(cx, cy, rIn, 0, Math.PI * 2);
    ctx.fillStyle = state.darkMode ? "#111827" : "#ffffff";
    ctx.fill();

    ctx.fillStyle = state.darkMode ? "#f8fafc" : "#0f172a";
    ctx.font = "800 11px JetBrains Mono, monospace";
    ctx.textAlign = "center";
    ctx.fillText(formatARSCompact(total), cx, cy + 4);
  }

  function openModal(title, bodyHtml) {
    const host = document.getElementById("modal-backdrop");
    host.classList.remove("hidden");
    host.innerHTML = `
      <div class="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onclick="App.closeModal()">
        <div class="s-card-strong w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 space-y-4" onclick="event.stopPropagation()">
          <div class="flex items-center justify-between pb-2.5 border-b border-[var(--border-subtle)]">
            <h3 class="text-base font-extrabold">${escapeHtml(title)}</h3>
            <button onclick="App.closeModal()" class="s-btn s-btn-ghost p-1.5">${icon("x", 17)}</button>
          </div>
          <div>${bodyHtml}</div>
        </div>
      </div>
    `;
  }

  function closeModal() {
    const host = document.getElementById("modal-backdrop");
    host.classList.add("hidden");
    host.innerHTML = "";
  }

  function toast(msg, type = "info") {
    const container = document.getElementById("toast-container");
    const el = document.createElement("div");
    const color = type === "error" ? "bg-red-600 text-white" : type === "success" ? "bg-emerald-700 text-white" : "bg-slate-900 text-white border border-slate-700";
    el.className = `px-4 py-2.5 rounded-xl shadow-lg text-xs font-semibold flex items-center gap-2 ${color}`;
    el.innerHTML = `<span>${escapeHtml(msg)}</span>`;
    container.appendChild(el);
    setTimeout(() => { el.remove(); }, 3400);
  }

  function navigate(route) { state.route = route; state.mobileMenuOpen = false; render(); window.scrollTo({ top: 0, behavior: "smooth" }); }
  function switchRole(rol) {
    const found = state.data.usuarios.find(u => u.rol === rol && u.activo);
    if (found) { state.currentUser = found; toast(`Rol activo: ${getRoleMeta(rol).label} (${found.nombre})`, "info"); render(); }
  }
  function loginAsUser(uid) {
    const u = state.data.usuarios.find(x => x.id === uid);
    if (!u || !u.activo) return toast("401 CREDENCIALES_INVALIDAS: Usuario inactivo", "error");
    state.currentUser = u; state.route = "/"; toast(`Sesión iniciada como ${u.nombre} (${u.rol})`, "success"); render();
  }
  function handleLoginSubmit(e) {
    e.preventDefault();
    const email = document.getElementById("login-email").value.trim().toLowerCase();
    const u = state.data.usuarios.find(x => x.email.toLowerCase() === email);
    if (!u || !u.activo) return toast("401 CREDENCIALES_INVALIDAS: Email inexistente o cuenta desactivada.", "error");
    loginAsUser(u.id);
  }

  function consumirUnidad(prodId, delta) {
    const p = state.data.productos.find(x => x.id === prodId);
    if (!p) return;
    if (delta > 0 && state.currentUser.rol === "integrante") return toast("403 SIN_PERMISO: Integrante solo puede descontar consumo (-).", "error");
    if (p.existencia + delta < 0) return toast("409 STOCK_INSUFICIENTE: La existencia nunca puede quedar negativa.", "error");
    p.existencia += delta;
    state.data.movimientosStock.push({
      id: Date.now(), productoId: p.id, tipo: delta < 0 ? "consumo" : "ajuste_alacena",
      cantidad: delta, existenciaResultante: p.existencia,
      motivo: delta < 0 ? "Consumo diario táctil en cocina" : "Incremento rápido alacena (sin impacto financiero)",
      compraSuperId: null, usuarioId: state.currentUser.id, fecha: "29/11/2026 22:45"
    });
    toast(`${p.nombre}: ${delta > 0 ? "+" + delta : delta} u. → Quedan ${p.existencia} u.`, delta < 0 && p.existencia <= p.stockMinimo ? "error" : "success");
    render();
  }

  function openModalAjusteAlacena(prodId) {
    const activos = state.data.productos.filter(p => p.activo);
    const inicial = activos.find(p => p.id === prodId) || activos[0];
    openModal("Ajuste Rápido de Alacena (RF-S5 · Sin Impacto Financiero)", `
      <form onsubmit="App.submitAjusteAlacena(event)" class="space-y-3.5 text-xs">
        <div class="p-3 rounded-lg bg-teal-50 dark:bg-teal-950/30 border border-teal-400/50 text-[var(--text-main)]">
          <strong>Regla 3:</strong> Sincera la cantidad física real en casa grabando <code>ajuste_alacena</code> en <code>movimientos_stock</code>, <strong>sin tocar Variable de Mercadería, tarjetas ni Libro Diario</strong>.
        </div>
        <div>
          <label class="block font-bold mb-1">Producto</label>
          <select id="aj-prod" class="s-input w-full" onchange="document.getElementById('aj-real').value = App.getProdExistencia(this.value)">
            ${activos.map(p => `<option value="${p.id}" ${p.id === inicial.id ? "selected" : ""}>${escapeHtml(p.nombre)} (Actual: ${p.existencia} u.)</option>`).join("")}
          </select>
        </div>
        <div><label class="block font-bold mb-1">Nueva existencia física real (unidades ≥ 0)</label><input id="aj-real" type="number" min="0" required value="${inicial.existencia}" class="s-input w-full font-mono-num font-bold" /></div>
        <div><label class="block font-bold mb-1">Motivo de auditoría</label><input id="aj-motivo" type="text" required value="Recuento físico antes de ir al supermercado" class="s-input w-full" /></div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="App.closeModal()" class="s-btn s-btn-outline">Cancelar</button>
          <button type="submit" class="s-btn s-btn-primary">Aplicar Ajuste Físico</button>
        </div>
      </form>
    `);
  }

  function submitAjusteAlacena(e) {
    e.preventDefault();
    const id = Number(document.getElementById("aj-prod").value);
    const nueva = Number(document.getElementById("aj-real").value);
    const motivo = document.getElementById("aj-motivo").value.trim();
    const p = state.data.productos.find(x => x.id === id);
    const diff = nueva - p.existencia;
    if (diff === 0) return toast("422 SIN_CAMBIOS: La nueva existencia coincide con la actual.", "error");
    p.existencia = nueva;
    state.data.movimientosStock.push({ id: Date.now(), productoId: p.id, tipo: "ajuste_alacena", cantidad: diff, existenciaResultante: nueva, motivo, compraSuperId: null, usuarioId: state.currentUser.id, fecha: "29/11/2026 22:48" });
    closeModal(); toast(`Ajuste aplicado en ${p.nombre} (${diff > 0 ? "+" + diff : diff} u.) sin impacto monetario.`, "success"); render();
  }

  function openModalNuevoProducto() {
    openModal("Alta de Producto del Hogar (RF-S2)", `
      <form onsubmit="App.submitNuevoProducto(event)" class="space-y-3 text-xs">
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block font-bold mb-1">Código Único</label><input id="np-codigo" type="text" required value="ALM-0${state.data.productos.length + 1}" class="s-input w-full font-mono-num" /></div>
          <div><label class="block font-bold mb-1">Categoría</label><select id="np-cat" class="s-input w-full">${state.data.categorias.filter(c => c.activa).map(c => `<option value="${c.id}">${escapeHtml(c.nombre)}</option>`).join("")}</select></div>
        </div>
        <div><label class="block font-bold mb-1">Nombre y Envase</label><input id="np-nombre" type="text" required placeholder="Ej. Aceitunas Verdes Frasco 300 g" class="s-input w-full" /></div>
        <div class="grid grid-cols-3 gap-2.5">
          <div><label class="block font-bold mb-1">Stock Inicial</label><input id="np-inicial" type="number" min="0" value="1" class="s-input w-full font-mono-num" /></div>
          <div><label class="block font-bold mb-1">Stock Mínimo</label><input id="np-min" type="number" min="0" value="2" class="s-input w-full font-mono-num" /></div>
          <div><label class="block font-bold mb-1">Último Precio ($)</label><input id="np-precio" type="number" min="0" value="2400" class="s-input w-full font-mono-num" /></div>
        </div>
        <label class="flex items-center gap-2 pt-1 cursor-pointer"><input id="np-hab" type="checkbox" checked class="w-4 h-4 accent-teal-700" /><span class="font-semibold">Incluir automáticamente en Modo Supermercado</span></label>
        <div class="flex justify-end gap-2 pt-2"><button type="button" onclick="App.closeModal()" class="s-btn s-btn-outline">Cancelar</button><button type="submit" class="s-btn s-btn-primary">Crear Producto</button></div>
      </form>
    `);
  }

  function submitNuevoProducto(e) {
    e.preventDefault();
    const codigo = document.getElementById("np-codigo").value.trim().toUpperCase();
    if (state.data.productos.some(p => p.codigo.toUpperCase() === codigo)) return toast("409 CODIGO_DUPLICADO: Ya existe ese código.", "error");
    const exist = Number(document.getElementById("np-inicial").value) || 0;
    const nuevo = {
      id: Date.now(), codigo, nombre: document.getElementById("np-nombre").value.trim(),
      categoriaId: Number(document.getElementById("np-cat").value), existencia: exist,
      stockMinimo: Number(document.getElementById("np-min").value) || 0,
      ultimoPrecio: Math.round((Number(document.getElementById("np-precio").value) || 0) * 100),
      habitualSuper: document.getElementById("np-hab").checked, activo: true
    };
    state.data.productos.push(nuevo);
    if (exist > 0) state.data.movimientosStock.push({ id: Date.now() + 1, productoId: nuevo.id, tipo: "stock_inicial", cantidad: exist, existenciaResultante: exist, motivo: "Alta con stock inicial", compraSuperId: null, usuarioId: state.currentUser.id, fecha: "29/11/2026 22:50" });
    closeModal(); toast(`Producto ${nuevo.nombre} incorporado.`, "success"); render();
  }

  function openModalEditarProducto(prodId) {
    const p = state.data.productos.find(x => x.id === prodId);
    openModal(`Editar Ficha: ${p.codigo} (RF-S2)`, `
      <form onsubmit="App.submitEditarProducto(event, ${p.id})" class="space-y-3 text-xs">
        <div class="p-2.5 rounded s-muted text-[var(--text-muted)]">Nota: <code>PATCH /api/productos/${p.id}</code> rechaza <code>existencia</code> con <code>422 VALIDACION</code>.</div>
        <div><label class="block font-bold mb-1">Nombre</label><input id="ep-nombre" type="text" required value="${escapeHtml(p.nombre)}" class="s-input w-full" /></div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block font-bold mb-1">Stock Mínimo</label><input id="ep-min" type="number" min="0" value="${p.stockMinimo}" class="s-input w-full font-mono-num" /></div>
          <div><label class="block font-bold mb-1">Precio Referencia ($)</label><input id="ep-precio" type="number" min="0" value="${Math.round(p.ultimoPrecio / 100)}" class="s-input w-full font-mono-num" /></div>
        </div>
        <label class="flex items-center gap-2 cursor-pointer"><input id="ep-hab" type="checkbox" ${p.habitualSuper ? "checked" : ""} class="w-4 h-4 accent-teal-700" /><span class="font-semibold">Habitual en Modo Supermercado</span></label>
        <div class="flex justify-end gap-2 pt-2"><button type="button" onclick="App.closeModal()" class="s-btn s-btn-outline">Cancelar</button><button type="submit" class="s-btn s-btn-primary">Guardar Cambios</button></div>
      </form>
    `);
  }

  function submitEditarProducto(e, id) {
    e.preventDefault();
    const p = state.data.productos.find(x => x.id === id);
    p.nombre = document.getElementById("ep-nombre").value.trim();
    p.stockMinimo = Number(document.getElementById("ep-min").value);
    p.ultimoPrecio = Math.round(Number(document.getElementById("ep-precio").value) * 100);
    p.habitualSuper = document.getElementById("ep-hab").checked;
    closeModal(); toast("Metadatos actualizados.", "success"); render();
  }

  function toggleSuperItem(prodId, checked) {
    const p = state.data.productos.find(x => x.id === prodId);
    if (!state.data.carritoSuper[prodId]) state.data.carritoSuper[prodId] = { seleccionado: checked, cantidad: Math.max(1, p.stockMinimo - p.existencia + 1), precioUnitario: p.ultimoPrecio };
    else state.data.carritoSuper[prodId].seleccionado = checked;
    render();
  }
  function changeSuperQty(prodId, delta) {
    const p = state.data.productos.find(x => x.id === prodId);
    if (!state.data.carritoSuper[prodId]) state.data.carritoSuper[prodId] = { seleccionado: true, cantidad: 1, precioUnitario: p.ultimoPrecio };
    state.data.carritoSuper[prodId].cantidad = Math.max(1, state.data.carritoSuper[prodId].cantidad + delta);
    state.data.carritoSuper[prodId].seleccionado = true;
    render();
  }
  function changeSuperPrice(prodId, pesosVal) {
    const p = state.data.productos.find(x => x.id === prodId);
    if (!state.data.carritoSuper[prodId]) state.data.carritoSuper[prodId] = { seleccionado: true, cantidad: 1, precioUnitario: p.ultimoPrecio };
    state.data.carritoSuper[prodId].precioUnitario = Math.max(0, Math.round(Number(pesosVal || 0) * 100));
    render();
  }

  function openModalProductoExtraSuper() {
    openModal("Agregar Producto Nuevo / Ocasional al Carrito (RF-SM1)", `
      <form onsubmit="App.submitProductoExtraSuper(event)" class="space-y-3 text-xs">
        <div><label class="block font-bold mb-1">Descripción</label><input id="ex-nombre" type="text" required placeholder="Ej. Carbón Vegetal 4 kg / Postre" class="s-input w-full" /></div>
        <div class="grid grid-cols-3 gap-2.5">
          <div><label class="block font-bold mb-1">Categoría</label><select id="ex-cat" class="s-input w-full">${state.data.categorias.filter(c => c.activa).map(c => `<option value="${c.id}">${escapeHtml(c.nombre)}</option>`).join("")}</select></div>
          <div><label class="block font-bold mb-1">Cantidad</label><input id="ex-cant" type="number" min="1" value="1" class="s-input w-full font-mono-num" /></div>
          <div><label class="block font-bold mb-1">Precio Unit. ($)</label><input id="ex-precio" type="number" min="1" value="6500" class="s-input w-full font-mono-num" /></div>
        </div>
        <div class="flex justify-end gap-2 pt-2"><button type="button" onclick="App.closeModal()" class="s-btn s-btn-outline">Cancelar</button><button type="submit" class="s-btn s-btn-primary">Crear y Sumar al Changuito</button></div>
      </form>
    `);
  }

  function submitProductoExtraSuper(e) {
    e.preventDefault();
    const precio = Math.round(Number(document.getElementById("ex-precio").value) * 100);
    const cant = Math.max(1, Number(document.getElementById("ex-cant").value));
    const prod = { id: Date.now(), codigo: "EXT-" + String(state.data.productos.length + 1).padStart(3, "0"), nombre: document.getElementById("ex-nombre").value.trim(), categoriaId: Number(document.getElementById("ex-cat").value), existencia: 0, stockMinimo: 0, ultimoPrecio: precio, habitualSuper: false, activo: true };
    state.data.productos.push(prod);
    state.data.carritoSuper[prod.id] = { seleccionado: true, cantidad: cant, precioUnitario: precio };
    closeModal(); toast(`"${prod.nombre}" agregado al changuito.`, "success"); render();
  }

  function openModalCheckoutSuper() {
    const resumen = getSuperCartSummary();
    if (resumen.itemsSeleccionados === 0) return;
    openModal("Confirmar Compra — Checkout Transaccional Atómico (RF-SM4)", `
      <form onsubmit="App.submitCheckoutSuper(event)" class="space-y-3.5 text-xs">
        <div class="p-3 rounded-xl bg-teal-700 text-white flex items-center justify-between">
          <div><div class="uppercase text-[10px] opacity-80 font-bold">Total Exacto a Imputar</div><div class="text-xs">${resumen.itemsSeleccionados} productos (${resumen.unidadesTotales} unidades)</div></div>
          <div class="text-xl font-extrabold font-mono-num">${formatARS(resumen.totalCentavos)}</div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block font-bold mb-1">Comercio</label><input id="chk-comercio" type="text" required value="Supermercado Vea" class="s-input w-full" /></div>
          <div><label class="block font-bold mb-1">Fecha Compra</label><select id="chk-fecha" class="s-input w-full font-mono-num" onchange="App.updateCheckoutModalHint()"><option value="29/11/2026">29/11/2026 (> día 28)</option><option value="28/11/2026">28/11/2026 (≤ día 28)</option></select></div>
        </div>
        <div>
          <label class="block font-bold mb-1">Modalidad de Pago (Regla 6)</label>
          <select id="chk-modalidad" onchange="App.toggleCheckoutFields()" class="s-input w-full font-bold">
            <option value="contado">CONTADO → Descuenta de Variable de Mercadería (${state.periodoActivo})</option>
            <option value="credito">CRÉDITO → Crea Gasto Vario + Cuotas según Corte Día 28</option>
          </select>
        </div>
        <div id="chk-box-contado">
          <label class="block font-bold mb-1">Subtipo Contado</label>
          <select id="chk-medio-contado" class="s-input w-full"><option value="debito">Tarjeta de Débito</option><option value="billetera_virtual">Billetera Virtual / QR</option><option value="transferencia">Transferencia</option><option value="efectivo">Efectivo</option></select>
        </div>
        <div id="chk-box-credito" class="hidden space-y-2.5 p-3 rounded-lg s-muted border border-[var(--border-color)]">
          <div class="grid grid-cols-2 gap-2.5">
            <div><label class="block font-bold mb-1">Tarjeta Activa</label><select id="chk-tarjeta" onchange="App.updateCheckoutModalHint()" class="s-input w-full">${state.data.tarjetas.filter(t => t.activa).map(t => `<option value="${t.id}">${escapeHtml(t.nombre)} (Cierre ${t.diaCierre})</option>`).join("")}</select></div>
            <div><label class="block font-bold mb-1">Cantidad de Cuotas</label><select id="chk-cuotas" onchange="App.updateCheckoutModalHint()" class="s-input w-full font-mono-num"><option value="1">1 cuota</option><option value="3" selected>3 cuotas</option><option value="6">6 cuotas</option></select></div>
          </div>
          <div id="chk-corte-hint" class="text-[11px] font-semibold text-blue-700 dark:text-blue-300"></div>
        </div>
        <div class="flex justify-end gap-2 pt-1"><button type="button" onclick="App.closeModal()" class="s-btn s-btn-outline">Volver</button><button type="submit" class="s-btn s-btn-primary">Confirmar Checkout Atómico</button></div>
      </form>
    `);
  }

  function toggleCheckoutFields() {
    const mod = document.getElementById("chk-modalidad").value;
    document.getElementById("chk-box-contado").classList.toggle("hidden", mod !== "contado");
    document.getElementById("chk-box-credito").classList.toggle("hidden", mod !== "credito");
    if (mod === "credito") updateCheckoutModalHint();
  }

  function updateCheckoutModalHint() {
    const hint = document.getElementById("chk-corte-hint");
    if (!hint) return;
    const fecha = document.getElementById("chk-fecha").value;
    const tid = Number(document.getElementById("chk-tarjeta").value);
    const cuotas = Number(document.getElementById("chk-cuotas").value);
    const tj = state.data.tarjetas.find(t => t.id === tid);
    const plan = calcularPeriodosCuotas(fecha, tj.diaCierre, cuotas, getSuperCartSummary().totalCentavos);
    hint.textContent = `Regla Día ${tj.diaCierre}: Cuota 1 (${formatARS(plan[0].importeCuota)}) ingresa en el resumen ${plan[0].periodoResumen}. Variable de Mercadería queda intacta.`;
  }

  function submitCheckoutSuper(e) {
    e.preventDefault();
    const comercio = document.getElementById("chk-comercio").value.trim();
    const fecha = document.getElementById("chk-fecha").value;
    const modalidad = document.getElementById("chk-modalidad").value;
    const items = [];
    let total = 0;
    state.data.productos.filter(p => p.activo).forEach(p => {
      const c = state.data.carritoSuper[p.id];
      if (c && c.seleccionado && c.cantidad > 0) {
        const sub = c.cantidad * c.precioUnitario;
        items.push({ productoId: p.id, descripcion: p.nombre, cantidad: c.cantidad, precioUnitario: c.precioUnitario, subtotal: sub });
        total += sub;
        p.existencia += c.cantidad;
        p.ultimoPrecio = c.precioUnitario;
        state.data.movimientosStock.push({ id: Date.now() + p.id, productoId: p.id, tipo: "compra_super", cantidad: c.cantidad, existenciaResultante: p.existencia, motivo: `Compra Modo Súper (${comercio})`, compraSuperId: state.data.comprasSuper.length + 1, usuarioId: state.currentUser.id, fecha: `${fecha} 22:55` });
      }
    });
    const numCompra = `SUP-000${15 + state.data.comprasSuper.length}`;
    const nuevaCompra = {
      id: Date.now(), numeroFormateado: numCompra, periodo: "2026-11", fecha: `${fecha} 22:55`, comercio, total,
      modalidadPago: modalidad, medioContado: modalidad === "contado" ? document.getElementById("chk-medio-contado").value : null,
      tarjetaId: modalidad === "credito" ? Number(document.getElementById("chk-tarjeta").value) : null,
      cantidadCuotas: modalidad === "credito" ? Number(document.getElementById("chk-cuotas").value) : 1,
      estado: "confirmada", motivoAnulacion: null, usuarioId: state.currentUser.id, items
    };
    state.data.comprasSuper.push(nuevaCompra);
    if (modalidad === "credito") {
      const tj = state.data.tarjetas.find(t => t.id === nuevaCompra.tarjetaId);
      const gvId = Date.now() + 99;
      state.data.gastosVarios.push({ id: gvId, periodo: "2026-11", fecha, descripcion: `Compra ${numCompra} ${comercio} (${nuevaCompra.cantidadCuotas} cuotas)`, importe: total, modalidadPago: "credito", medioContado: null, tarjetaId: tj.id, cantidadCuotas: nuevaCompra.cantidadCuotas, compraSuperId: nuevaCompra.id, usuarioId: state.currentUser.id, activo: true });
      calcularPeriodosCuotas(fecha, tj.diaCierre, nuevaCompra.cantidadCuotas, total).forEach((cu, idx) => {
        state.data.cuotasTarjeta.push({ id: Date.now() + 200 + idx, tarjetaId: tj.id, gastoVarioId: gvId, numeroCuota: cu.numeroCuota, totalCuotas: cu.totalCuotas, periodoResumen: cu.periodoResumen, importeCuota: cu.importeCuota, descripcion: `${numCompra} ${comercio} (Compra ${fecha})`, fechaCompra: fecha, activa: true });
      });
    }
    registrarLibro("Supermercado", modalidad === "contado" ? "compra_super_contado" : "compra_super_credito", `Compra ${numCompra} en ${comercio} (${modalidad.toUpperCase()})`, -total, "compras_super", nuevaCompra.id);
    state.data.carritoSuper = {}; closeModal(); toast(`¡Compra ${numCompra} confirmada!`, "success"); navigate("/supermercado/historial");
  }

  function confirmarEmitirFactura() {
    const draft = state.nuevaFacturaDraft;
    if (state.data.facturasMensuales.some(f => f.periodo === draft.periodo && f.estado === "emitida")) return toast("409 FACTURA_PERIODO_EXISTENTE", "error");
    const calc = calculateNuevaFacturaPreview();
    const nueva = {
      id: Date.now(), numeroFormateado: calc.proximoNumero, periodo: draft.periodo, fechaEmision: "05/12/2026",
      totalIngresos: calc.ingresos, totalGastosFijos: calc.totalFijos, totalTarjetasYVarios: calc.tarjetasYVarios,
      totalCumpleanos: draft.partidaCumpleanos, presupuestoMercaderia: draft.presupuestoMercaderia,
      descuentoExcesoAnterior: draft.aplicarExcesoAnterior ? calc.excesoPendienteMonto : 0,
      ahorroPlanificado: draft.ahorroPlanificado, sobranteNeto: calc.sobranteNeto,
      estado: "emitida", cierreMercaderiaEstado: "abierto", motivoAnulacion: null, usuarioId: state.currentUser.id,
      renglones: [
        { grupo: "ingreso", descripcion: `Ingresos Familiares ${draft.periodo}`, importe: calc.ingresos },
        { grupo: "gasto_fijo", descripcion: "Compromisos Fijos Seleccionados", importe: calc.totalFijos },
        { grupo: "tarjeta", descripcion: `Resúmenes Tarjetas + Varios (${draft.periodo})`, importe: calc.tarjetasYVarios },
        { grupo: "cumpleanos", descripcion: "Previsión Cumpleaños / Eventos", importe: draft.partidaCumpleanos },
        { grupo: "mercaderia", descripcion: "Variable de Mercadería Asignada", importe: draft.presupuestoMercaderia },
        ...(draft.aplicarExcesoAnterior ? [{ grupo: "descuento_exceso", descripcion: "Aplicación Exceso Mercadería Octubre 2026", importe: calc.excesoPendienteMonto }] : []),
        { grupo: "ahorro", descripcion: "Ahorro Planificado acreditado en Fondo", importe: draft.ahorroPlanificado }
      ]
    };
    state.data.facturasMensuales.push(nueva);
    if (draft.aplicarExcesoAnterior) {
      const ex = state.data.cierresMercaderia.find(c => c.resultado === "exceso_alerta" && !c.alertaAplicadaEnFacturaId);
      if (ex) ex.alertaAplicadaEnFacturaId = nueva.id;
    }
    if (draft.ahorroPlanificado > 0) {
      state.data.ahorrosMovimientos.push({ id: Date.now() + 1, periodo: draft.periodo, fecha: "05/12/2026", tipo: "aporte_factura", importe: draft.ahorroPlanificado, descripcion: `Ahorro planificado Factura ${nueva.numeroFormateado}`, facturaId: nueva.id, usuarioId: state.currentUser.id });
    }
    registrarLibro("Facturas", "emision_factura", `Emisión Factura Mensual ${nueva.numeroFormateado} (${nueva.periodo})`, nueva.totalIngresos, "facturas_mensuales", nueva.id);
    state.selectedFacturaId = nueva.id; toast(`Factura ${nueva.numeroFormateado} emitida.`, "success"); navigate("/facturas/[id]");
  }

  function openModalCierreMercaderia(facturaId) {
    const f = state.data.facturasMensuales.find(x => x.id === facturaId);
    const gastado = state.data.comprasSuper.filter(c => c.estado === "confirmada" && c.periodo === f.periodo && c.modalidadPago === "contado").reduce((a, c) => a + c.total, 0);
    const cred = state.data.comprasSuper.filter(c => c.estado === "confirmada" && c.periodo === f.periodo && c.modalidadPago === "credito").reduce((a, c) => a + c.total, 0);
    const diff = f.presupuestoMercaderia - gastado;
    openModal(`Cierre Mensual de Variable de Mercadería (${f.periodo} · RF-FM4)`, `
      <div class="space-y-4 text-xs">
        <div class="p-3.5 rounded-xl s-muted space-y-1.5">
          <div class="flex justify-between"><span>Presupuesto Mercadería Asignado:</span><strong class="font-mono-num">${formatARS(f.presupuestoMercaderia)}</strong></div>
          <div class="flex justify-between"><span>Total Compras Súper al Contado:</span><strong class="font-mono-num">- ${formatARS(gastado)}</strong></div>
          <div class="flex justify-between pt-1.5 border-t border-[var(--border-color)] text-sm"><span class="font-bold">Resultado del Cierre:</span><strong class="font-mono-num ${diff >= 0 ? "text-emerald-600" : "text-red-600"}">${formatARS(diff, true)}</strong></div>
          <div class="text-[11px] text-[var(--text-soft)] pt-1">Dato analítico informativo (Súper con Tarjeta): ${formatARS(cred)}</div>
        </div>
        <div class="p-3 rounded-lg border ${diff >= 0 ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-400" : "bg-red-50 dark:bg-red-950/30 border-red-400"}">
          ${diff > 0 ? `<strong>Regla Sobrante → Ahorro:</strong> Se acreditarán automáticamente <strong>${formatARS(diff)}</strong> en el Fondo de Ahorros.` : diff < 0 ? `<strong>Regla Exceso → Alerta:</strong> Se generará Alerta de Descuento por <strong>${formatARS(Math.abs(diff))}</strong> para ${nextPeriodo(f.periodo)}.` : `Cierre equilibrado exacto.`}
        </div>
        <div class="flex justify-end gap-2"><button onclick="App.closeModal()" class="s-btn s-btn-outline">Cancelar</button><button onclick="App.ejecutarCierreMercaderia(${f.id})" class="s-btn s-btn-primary">Confirmar Cierre Definitivo</button></div>
      </div>
    `);
  }

  function ejecutarCierreMercaderia(facturaId) {
    const f = state.data.facturasMensuales.find(x => x.id === facturaId);
    if (f.cierreMercaderiaEstado === "cerrado") return toast("409 CIERRE_YA_EJECUTADO", "error");
    const gastado = state.data.comprasSuper.filter(c => c.estado === "confirmada" && c.periodo === f.periodo && c.modalidadPago === "contado").reduce((a, c) => a + c.total, 0);
    const cred = state.data.comprasSuper.filter(c => c.estado === "confirmada" && c.periodo === f.periodo && c.modalidadPago === "credito").reduce((a, c) => a + c.total, 0);
    const diff = f.presupuestoMercaderia - gastado;
    const resultado = diff > 0 ? "sobrante_a_ahorro" : diff < 0 ? "exceso_alerta" : "equilibrado";
    f.cierreMercaderiaEstado = "cerrado";
    state.data.cierresMercaderia.push({ id: Date.now(), periodo: f.periodo, facturaId: f.id, presupuesto: f.presupuestoMercaderia, gastadoContado: gastado, gastadoCreditoInformativo: cred, diferencia: diff, resultado, alertaAplicadaEnFacturaId: null, fechaCierre: "30/11/2026 23:00", usuarioId: state.currentUser.id });
    if (diff > 0) state.data.ahorrosMovimientos.push({ id: Date.now() + 1, periodo: f.periodo, fecha: "30/11/2026", tipo: "sobrante_mercaderia", importe: diff, descripcion: `Sobrante Variable de Mercadería ${f.periodo} (Pase automático)`, facturaId: f.id, usuarioId: state.currentUser.id });
    registrarLibro("Facturas", "cierre_mercaderia", `Cierre Variable Mercadería ${f.periodo} (${resultado})`, diff, "facturas_mensuales", f.id);
    closeModal(); toast(diff >= 0 ? `Sobrante de ${formatARS(diff)} acreditado en Ahorros.` : `Exceso registrado: Alerta creada.`, "success"); render();
  }

  function openModalAnularFactura(facturaId) {
    const f = state.data.facturasMensuales.find(x => x.id === facturaId);
    openModal(`Anular Factura ${f.numeroFormateado} (RF-FM6)`, `
      <form onsubmit="App.ejecutarAnularFactura(event, ${f.id})" class="space-y-3 text-xs">
        <p class="text-[var(--text-muted)]">Pasa a estado lógico <code>anulada</code> (nunca DELETE físico) con motivo auditable obligatorio.</p>
        <div><label class="block font-bold mb-1">Motivo de anulación</label><input id="an-motivo" type="text" required minlength="6" placeholder="Ej. Corrección de importe en servicio" class="s-input w-full" /></div>
        <div class="flex justify-end gap-2 pt-2"><button type="button" onclick="App.closeModal()" class="s-btn s-btn-outline">Cancelar</button><button type="submit" class="s-btn s-btn-danger">Confirmar Anulación</button></div>
      </form>
    `);
  }

  function ejecutarAnularFactura(e, facturaId) {
    e.preventDefault();
    const motivo = document.getElementById("an-motivo").value.trim();
    const f = state.data.facturasMensuales.find(x => x.id === facturaId);
    f.estado = "anulada"; f.motivoAnulacion = motivo;
    registrarLibro("Facturas", "anulacion_factura", `Anulación ${f.numeroFormateado}: ${motivo}`, 0, "facturas_mensuales", f.id);
    closeModal(); toast(`Factura ${f.numeroFormateado} anulada.`, "info"); render();
  }

  function openModalNuevaTarjeta() {
    openModal("Alta de Tarjeta de Crédito (RF-TC1 · Privacidad Regla 11)", `
      <form onsubmit="App.submitNuevaTarjeta(event)" class="space-y-3 text-xs">
        <div><label class="block font-bold mb-1">Nombre / Alias</label><input id="nt-nombre" type="text" required placeholder="Ej. Visa Santander Hogar" class="s-input w-full" /></div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block font-bold mb-1">Marca</label><select id="nt-marca" class="s-input w-full"><option>Visa</option><option>Mastercard</option><option>Amex</option><option>Naranja</option></select></div>
          <div><label class="block font-bold mb-1">Últimos 4 dígitos (Opc.)</label><input id="nt-ult4" type="text" placeholder="Ej. 7712 (Prohibido 16 dígitos)" class="s-input w-full font-mono-num" /></div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block font-bold mb-1">Día de Cierre (1–28)</label><input id="nt-cierre" type="number" min="1" max="28" value="28" required class="s-input w-full font-mono-num" /></div>
          <div><label class="block font-bold mb-1">Día de Vencimiento (1–31)</label><input id="nt-venc" type="number" min="1" max="31" value="9" required class="s-input w-full font-mono-num" /></div>
        </div>
        <div class="flex justify-end gap-2 pt-2"><button type="button" onclick="App.closeModal()" class="s-btn s-btn-outline">Cancelar</button><button type="submit" class="s-btn s-btn-primary">Guardar Tarjeta</button></div>
      </form>
    `);
  }

  function submitNuevaTarjeta(e) {
    e.preventDefault();
    const ult4 = document.getElementById("nt-ult4").value.trim();
    if (ult4 && !/^\d{4}$/.test(ult4)) return toast("422 VALIDACION: Prohibido ingresar PAN completo; solo 4 dígitos.", "error");
    state.data.tarjetas.push({ id: Date.now(), nombre: document.getElementById("nt-nombre").value.trim(), marca: document.getElementById("nt-marca").value, ultimos4: ult4 || "0000", diaCierre: Number(document.getElementById("nt-cierre").value), diaVencimiento: Number(document.getElementById("nt-venc").value), activa: true, color: "from-teal-800 to-slate-900" });
    closeModal(); toast("Tarjeta registrada.", "success"); render();
  }

  function openModalNuevoIngreso() {
    openModal(`Registrar Ingreso en ${state.periodoActivo} (RF-F1)`, `
      <form onsubmit="App.submitNuevoIngreso(event)" class="space-y-3 text-xs">
        <div><label class="block font-bold mb-1">Descripción</label><input id="ni-desc" type="text" required placeholder="Ej. Reintegro / Bono" class="s-input w-full" /></div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block font-bold mb-1">Fuente</label><input id="ni-fuente" type="text" required value="Ingreso Extra" class="s-input w-full" /></div>
          <div><label class="block font-bold mb-1">Importe ($ ARS)</label><input id="ni-imp" type="number" min="1" required value="85000" class="s-input w-full font-mono-num" /></div>
        </div>
        <div class="flex justify-end gap-2 pt-2"><button type="button" onclick="App.closeModal()" class="s-btn s-btn-outline">Cancelar</button><button type="submit" class="s-btn s-btn-primary">Guardar Ingreso</button></div>
      </form>
    `);
  }
  function submitNuevoIngreso(e) {
    e.preventDefault();
    const imp = Math.round(Number(document.getElementById("ni-imp").value) * 100);
    const desc = document.getElementById("ni-desc").value.trim();
    state.data.ingresos.push({ id: Date.now(), periodo: state.periodoActivo, fecha: "29/11/2026", descripcion: desc, fuente: document.getElementById("ni-fuente").value.trim(), importe: imp, usuarioId: state.currentUser.id, activo: true });
    registrarLibro("Finanzas", "ingreso", desc, imp, "ingresos", Date.now()); closeModal(); toast("Ingreso registrado.", "success"); render();
  }

  function openModalNuevoGastoFijo() {
    openModal("Nuevo Gasto Fijo Recurrente (RF-F2)", `
      <form onsubmit="App.submitNuevoGastoFijo(event)" class="space-y-3 text-xs">
        <div><label class="block font-bold mb-1">Nombre del Compromiso</label><input id="gf-nom" type="text" required placeholder="Ej. Club Deportivo Familiar" class="s-input w-full" /></div>
        <div class="grid grid-cols-3 gap-2.5">
          <div><label class="block font-bold mb-1">Categoría</label><input id="gf-cat" type="text" value="Otros" class="s-input w-full" /></div>
          <div><label class="block font-bold mb-1">Día Venc.</label><input id="gf-dia" type="number" min="1" max="28" value="12" class="s-input w-full font-mono-num" /></div>
          <div><label class="block font-bold mb-1">Importe Base ($)</label><input id="gf-imp" type="number" min="1" value="32000" class="s-input w-full font-mono-num" /></div>
        </div>
        <div class="flex justify-end gap-2 pt-2"><button type="button" onclick="App.closeModal()" class="s-btn s-btn-outline">Cancelar</button><button type="submit" class="s-btn s-btn-primary">Agregar a Plantilla</button></div>
      </form>
    `);
  }
  function submitNuevoGastoFijo(e) {
    e.preventDefault();
    state.data.gastosFijos.push({ id: Date.now(), nombre: document.getElementById("gf-nom").value.trim(), categoria: document.getElementById("gf-cat").value.trim(), importeBase: Math.round(Number(document.getElementById("gf-imp").value) * 100), diaVencimiento: Number(document.getElementById("gf-dia").value), activo: true });
    closeModal(); toast("Gasto fijo agregado.", "success"); render();
  }

  function openModalNuevoGastoVario() {
    openModal("Registrar Gasto Vario (Contado o Crédito Día 28 · RF-F3)", `
      <form onsubmit="App.submitNuevoGastoVario(event)" class="space-y-3 text-xs">
        <div><label class="block font-bold mb-1">Descripción</label><input id="gv-desc" type="text" required placeholder="Ej. Indumentaria / Consulta Médica" class="s-input w-full" /></div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block font-bold mb-1">Fecha Compra</label><select id="gv-fecha" class="s-input w-full font-mono-num"><option value="29/11/2026">29/11/2026 (> Cierre 28 → Pasa a Dic)</option><option value="28/11/2026">28/11/2026 (≤ Cierre 28 → Entra en Nov)</option></select></div>
          <div><label class="block font-bold mb-1">Importe Total ($ ARS)</label><input id="gv-imp" type="number" min="1" required value="90000" class="s-input w-full font-mono-num" /></div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block font-bold mb-1">Modalidad</label><select id="gv-mod" class="s-input w-full"><option value="credito">Tarjeta de Crédito (Cuotas)</option><option value="contado">Contado (Débito / Transf.)</option></select></div>
          <div><label class="block font-bold mb-1">Cuotas (si es Crédito)</label><select id="gv-cuotas" class="s-input w-full font-mono-num"><option value="1">1 cuota</option><option value="3" selected>3 cuotas</option><option value="6">6 cuotas</option></select></div>
        </div>
        <div class="flex justify-end gap-2 pt-2"><button type="button" onclick="App.closeModal()" class="s-btn s-btn-outline">Cancelar</button><button type="submit" class="s-btn s-btn-primary">Registrar Gasto</button></div>
      </form>
    `);
  }
  function submitNuevoGastoVario(e) {
    e.preventDefault();
    const desc = document.getElementById("gv-desc").value.trim();
    const fecha = document.getElementById("gv-fecha").value;
    const imp = Math.round(Number(document.getElementById("gv-imp").value) * 100);
    const mod = document.getElementById("gv-mod").value;
    const cuotas = mod === "credito" ? Number(document.getElementById("gv-cuotas").value) : 1;
    const tj = state.data.tarjetas[0];
    const gvId = Date.now();
    state.data.gastosVarios.push({ id: gvId, periodo: state.periodoActivo, fecha, descripcion: desc, importe: imp, modalidadPago: mod, medioContado: mod === "contado" ? "debito" : null, tarjetaId: mod === "credito" ? tj.id : null, cantidadCuotas: cuotas, compraSuperId: null, usuarioId: state.currentUser.id, activo: true });
    if (mod === "credito") {
      calcularPeriodosCuotas(fecha, tj.diaCierre, cuotas, imp).forEach((c, idx) => {
        state.data.cuotasTarjeta.push({ id: Date.now() + 50 + idx, tarjetaId: tj.id, gastoVarioId: gvId, numeroCuota: c.numeroCuota, totalCuotas: c.totalCuotas, periodoResumen: c.periodoResumen, importeCuota: c.importeCuota, descripcion: `${desc} (Compra ${fecha})`, fechaCompra: fecha, activa: true });
      });
    }
    registrarLibro("Finanzas", `gasto_vario_${mod}`, desc, -imp, "gastos_varios", gvId); closeModal(); toast("Gasto vario registrado.", "success"); render();
  }

  function openModalMovimientoAhorro(tipo) {
    const esRetiro = tipo === "retiro";
    openModal(esRetiro ? "Registrar Retiro de Ahorros (RF-F4)" : "Registrar Aporte Manual de Ahorro (RF-F4)", `
      <form onsubmit="App.submitMovimientoAhorro(event, '${tipo}')" class="space-y-3 text-xs">
        <div><label class="block font-bold mb-1">Motivo / Descripción</label><input id="ah-desc" type="text" required placeholder="${esRetiro ? 'Ej. Compra imprevista hogar' : 'Ej. Ahorro extra aguinaldo'}" class="s-input w-full" /></div>
        <div><label class="block font-bold mb-1">Importe ($ ARS)</label><input id="ah-imp" type="number" min="1" required value="50000" class="s-input w-full font-mono-num" /></div>
        <div class="flex justify-end gap-2 pt-2"><button type="button" onclick="App.closeModal()" class="s-btn s-btn-outline">Cancelar</button><button type="submit" class="s-btn ${esRetiro ? 's-btn-danger' : 's-btn-primary'}">Confirmar</button></div>
      </form>
    `);
  }
  function submitMovimientoAhorro(e, tipo) {
    e.preventDefault();
    const raw = Math.round(Number(document.getElementById("ah-imp").value) * 100);
    const imp = tipo === "retiro" ? -raw : raw;
    const desc = document.getElementById("ah-desc").value.trim();
    state.data.ahorrosMovimientos.push({ id: Date.now(), periodo: state.periodoActivo, fecha: "29/11/2026", tipo, importe: imp, descripcion: desc, facturaId: null, usuarioId: state.currentUser.id });
    registrarLibro("Ahorros", tipo, desc, imp, "ahorros_movimientos", Date.now()); closeModal(); toast("Fondo de Ahorros actualizado.", "success"); render();
  }

  function openModalDetalleCompra(compraId) {
    const c = state.data.comprasSuper.find(x => x.id === compraId);
    openModal(`Ticket ${c.numeroFormateado} · ${c.comercio}`, `
      <div class="space-y-3 text-xs">
        <div class="text-[var(--text-muted)] font-mono-num">Fecha: ${c.fecha} · Pago: ${c.modalidadPago.toUpperCase()}</div>
        <div class="divide-y divide-[var(--border-subtle)] border border-[var(--border-color)] rounded-lg">
          ${c.items.map(it => `<div class="p-2.5 flex items-center justify-between"><div><div class="font-bold">${escapeHtml(it.descripcion)}</div><div class="text-[11px] text-[var(--text-muted)] font-mono-num">${it.cantidad} u. × ${formatARS(it.precioUnitario)}</div></div><div class="font-mono-num font-bold">${formatARS(it.subtotal)}</div></div>`).join("")}
        </div>
        <div class="flex justify-between text-sm font-extrabold pt-1"><span>TOTAL CONGELADO</span><span class="font-mono-num">${formatARS(c.total)}</span></div>
      </div>
    `);
  }

  function openModalAnularCompra(compraId) {
    const c = state.data.comprasSuper.find(x => x.id === compraId);
    openModal(`Anular Compra ${c.numeroFormateado} (RF-SM5 · Solo Admin)`, `
      <form onsubmit="App.submitAnularCompra(event, ${c.id})" class="space-y-3 text-xs">
        <p class="text-[var(--text-muted)]">Revierte existencias (verificando que no queden negativas) y revierte la imputación financiera.</p>
        <div><label class="block font-bold mb-1">Motivo obligatorio</label><input id="anc-motivo" type="text" required value="Ticket cargado por duplicado" class="s-input w-full" /></div>
        <div class="flex justify-end gap-2 pt-2"><button type="button" onclick="App.closeModal()" class="s-btn s-btn-outline">Cancelar</button><button type="submit" class="s-btn s-btn-danger">Anular Compra</button></div>
      </form>
    `);
  }
  function submitAnularCompra(e, compraId) {
    e.preventDefault();
    const c = state.data.comprasSuper.find(x => x.id === compraId);
    for (const it of c.items) {
      const p = state.data.productos.find(x => x.id === it.productoId);
      if (p && p.existencia < it.cantidad) return toast(`409 STOCK_INSUFICIENTE: "${p.nombre}" ya fue consumido (${p.existencia} < ${it.cantidad}); no puede revertirse.`, "error");
    }
    c.items.forEach(it => { const p = state.data.productos.find(x => x.id === it.productoId); if (p) p.existencia -= it.cantidad; });
    c.estado = "anulada"; c.motivoAnulacion = document.getElementById("anc-motivo").value.trim();
    registrarLibro("Supermercado", "anulacion_compra", `Anulación ${c.numeroFormateado}: ${c.motivoAnulacion}`, c.total, "compras_super", c.id);
    closeModal(); toast(`Compra ${c.numeroFormateado} revertida.`, "info"); render();
  }

  function intentarDesactivarCategoria(catId) {
    const cat = state.data.categorias.find(c => c.id === catId);
    if (cat.activa) {
      const enUso = state.data.productos.filter(p => p.activo && p.categoriaId === catId).length;
      if (enUso > 0) return toast(`409 CATEGORIA_EN_USO: "${cat.nombre}" tiene ${enUso} productos activos y no puede desactivarse.`, "error");
    }
    cat.activa = !cat.activa; toast(`Categoría "${cat.nombre}" actualizada.`, "success"); render();
  }
  function openModalNuevaCategoria() {
    openModal("Nueva Categoría de Alacena (RF-S6)", `
      <form onsubmit="App.submitNuevaCategoria(event)" class="space-y-3 text-xs">
        <div><label class="block font-bold mb-1">Nombre</label><input id="nc-nom" type="text" required placeholder="Ej. Congelados / Mascotas" class="s-input w-full" /></div>
        <div class="flex justify-end gap-2 pt-2"><button type="button" onclick="App.closeModal()" class="s-btn s-btn-outline">Cancelar</button><button type="submit" class="s-btn s-btn-primary">Crear Categoría</button></div>
      </form>
    `);
  }
  function submitNuevaCategoria(e) {
    e.preventDefault();
    const nom = document.getElementById("nc-nom").value.trim();
    state.data.categorias.push({ id: Date.now(), nombre: nom, orden: state.data.categorias.length + 1, activa: true, icono: "box" });
    closeModal(); toast(`Categoría "${nom}" creada.`, "success"); render();
  }

  function openModalNuevoEvento(fechaPreseleccionada) {
    const hoyISO = state.data.configuracion.fechaActualSimulada || "2026-11-29";
    let fechaDefault = fechaPreseleccionada;
    if (!fechaDefault) {
      const candidata = `${state.calendarioAnio}-${String(state.calendarioMes).padStart(2, "0")}-15`;
      fechaDefault = candidata >= hoyISO ? candidata : hoyISO;
    }
    if (fechaDefault < hoyISO) fechaDefault = hoyISO;

    openModal("Sumar Cumpleaños o Fecha Familiar", `
      <form onsubmit="App.submitNuevoEvento(event)" class="space-y-3 text-xs">
        <div class="p-2.5 rounded-lg bg-[var(--warm-soft)]/70 border border-[var(--warm-accent)]/30 text-[var(--text-main)]">
          <strong>Regla del calendario:</strong> Solo podés agendar fechas desde <strong>hoy (29/11/2026)</strong> en adelante.
        </div>
        <div>
          <label class="block font-bold mb-1">¿Qué celebramos o recordamos?</label>
          <input id="ev-tit" type="text" required placeholder="Ej. Cumpleaños Tío Jorge / Viaje familiar" class="s-input w-full" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block font-bold mb-1">Fecha (desde hoy en adelante)</label>
            <input id="ev-fecha" type="date" required min="${hoyISO}" value="${fechaDefault}" class="s-input w-full font-mono-num" />
          </div>
          <div>
            <label class="block font-bold mb-1">Tipo de fecha</label>
            <select id="ev-tipo" class="s-input w-full">
              <option value="cumpleanos">Cumpleaños (se repite cada año)</option>
              <option value="evento_familiar">Evento puntual (solo ese año)</option>
              <option value="recordatorio">Recordatorio del hogar</option>
            </select>
          </div>
        </div>
        <div>
          <label class="block font-bold mb-1">Presupuesto estimado ($ ARS, opcional)</label>
          <input id="ev-monto" type="number" min="0" value="45000" class="s-input w-full font-mono-num" />
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="App.closeModal()" class="s-btn s-btn-outline">Cancelar</button>
          <button type="submit" class="s-btn s-btn-primary">Guardar fecha</button>
        </div>
      </form>
    `);
  }

  function submitNuevoEvento(e) {
    e.preventDefault();
    const hoyISO = state.data.configuracion.fechaActualSimulada || "2026-11-29";
    const fechaISO = document.getElementById("ev-fecha").value;
    if (!fechaISO || fechaISO < hoyISO) {
      return toast("No se pueden agendar fechas anteriores a hoy (29/11/2026).", "error");
    }
    const [anio, mes, dia] = fechaISO.split("-").map(Number);
    const tipo = document.getElementById("ev-tipo").value;
    state.data.eventosCalendario.push({
      id: Date.now(),
      titulo: document.getElementById("ev-tit").value.trim(),
      tipo,
      dia,
      mes,
      anio: tipo === "cumpleanos" ? null : anio,
      montoEstimado: Math.round(Number(document.getElementById("ev-monto").value || 0) * 100),
      activo: true
    });
    state.calendarioMes = mes;
    state.calendarioAnio = anio;
    closeModal();
    toast(`Fecha agendada para el ${String(dia).padStart(2, "0")}/${String(mes).padStart(2, "0")}/${anio}.`, "success");
    render();
  }

  function openModalNuevoUsuario() {
    openModal("Alta de Usuario Familiar (RF-U4)", `
      <form onsubmit="App.submitNuevoUsuario(event)" class="space-y-3 text-xs">
        <div><label class="block font-bold mb-1">Nombre completo</label><input id="nu-nom" type="text" required placeholder="Ej. Sofía Gómez" class="s-input w-full" /></div>
        <div><label class="block font-bold mb-1">Email</label><input id="nu-email" type="email" required placeholder="sofia@familia.test" class="s-input w-full" /></div>
        <div><label class="block font-bold mb-1">Rol Familiar</label><select id="nu-rol" class="s-input w-full"><option value="integrante">Integrante (Alacena y consulta)</option><option value="cogestor">Co-gestor (Finanzas y Súper)</option><option value="admin">Administrador (Control total)</option></select></div>
        <div class="flex justify-end gap-2 pt-2"><button type="button" onclick="App.closeModal()" class="s-btn s-btn-outline">Cancelar</button><button type="submit" class="s-btn s-btn-primary">Crear Usuario</button></div>
      </form>
    `);
  }
  function submitNuevoUsuario(e) {
    e.preventDefault();
    const nom = document.getElementById("nu-nom").value.trim();
    const email = document.getElementById("nu-email").value.trim().toLowerCase();
    if (state.data.usuarios.some(u => u.email.toLowerCase() === email)) return toast("409 EMAIL_DUPLICADO", "error");
    const initials = nom.split(" ").map(s => s[0]).join("").slice(0, 2).toUpperCase();
    state.data.usuarios.push({ id: Date.now(), nombre: nom, email, rol: document.getElementById("nu-rol").value, activo: true, avatar: initials || "UF", ultimoAcceso: "Recién creado", createdAt: new Date().toISOString() });
    closeModal(); toast(`Usuario ${nom} creado.`, "success"); render();
  }

  function cambiarRolUsuario(uid, nuevoRol) {
    if (uid === state.currentUser.id && nuevoRol !== "admin") { render(); return toast("422 OPERACION_SOBRE_SI_MISMO: Un admin no puede quitarse su propio rol admin.", "error"); }
    const u = state.data.usuarios.find(x => x.id === uid);
    u.rol = nuevoRol; toast(`Rol de ${u.nombre} actualizado a ${nuevoRol}.`, "success"); render();
  }
  function toggleActivoUsuario(uid) {
    if (uid === state.currentUser.id) return toast("422 OPERACION_SOBRE_SI_MISMO: No podés desactivar tu propio usuario.", "error");
    const u = state.data.usuarios.find(x => x.id === uid);
    u.activo = !u.activo; toast(`${u.nombre}: ${u.activo ? "Activo" : "Inactivo"}.`, "info"); render();
  }

  return {
    init() { render(); window.addEventListener("resize", () => { if (state.route === "/" && state.currentUser.rol !== "integrante") drawCharts(); }); },
    navigate, switchRole,
    setDevice(d) { state.device = d; state.mobileMenuOpen = false; render(); },
    toggleTheme() { state.darkMode = !state.darkMode; render(); },
    setPeriodoActivo(p) { state.periodoActivo = p; render(); },
    resetDemoData() { state = createFreshState(); toast("Datos iniciales restaurados.", "info"); render(); },
    toggleMobileMenuSheet() { state.mobileMenuOpen = !state.mobileMenuOpen; render(); },
    handleLoginSubmit, loginAsUser,
    handlePasswordChange(e) { e.preventDefault(); toast("Contraseña actualizada con hash bcryptjs.", "success"); },
    setPwaTab(t) { state.pwaGuideTab = t; render(); },
    getDashboardMetrics, getVisualAlerts,
    setFinanzasTab(t) { state.finanzasTab = t; render(); },
    toggleGastoFijo(id) { const g = state.data.gastosFijos.find(x => x.id === id); g.activo = !g.activo; render(); },
    openModalNuevoIngreso, submitNuevoIngreso,
    openModalNuevoGastoFijo, submitNuevoGastoFijo,
    openModalNuevoGastoVario, submitNuevoGastoVario,
    openModalMovimientoAhorro, submitMovimientoAhorro,
    openModalNuevaTarjeta, submitNuevaTarjeta,
    openTarjetaDetail(id) { state.selectedTarjetaId = id; navigate("/tarjetas/[id]"); },
    setTarjetaPeriodo(p) { state.tarjetaPeriodoResumen = p; render(); },
    openFacturaDetail(id) { state.selectedFacturaId = id; navigate("/facturas/[id]"); },
    updateDraftPeriodo(p) { state.nuevaFacturaDraft.periodo = p; render(); },
    updateDraftField(f, v) { state.nuevaFacturaDraft[f] = v; render(); },
    updateDraftPesos(f, v) { state.nuevaFacturaDraft[f] = Math.max(0, Math.round(Number(v || 0) * 100)); render(); },
    toggleDraftFijo(id, chk) { state.nuevaFacturaDraft.fijosSeleccionados[id] = chk; render(); },
    calculateNuevaFacturaPreview, confirmarEmitirFactura,
    openModalCierreMercaderia, ejecutarCierreMercaderia,
    openModalAnularFactura, ejecutarAnularFactura,
    setStockSearch(v) { state.stockSearch = v; render(); },
    toggleStockSoloFaltantes() { state.stockSoloFaltantes = !state.stockSoloFaltantes; render(); },
    setStockCategoria(c) { state.stockCategoriaFilter = c; render(); },
    consumirUnidad,
    getProdExistencia(id) { return (state.data.productos.find(p => p.id === Number(id)) || { existencia: 0 }).existencia; },
    openProductoDetail(id) { state.selectedProductoId = id; navigate("/stock/[id]"); },
    openModalAjusteAlacena, submitAjusteAlacena,
    openModalNuevoProducto, submitNuevoProducto,
    openModalEditarProducto, submitEditarProducto,
    openModalNuevaCategoria, submitNuevaCategoria,
    intentarDesactivarCategoria,
    setSuperFilter(f) { state.superFilter = f; render(); },
    getSuperCartSummary, toggleSuperItem, changeSuperQty, changeSuperPrice,
    openModalProductoExtraSuper, submitProductoExtraSuper,
    openModalCheckoutSuper, toggleCheckoutFields, updateCheckoutModalHint, submitCheckoutSuper,
    openModalDetalleCompra, openModalAnularCompra, submitAnularCompra,
    setCalendarioMes(m) { state.calendarioMes = m; render(); },
    setCalendarioAnio(a) { state.calendarioAnio = a; render(); },
    cambiarMesCalendario(delta) {
      let m = state.calendarioMes + delta;
      let a = state.calendarioAnio;
      if (m < 1) { m = 12; a -= 1; }
      if (m > 12) { m = 1; a += 1; }
      if (a < 2024) a = 2024;
      if (a > 2032) a = 2032;
      state.calendarioMes = m;
      state.calendarioAnio = a;
      render();
    },
    irHoyCalendario() {
      const [a, m] = (state.data.configuracion.fechaActualSimulada || "2026-11-29").split("-").map(Number);
      state.calendarioAnio = a;
      state.calendarioMes = m;
      render();
    },
    openModalNuevoEvento, submitNuevoEvento,
    setLibroSearch(v) { state.libroSearch = v; render(); },
    setLibroModulo(m) { state.libroModuloFilter = m; render(); },
    openModalNuevoUsuario, submitNuevoUsuario,
    cambiarRolUsuario, toggleActivoUsuario,
    resetPasswordDemo(uid) { const u = state.data.usuarios.find(x => x.id === uid); toast(`Clave temporal generada para ${u.email}.`, "info"); },
    updateConfig(k, v) { state.data.configuracion[k] = v; toast("Configuración guardada.", "success"); render(); },
    closeModal, toast
  };
})();

document.addEventListener("DOMContentLoaded", () => {
  window.App.init();
});
