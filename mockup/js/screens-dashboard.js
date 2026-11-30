/* ==========================================================================
   SIGFAF v1.0 — Pantallas: /login, / (Tablero + Alertas + Gráficos) y /finanzas
   ========================================================================== */

window.ScreensDashboard = (function () {
  const { formatARS, formatARSCompact, formatPeriodoLabel, getRoleMeta, brandLogo, icon, escapeHtml, forbiddenScreen } = window.UI;

  function renderLogin(state) {
    const isMobile = state.device === "mobile";
    return `
      <div class="${isMobile ? "p-4 py-6" : "min-h-[calc(100vh-60px)] flex items-center justify-center p-6"}">
        <div class="w-full max-w-md space-y-5">
          <div class="text-center space-y-2.5">
            <div class="mx-auto flex justify-center shadow-sm w-fit rounded-2xl">${brandLogo(60)}</div>
            <div class="inline-flex items-center gap-1.5 s-badge s-badge-warm">
              ${icon("home", 13)} Espacio Privado del Hogar
            </div>
            <h1 class="text-2xl font-extrabold tracking-tight">${escapeHtml(state.data.configuracion.nombreHogar)}</h1>
            <p class="text-sm text-[var(--text-muted)]">
              Cuentas mensuales, alacena y compras del súper en un solo lugar.
            </p>
          </div>

          <div class="s-card-strong p-5 space-y-4">
            <form onsubmit="App.handleLoginSubmit(event)" class="space-y-3.5">
              <div>
                <label class="block text-xs font-bold text-[var(--text-muted)] mb-1">Tu correo familiar</label>
                <input id="login-email" type="email" required value="${escapeHtml(state.currentUser.email)}" class="s-input w-full" placeholder="nombre@manca.familia" />
              </div>
              <div>
                <label class="block text-xs font-bold text-[var(--text-muted)] mb-1">Contraseña</label>
                <input id="login-pass" type="password" required value="FamiliaManca!" class="s-input w-full" placeholder="••••••••" />
              </div>
              <button type="submit" class="s-btn s-btn-primary w-full py-2.5">
                Entrar a casa
              </button>
            </form>

            <div class="pt-3 border-t border-[var(--border-subtle)] space-y-2">
              <div class="text-xs font-bold text-[var(--text-muted)]">
                O elegí quién sos para entrar rápido:
              </div>
              <div class="grid grid-cols-1 gap-2">
                ${state.data.usuarios.filter(u => u.activo).map(u => {
                  const rm = getRoleMeta(u.rol);
                  return `
                    <button type="button" onclick="App.loginAsUser(${u.id})" class="s-btn s-btn-outline justify-between w-full text-left py-2 px-3">
                      <span class="flex items-center gap-2.5">
                        <span class="w-8 h-8 rounded-full bg-[var(--warm-soft)] text-[var(--warm-accent)] font-bold text-xs flex items-center justify-center">${u.avatar}</span>
                        <span>
                          <span class="block text-xs font-bold text-[var(--text-main)]">${escapeHtml(u.nombre)}</span>
                          <span class="block text-[11px] text-[var(--text-muted)]">${escapeHtml(u.email)}</span>
                        </span>
                      </span>
                      <span class="s-badge ${rm.badge}">${rm.short}</span>
                    </button>
                  `;
                }).join("")}
              </div>
            </div>
          </div>

          <p class="text-center text-xs text-[var(--text-soft)]">
            App familiar privada · No pide claves bancarias ni números de tarjeta.
          </p>
        </div>
      </div>
    `;
  }

  function renderHome(state) {
    const rol = state.currentUser.rol;
    const periodo = state.periodoActivo;
    const isMobile = state.device === "mobile";

    const metricas = App.getDashboardMetrics(periodo);
    const alertas = App.getVisualAlerts(periodo);

    if (rol === "integrante") {
      return renderIntegranteHome(state, metricas, isMobile);
    }

    const merc = metricas.mercaderia;
    const pct = Math.min(130, Math.round(merc.porcentaje));
    const barColor = merc.porcentaje > 100 ? "bg-red-600" : merc.porcentaje >= 80 ? "bg-amber-500" : "bg-emerald-600";
    const badgeColor = merc.porcentaje > 100 ? "s-badge-red" : merc.porcentaje >= 80 ? "s-badge-amber" : "s-badge-green";

    return `
      <div class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div class="flex items-center gap-2">
              <h1 class="${isMobile ? "text-lg" : "text-2xl"} font-extrabold tracking-tight">Hola, ${escapeHtml(state.currentUser.nombre.split(" ")[0])}</h1>
              <span class="s-badge s-badge-warm">${formatPeriodoLabel(periodo)}</span>
            </div>
            <p class="text-xs sm:text-sm text-[var(--text-muted)]">
              Así vienen las cuentas de la <strong>${escapeHtml(state.data.configuracion.nombreHogar)}</strong>, los ahorros y la mercadería del mes.
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button onclick="App.navigate('/supermercado')" class="s-btn s-btn-outline text-xs sm:text-sm">
              ${icon("cart", 16)} Lista del Súper
            </button>
            ${rol === "admin" ? `
              <button onclick="App.navigate('/facturas/nueva')" class="s-btn s-btn-primary text-xs sm:text-sm">
                ${icon("receipt", 16)} Armar Cuentas del Mes
              </button>
            ` : `
              <button onclick="App.navigate('/facturas')" class="s-btn s-btn-primary text-xs sm:text-sm">
                ${icon("receipt", 16)} Ver Cuentas del Mes
              </button>
            `}
          </div>
        </div>

        <!-- RF-T1: Bento Grid 4 KPIs -->
        <div class="grid ${isMobile ? "grid-cols-1 gap-3" : "grid-cols-4 gap-4"}">
          <div class="s-card p-4 space-y-1.5 border-l-4 border-l-emerald-600">
            <div class="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
              <span>Ingresos del Mes</span>
              <span class="text-emerald-600">${icon("wallet", 16)}</span>
            </div>
            <div class="text-xl font-extrabold font-mono-num">${formatARS(metricas.ingresosMes)}</div>
            <div class="text-xs text-[var(--text-soft)]">${metricas.cantIngresos} ingresos activos en ${periodo}</div>
          </div>

          <div class="s-card p-4 space-y-1.5 border-l-4 border-l-blue-600">
            <div class="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
              <span>Compromisos Factura</span>
              <span class="text-blue-600">${icon("receipt", 16)}</span>
            </div>
            <div class="text-xl font-extrabold font-mono-num">${formatARS(metricas.compromisosFactura)}</div>
            <div class="flex items-center justify-between text-xs">
              <span class="text-[var(--text-soft)]">${metricas.facturaActiva ? `Fact. ${metricas.facturaActiva.numeroFormateado}` : "Sin factura emitida"}</span>
              ${metricas.facturaActiva
                ? `<button onclick="App.openFacturaDetail(${metricas.facturaActiva.id})" class="text-teal-600 dark:text-teal-400 font-semibold hover:underline">Ver PDF</button>`
                : `<button onclick="App.navigate('/facturas/nueva')" class="text-teal-600 font-semibold hover:underline">Emitir</button>`}
            </div>
          </div>

          <div class="s-card p-4 space-y-1.5 border-l-4 border-l-teal-600">
            <div class="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
              <span>Fondo Acumulado Ahorros</span>
              <span class="text-teal-600">${icon("piggy", 16)}</span>
            </div>
            <div class="text-xl font-extrabold font-mono-num text-teal-700 dark:text-teal-400">${formatARS(metricas.ahorroAcumulado)}</div>
            <div class="text-xs text-[var(--text-soft)]">Incluye pases automáticos por sobrante</div>
          </div>

          <div class="s-card-strong p-4 space-y-2 border-l-4 ${merc.porcentaje > 100 ? "border-l-red-600" : merc.porcentaje >= 80 ? "border-l-amber-500" : "border-l-emerald-600"}">
            <div class="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
              <span>Disponible Mercadería (Contado)</span>
              <span class="s-badge ${badgeColor} font-mono-num">${Math.round(merc.porcentaje)}% usado</span>
            </div>
            <div class="text-xl font-extrabold font-mono-num ${merc.disponible < 0 ? "text-red-600" : ""}">
              ${formatARS(merc.disponible)}
            </div>
            <div class="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div class="${barColor} h-full rounded-full transition-all" style="width: ${Math.min(100, pct)}%"></div>
            </div>
            <div class="flex justify-between text-[11px] text-[var(--text-soft)] font-mono-num">
              <span>Gastado: ${formatARSCompact(merc.gastadoContado)}</span>
              <span>Presup.: ${formatARSCompact(merc.presupuesto)}</span>
            </div>
          </div>
        </div>

        <!-- RF-T2: Centro de Alertas Visuales In-App -->
        <div class="s-card-strong p-4 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
            <div class="flex items-center gap-2">
              <span class="w-8 h-8 rounded-lg s-badge-amber flex items-center justify-center">${icon("bell", 17)}</span>
              <div>
                <h2 class="text-sm font-bold">Centro de Alertas Visuales In-App (${alertas.length})</h2>
                <p class="text-xs text-[var(--text-muted)]">Notificaciones 100 % internas sin costos de SMS o WhatsApp API (RF-T2)</p>
              </div>
            </div>
            <span class="s-badge s-badge-neutral text-[11px]">Día Admin: ${state.data.configuracion.diaAdministracion} · Cierre TC: ${state.data.configuracion.cierreTarjetasDefault}</span>
          </div>

          <div class="grid ${isMobile ? "grid-cols-1 gap-2.5" : "grid-cols-2 gap-3"}">
            ${alertas.map(a => `
              <div class="p-3 rounded-lg border flex items-start justify-between gap-3 ${
                a.severidad === "danger"
                  ? "bg-red-50/70 dark:bg-red-950/25 border-red-300 dark:border-red-800/60"
                  : a.severidad === "warning"
                  ? "bg-amber-50/70 dark:bg-amber-950/25 border-amber-300 dark:border-amber-800/60"
                  : "bg-teal-50/60 dark:bg-teal-950/25 border-teal-300 dark:border-teal-800/60"
              }">
                <div class="space-y-1">
                  <div class="flex items-center gap-1.5">
                    <span class="s-badge ${a.severidad === "danger" ? "s-badge-red" : a.severidad === "warning" ? "s-badge-amber" : "s-badge-teal"}">${a.categoria}</span>
                    <span class="text-xs font-bold">${escapeHtml(a.titulo)}</span>
                  </div>
                  <p class="text-xs text-[var(--text-muted)] leading-relaxed">${escapeHtml(a.detalle)}</p>
                </div>
                <button onclick="${a.accionJs}" class="s-btn s-btn-outline text-xs py-1.5 px-2.5 shrink-0">
                  ${escapeHtml(a.accionTexto)}
                </button>
              </div>
            `).join("")}
          </div>
        </div>

        <!-- RF-T3: Gráficos Analíticos -->
        <div class="grid ${isMobile ? "grid-cols-1 gap-4" : "grid-cols-12 gap-4"}">
          <div class="${isMobile ? "" : "col-span-7"} s-card p-4 space-y-3">
            <div class="flex items-center justify-between">
              <div>
                <h3 class="text-sm font-bold">Cómo venimos en los últimos 6 meses</h3>
                <p class="text-xs text-[var(--text-muted)]">Ingresos de la familia vs. gastos totales y ahorro</p>
              </div>
              <div class="flex items-center gap-3 text-[11px] font-semibold">
                <span class="flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-sm bg-[#2d6a57] inline-block"></span>Ingresos</span>
                <span class="flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-sm bg-[#c2653c] inline-block"></span>Gastos</span>
                <span class="flex items-center gap-1"><span class="w-2.5 h-2.5 rounded-sm bg-[#1f7a4c] inline-block"></span>Ahorro</span>
              </div>
            </div>
            <div class="w-full overflow-hidden">
              <canvas id="chart-seis-meses" height="${isMobile ? "210" : "220"}" class="w-full"></canvas>
            </div>
          </div>

          <div class="${isMobile ? "" : "col-span-5"} s-card p-4 space-y-3">
            <div>
              <h3 class="text-sm font-bold">Distribución del Mes (${periodo})</h3>
              <p class="text-xs text-[var(--text-muted)]">Participación por rubro sobre compromisos y ahorro</p>
            </div>
            <div class="flex ${isMobile ? "flex-col" : "items-center"} gap-4">
              <div class="mx-auto shrink-0">
                <canvas id="chart-distribucion" width="165" height="165"></canvas>
              </div>
              <div class="flex-1 space-y-1.5 text-xs">
                ${metricas.distribucion.map(item => `
                  <div class="flex items-center justify-between gap-2 py-1 border-b border-[var(--border-subtle)] last:border-none">
                    <span class="flex items-center gap-2">
                      <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${item.color}"></span>
                      <span class="font-medium">${escapeHtml(item.label)}</span>
                    </span>
                    <span class="font-mono-num font-bold">${formatARSCompact(item.valor)}</span>
                  </div>
                `).join("")}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderIntegranteHome(state, metricas, isMobile) {
    const faltantes = state.data.productos.filter(p => p.activo && p.existencia <= p.stockMinimo);
    return `
      <div class="space-y-4">
        <div class="s-card-strong p-4 flex flex-wrap items-center justify-between gap-3 bg-teal-600/5">
          <div>
            <span class="s-badge s-badge-neutral mb-1">Vista Doméstica Familiar · Rol Integrante</span>
            <h1 class="text-xl font-extrabold">¡Hola, ${escapeHtml(state.currentUser.nombre.split(" ")[0])}!</h1>
            <p class="text-xs text-[var(--text-muted)]">
              Descontá lo que se consume en cocina en 2 toques o consultá la lista del súper y próximos cumpleaños.
            </p>
          </div>
          <div class="flex gap-2">
            <button onclick="App.navigate('/stock')" class="s-btn s-btn-primary">
              ${icon("box", 16)} Ir a Alacena (- / +)
            </button>
            <button onclick="App.navigate('/supermercado')" class="s-btn s-btn-outline">
              ${icon("cart", 16)} Ver Lista Súper
            </button>
          </div>
        </div>

        <div class="grid ${isMobile ? "grid-cols-2 gap-3" : "grid-cols-3 gap-4"}">
          <div class="s-card p-4 border-l-4 border-l-red-500">
            <div class="text-xs text-[var(--text-muted)] font-semibold">Faltantes en Alacena</div>
            <div class="text-2xl font-extrabold font-mono-num text-red-600 mt-1">${faltantes.length}</div>
            <div class="text-xs text-[var(--text-soft)]">Productos para reponer</div>
          </div>
          <div class="s-card p-4 border-l-4 border-l-amber-500">
            <div class="text-xs text-[var(--text-muted)] font-semibold">Cumpleaños del Mes</div>
            <div class="text-2xl font-extrabold font-mono-num mt-1">${metricas.cumpleanosMes.length}</div>
            <div class="text-xs text-[var(--text-soft)]">En el calendario familiar</div>
          </div>
          <div class="${isMobile ? "col-span-2" : ""} s-card p-4 border-l-4 border-l-emerald-600">
            <div class="text-xs text-[var(--text-muted)] font-semibold">Productos Activos del Hogar</div>
            <div class="text-2xl font-extrabold font-mono-num mt-1">${state.data.productos.filter(p => p.activo).length}</div>
            <div class="text-xs text-[var(--text-soft)]">Catálogo semilla de 42 productos</div>
          </div>
        </div>

        <div class="s-card p-4 space-y-3">
          <div class="flex items-center justify-between">
            <h2 class="text-sm font-bold flex items-center gap-2">${icon("alert", 16, "text-red-500")} Faltantes urgentes para reponer</h2>
            <button onclick="App.navigate('/stock')" class="text-xs font-bold text-teal-600 hover:underline">Abrir Stock completo →</button>
          </div>
          <div class="grid ${isMobile ? "grid-cols-1 gap-2" : "grid-cols-2 gap-2.5"}">
            ${faltantes.map(p => `
              <div class="p-3 rounded-lg s-muted flex items-center justify-between gap-2">
                <div>
                  <div class="text-sm font-bold">${escapeHtml(p.nombre)}</div>
                  <div class="text-xs text-[var(--text-muted)]">Quedan: <strong>${p.existencia} u.</strong> (Mínimo: ${p.stockMinimo} u.)</div>
                </div>
                <span class="s-badge s-badge-red">Faltante</span>
              </div>
            `).join("")}
          </div>
        </div>
      </div>
    `;
  }

  function renderFinanzas(state) {
    if (state.currentUser.rol === "integrante") {
      return forbiddenScreen("Finanzas Familiares (/finanzas)", "admin o cogestor");
    }

    const tab = state.finanzasTab || "ingresos";
    const periodo = state.periodoActivo;
    const isMobile = state.device === "mobile";

    const ingresosMes = state.data.ingresos.filter(i => i.activo && i.periodo === periodo);
    const totalIngresos = ingresosMes.reduce((acc, x) => acc + x.importe, 0);

    const gastosFijos = state.data.gastosFijos;
    const totalFijosActivos = gastosFijos.filter(g => g.activo).reduce((acc, x) => acc + x.importeBase, 0);

    const gastosVariosMes = state.data.gastosVarios.filter(g => g.activo && g.periodo === periodo);
    const totalVariosContado = gastosVariosMes.filter(g => g.modalidadPago === "contado").reduce((acc, x) => acc + x.importe, 0);
    const totalVariosCredito = gastosVariosMes.filter(g => g.modalidadPago === "credito").reduce((acc, x) => acc + x.importe, 0);

    const ahorros = state.data.ahorrosMovimientos;
    const saldoAhorroTotal = ahorros.reduce((acc, x) => acc + x.importe, 0);

    return `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="${isMobile ? "text-lg" : "text-2xl"} font-extrabold tracking-tight">Finanzas y Ahorros</h1>
            <p class="text-xs sm:text-sm text-[var(--text-muted)]">
              Ingresos, compromisos fijos recurrentes, gastos varios (Contado / Crédito) y Fondo Familiar (${formatPeriodoLabel(periodo)}).
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            ${tab === "ingresos" ? `<button onclick="App.openModalNuevoIngreso()" class="s-btn s-btn-primary">${icon("plus", 16)} Nuevo Ingreso</button>` : ""}
            ${tab === "fijos" ? `<button onclick="App.openModalNuevoGastoFijo()" class="s-btn s-btn-primary">${icon("plus", 16)} Nuevo Gasto Fijo</button>` : ""}
            ${tab === "varios" ? `<button onclick="App.openModalNuevoGastoVario()" class="s-btn s-btn-primary">${icon("plus", 16)} Registrar Gasto Vario</button>` : ""}
            ${tab === "ahorros" ? `
              <button onclick="App.openModalMovimientoAhorro('aporte_manual')" class="s-btn s-btn-primary">${icon("plus", 16)} Aportar Ahorro</button>
              <button onclick="App.openModalMovimientoAhorro('retiro')" class="s-btn s-btn-outline">${icon("minus", 16)} Retiro</button>
            ` : ""}
          </div>
        </div>

        <div class="flex overflow-x-auto gap-1.5 p-1 s-muted rounded-xl border border-[var(--border-subtle)]">
          ${[
            { id: "ingresos", label: "Ingresos", amount: formatARSCompact(totalIngresos) },
            { id: "fijos", label: "Gastos Fijos", amount: formatARSCompact(totalFijosActivos) },
            { id: "varios", label: "Gastos Varios", amount: formatARSCompact(totalVariosContado + totalVariosCredito) },
            { id: "ahorros", label: "Ahorros de Casa", amount: formatARSCompact(saldoAhorroTotal) }
          ].map(t => `
            <button onclick="App.setFinanzasTab('${t.id}')" class="flex-1 min-w-[140px] py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-between gap-2 ${
              tab === t.id ? "bg-[var(--bg-surface)] text-[var(--primary)] shadow-sm border border-[var(--border-color)]" : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
            }">
              <span>${t.label}</span>
              <span class="font-mono-num text-[11px] opacity-85">${t.amount}</span>
            </button>
          `).join("")}
        </div>

        ${tab === "ingresos" ? `
          <div class="s-card overflow-hidden">
            <div class="p-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <span class="text-sm font-bold">Ingresos registrados en ${periodo}</span>
              <span class="s-badge s-badge-green font-mono-num">Total: ${formatARS(totalIngresos)}</span>
            </div>
            ${ingresosMes.length === 0 ? `
              <div class="p-8 text-center text-sm text-[var(--text-muted)]">No hay ingresos cargados en este período.</div>
            ` : isMobile ? `
              <div class="divide-y divide-[var(--border-subtle)]">
                ${ingresosMes.map(i => `
                  <div class="p-3.5 flex items-center justify-between gap-2">
                    <div>
                      <div class="text-sm font-bold">${escapeHtml(i.descripcion)}</div>
                      <div class="text-xs text-[var(--text-muted)]">${i.fecha} · ${escapeHtml(i.fuente)}</div>
                    </div>
                    <div class="font-mono-num font-bold text-emerald-600">${formatARS(i.importe)}</div>
                  </div>
                `).join("")}
              </div>
            ` : `
              <table class="s-table">
                <thead><tr><th>Fecha</th><th>Descripción</th><th>Categoría / Fuente</th><th class="text-right">Importe</th></tr></thead>
                <tbody>
                  ${ingresosMes.map(i => `
                    <tr>
                      <td class="font-mono-num text-xs">${i.fecha}</td>
                      <td class="font-semibold">${escapeHtml(i.descripcion)}</td>
                      <td><span class="s-badge s-badge-neutral">${escapeHtml(i.fuente)}</span></td>
                      <td class="text-right font-mono-num font-bold text-emerald-600">${formatARS(i.importe)}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            `}
          </div>
        ` : ""}

        ${tab === "fijos" ? `
          <div class="s-card overflow-hidden">
            <div class="p-4 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
              <div>
                <span class="text-sm font-bold">Plantilla de Gastos Fijos Recurrentes</span>
                <p class="text-xs text-[var(--text-muted)]">Se precargan automáticamente al armar cada Factura Mensual Familiar.</p>
              </div>
              <span class="s-badge s-badge-teal font-mono-num">Base Mensual Activa: ${formatARS(totalFijosActivos)}</span>
            </div>
            ${isMobile ? `
              <div class="divide-y divide-[var(--border-subtle)]">
                ${gastosFijos.map(g => `
                  <div class="p-3.5 flex items-center justify-between gap-3">
                    <div>
                      <div class="text-sm font-bold ${!g.activo ? "line-through opacity-50" : ""}">${escapeHtml(g.nombre)}</div>
                      <div class="text-xs text-[var(--text-muted)]">${g.categoria} · Vence día ${g.diaVencimiento}</div>
                    </div>
                    <div class="text-right space-y-1">
                      <div class="font-mono-num font-bold">${formatARS(g.importeBase)}</div>
                      <button onclick="App.toggleGastoFijo(${g.id})" class="text-[11px] underline text-teal-600">${g.activo ? "Pausar" : "Activar"}</button>
                    </div>
                  </div>
                `).join("")}
              </div>
            ` : `
              <table class="s-table">
                <thead><tr><th>Compromiso Fijo</th><th>Categoría</th><th>Venc. Estimado</th><th>Estado</th><th class="text-right">Importe Base</th><th class="text-right">Acción</th></tr></thead>
                <tbody>
                  ${gastosFijos.map(g => `
                    <tr class="${!g.activo ? "opacity-55" : ""}">
                      <td class="font-semibold">${escapeHtml(g.nombre)}</td>
                      <td><span class="s-badge s-badge-neutral">${escapeHtml(g.categoria)}</span></td>
                      <td class="font-mono-num text-xs">Día ${g.diaVencimiento}</td>
                      <td><span class="s-badge ${g.activo ? "s-badge-green" : "s-badge-neutral"}">${g.activo ? "Activo" : "Inactivo"}</span></td>
                      <td class="text-right font-mono-num font-bold">${formatARS(g.importeBase)}</td>
                      <td class="text-right"><button onclick="App.toggleGastoFijo(${g.id})" class="s-btn s-btn-outline text-xs py-1 px-2.5">${g.activo ? "Pausar" : "Activar"}</button></td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            `}
          </div>
        ` : ""}

        ${tab === "varios" ? `
          <div class="space-y-3">
            <div class="grid ${isMobile ? "grid-cols-1 gap-2.5" : "grid-cols-2 gap-4"}">
              <div class="s-card p-3.5 flex items-center justify-between">
                <div>
                  <div class="text-xs text-[var(--text-muted)] font-semibold">Varios al Contado en ${periodo}</div>
                  <div class="text-xs text-[var(--text-soft)]">Impacta directo en liquidación del mes</div>
                </div>
                <div class="text-lg font-extrabold font-mono-num">${formatARS(totalVariosContado)}</div>
              </div>
              <div class="s-card p-3.5 flex items-center justify-between">
                <div>
                  <div class="text-xs text-[var(--text-muted)] font-semibold">Originados con Tarjeta en ${periodo}</div>
                  <div class="text-xs text-[var(--text-soft)]">Prorrateados en N cuotas según corte día 28</div>
                </div>
                <div class="text-lg font-extrabold font-mono-num text-blue-600 dark:text-blue-400">${formatARS(totalVariosCredito)}</div>
              </div>
            </div>
            <div class="s-card overflow-hidden">
              ${gastosVariosMes.length === 0 ? `<div class="p-8 text-center text-sm text-[var(--text-muted)]">Sin gastos varios en ${periodo}.</div>` : `
                <div class="divide-y divide-[var(--border-subtle)]">
                  ${gastosVariosMes.map(gv => {
                    const tj = gv.tarjetaId ? state.data.tarjetas.find(t => t.id === gv.tarjetaId) : null;
                    return `
                      <div class="p-3.5 flex flex-wrap items-center justify-between gap-3">
                        <div class="space-y-0.5">
                          <div class="flex items-center gap-2">
                            <span class="text-sm font-bold">${escapeHtml(gv.descripcion)}</span>
                            ${gv.compraSuperId ? `<span class="s-badge s-badge-teal">Origen Modo Súper</span>` : ""}
                          </div>
                          <div class="text-xs text-[var(--text-muted)]">
                            Fecha: <span class="font-mono-num">${gv.fecha}</span> ·
                            ${gv.modalidadPago === "contado"
                              ? `<span class="font-semibold">Contado (${gv.medioContado})</span>`
                              : `<span class="font-semibold text-blue-600 dark:text-blue-400">Crédito ${tj ? tj.nombre : ""} en ${gv.cantidadCuotas} cuota(s)</span>`}
                          </div>
                        </div>
                        <div class="font-mono-num font-bold text-sm">${formatARS(gv.importe)}</div>
                      </div>
                    `;
                  }).join("")}
                </div>
              `}
            </div>
          </div>
        ` : ""}

        ${tab === "ahorros" ? `
          <div class="space-y-4">
            <div class="s-card-strong p-5 bg-gradient-to-r from-teal-700/10 to-emerald-600/5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <span class="s-badge s-badge-teal mb-1">Reserva Familiar Protegida (RF-F4)</span>
                <div class="text-2xl sm:text-3xl font-extrabold font-mono-num mt-1">${formatARS(saldoAhorroTotal)}</div>
                <p class="text-xs text-[var(--text-muted)] mt-1">
                  Se nutre del ahorro planificado en cada Factura Mensual, aportes manuales y el <strong>sobrante automático de Variable de Mercadería</strong> al cerrar cada mes.
                </p>
              </div>
            </div>
            <div class="s-card overflow-hidden">
              <div class="p-3.5 border-b border-[var(--border-subtle)] text-sm font-bold">Historial de Movimientos de Ahorro</div>
              <div class="divide-y divide-[var(--border-subtle)]">
                ${[...ahorros].reverse().map(a => `
                  <div class="p-3.5 flex items-center justify-between gap-3">
                    <div>
                      <div class="flex items-center gap-2">
                        <span class="s-badge ${
                          a.tipo === "sobrante_mercaderia" ? "s-badge-green" :
                          a.tipo === "aporte_factura" ? "s-badge-teal" :
                          a.tipo === "retiro" ? "s-badge-red" : "s-badge-neutral"
                        }">${a.tipo.replace(/_/g, " ")}</span>
                        <span class="text-sm font-semibold">${escapeHtml(a.descripcion)}</span>
                      </div>
                      <div class="text-xs text-[var(--text-muted)] font-mono-num mt-0.5">${a.fecha} · Período ${a.periodo}</div>
                    </div>
                    <div class="font-mono-num font-bold ${a.importe >= 0 ? "text-emerald-600" : "text-red-600"}">
                      ${formatARS(a.importe, true)}
                    </div>
                  </div>
                `).join("")}
              </div>
            </div>
          </div>
        ` : ""}
      </div>
    `;
  }

  return { renderLogin, renderHome, renderFinanzas };
})();
