/* ==========================================================================
   SIGFAF v1.0 — Pantallas: /tarjetas, /tarjetas/[id], /facturas, /facturas/nueva, /facturas/[id]
   ========================================================================== */

window.ScreensTarjetasFacturas = (function () {
  const { formatARS, formatARSCompact, nextPeriodo, brandLogo, icon, escapeHtml, forbiddenScreen } = window.UI;

  function renderTarjetas(state) {
    if (state.currentUser.rol === "integrante") {
      return forbiddenScreen("Tarjetas de Crédito (/tarjetas)", "admin o cogestor");
    }
    const isMobile = state.device === "mobile";
    const periodo = state.periodoActivo;
    const proxPeriodo = nextPeriodo(periodo);
    const isAdmin = state.currentUser.rol === "admin";

    return `
      <div class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="${isMobile ? "text-lg" : "text-2xl"} font-extrabold tracking-tight">Tarjetas de Crédito y Cuotas</h1>
            <p class="text-xs sm:text-sm text-[var(--text-muted)]">
              Cierre por defecto el <strong>día 28</strong> (RF-TC1..3). Nunca se almacenan números completos de tarjeta ni claves.
            </p>
          </div>
          ${isAdmin ? `
            <button onclick="App.openModalNuevaTarjeta()" class="s-btn s-btn-primary">${icon("plus", 16)} Nueva Tarjeta</button>
          ` : `<span class="s-badge s-badge-neutral">Modo Consulta / Uso (Co-gestor)</span>`}
        </div>

        <div class="s-card p-3.5 bg-blue-50/70 dark:bg-blue-950/25 border-blue-300 dark:border-blue-800/60">
          <div class="flex items-start gap-2.5">
            <span class="s-badge s-badge-teal mt-0.5">Regla RF-TC2</span>
            <p class="text-xs text-[var(--text-main)] leading-relaxed">
              <strong>Corte Día 28 Exacto:</strong> Compras con fecha <code>≤ día de cierre</code> impactan su <strong>Cuota 1 en el mes actual</strong>; compras posteriores (días 29, 30 o 31) pasan automáticamente al <strong>resumen del mes siguiente</strong>. El resto de centavos se asigna a la Cuota 1 sin error de redondeo.
            </p>
          </div>
        </div>

        <div class="grid ${isMobile ? "grid-cols-1 gap-4" : "grid-cols-2 gap-5"}">
          ${state.data.tarjetas.map(t => {
      const cuotasActual = state.data.cuotasTarjeta.filter(c => c.activa && c.tarjetaId === t.id && c.periodoResumen === periodo);
      const totalActual = cuotasActual.reduce((a, c) => a + c.importeCuota, 0);
      const cuotasProx = state.data.cuotasTarjeta.filter(c => c.activa && c.tarjetaId === t.id && c.periodoResumen === proxPeriodo);
      const totalProx = cuotasProx.reduce((a, c) => a + c.importeCuota, 0);

      return `
              <div class="s-card-strong overflow-hidden flex flex-col">
                <div class="p-5 text-white bg-gradient-to-br ${t.color} space-y-4">
                  <div class="flex items-center justify-between">
                    <span class="text-xs uppercase tracking-widest opacity-80 font-bold">${escapeHtml(t.marca)} · Crédito Familiar</span>
                    <span class="px-2 py-0.5 rounded-full text-[11px] bg-white/20 font-semibold">${t.activa ? "Activa" : "Inactiva"}</span>
                  </div>
                  <div>
                    <div class="text-lg font-extrabold">${escapeHtml(t.nombre)}</div>
                    <div class="font-mono-num text-sm tracking-widest opacity-90 mt-1">•••• •••• •••• ${t.ultimos4 || "S/D"}</div>
                  </div>
                  <div class="flex items-center justify-between text-xs pt-2 border-t border-white/15">
                    <span>Cierre mensual: <strong>Día ${t.diaCierre}</strong></span>
                    <span>Vencimiento: <strong>Día ${t.diaVencimiento}</strong></span>
                  </div>
                </div>
                <div class="p-4 space-y-3 flex-1 flex flex-col justify-between">
                  <div class="grid grid-cols-2 gap-3">
                    <div class="p-3 rounded-lg s-muted">
                      <div class="text-[11px] text-[var(--text-muted)] font-semibold">Resumen ${periodo}</div>
                      <div class="text-base font-extrabold font-mono-num mt-0.5">${formatARS(totalActual)}</div>
                      <div class="text-[11px] text-[var(--text-soft)]">${cuotasActual.length} cuota(s) activas</div>
                    </div>
                    <div class="p-3 rounded-lg s-muted">
                      <div class="text-[11px] text-[var(--text-muted)] font-semibold">Proyección ${proxPeriodo}</div>
                      <div class="text-base font-extrabold font-mono-num text-blue-600 dark:text-blue-400 mt-0.5">${formatARS(totalProx)}</div>
                      <div class="text-[11px] text-[var(--text-soft)]">${cuotasProx.length} cuota(s) proyectadas</div>
                    </div>
                  </div>
                  <button onclick="App.openTarjetaDetail(${t.id})" class="s-btn s-btn-primary w-full">
                    ${icon("card", 16)} Ver Resumen Detallado y Cuotas →
                  </button>
                </div>
              </div>
            `;
    }).join("")}
        </div>
      </div>
    `;
  }

  function renderTarjetaDetalle(state) {
    if (state.currentUser.rol === "integrante") {
      return forbiddenScreen("Detalle de Tarjeta (/tarjetas/[id])", "admin o cogestor");
    }
    const isMobile = state.device === "mobile";
    const tarjeta = state.data.tarjetas.find(t => t.id === state.selectedTarjetaId) || state.data.tarjetas[0];
    const periodoResumen = state.tarjetaPeriodoResumen || state.periodoActivo;
    const cuotasPeriodo = state.data.cuotasTarjeta.filter(c => c.activa && c.tarjetaId === tarjeta.id && c.periodoResumen === periodoResumen);
    const totalResumen = cuotasPeriodo.reduce((acc, c) => acc + c.importeCuota, 0);
    const periodosDisponibles = ["2026-11", "2026-12", "2027-01", "2027-02"];

    return `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <button onclick="App.navigate('/tarjetas')" class="s-btn s-btn-outline px-2.5 py-2">${icon("arrowLeft", 16)}</button>
            <div>
              <div class="flex items-center gap-2">
                <h1 class="${isMobile ? "text-lg" : "text-2xl"} font-extrabold">${escapeHtml(tarjeta.nombre)}</h1>
                <span class="s-badge s-badge-neutral font-mono-num">*${tarjeta.ultimos4}</span>
              </div>
              <p class="text-xs text-[var(--text-muted)]">Cierre: <strong>Día ${tarjeta.diaCierre}</strong> · Vencimiento: <strong>Día ${tarjeta.diaVencimiento}</strong></p>
            </div>
          </div>
          <select onchange="App.openTarjetaDetail(Number(this.value))" class="s-input py-1.5 text-xs font-semibold">
            ${state.data.tarjetas.map(t => `<option value="${t.id}" ${t.id === tarjeta.id ? "selected" : ""}>${escapeHtml(t.nombre)} (*${t.ultimos4})</option>`).join("")}
          </select>
        </div>

        <div class="s-card p-4 flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap gap-1.5">
            ${periodosDisponibles.map(p => {
      const sumP = state.data.cuotasTarjeta.filter(c => c.activa && c.tarjetaId === tarjeta.id && c.periodoResumen === p).reduce((a, b) => a + b.importeCuota, 0);
      return `
                <button onclick="App.setTarjetaPeriodo('${p}')" class="px-3 py-2 rounded-lg text-xs font-bold border transition-all ${periodoResumen === p ? "bg-teal-700 text-white border-teal-700" : "s-muted border-[var(--border-color)] text-[var(--text-main)]"
        }">
                  <div>Resumen ${p}</div>
                  <div class="font-mono-num text-[11px] opacity-90">${formatARSCompact(sumP)}</div>
                </button>
              `;
    }).join("")}
          </div>
          <div class="text-right">
            <div class="text-xs text-[var(--text-muted)] font-semibold">Total a incluir en Factura ${periodoResumen}</div>
            <div class="text-2xl font-extrabold font-mono-num text-teal-700 dark:text-teal-400">${formatARS(totalResumen)}</div>
          </div>
        </div>

        <div class="s-card overflow-hidden">
          <div class="p-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <span class="text-sm font-bold">Cuotas vigentes con vencimiento en ${periodoResumen}</span>
            <span class="s-badge s-badge-teal">${cuotasPeriodo.length} renglón(es)</span>
          </div>
          ${cuotasPeriodo.length === 0 ? `<div class="p-8 text-center text-sm text-[var(--text-muted)]">No hay cuotas programadas para ${periodoResumen} en esta tarjeta.</div>` : isMobile ? `
            <div class="divide-y divide-[var(--border-subtle)]">
              ${cuotasPeriodo.map(c => `
                <div class="p-3.5 space-y-1">
                  <div class="flex items-center justify-between">
                    <span class="s-badge s-badge-amber font-mono-num">Cuota ${c.numeroCuota}/${c.totalCuotas}</span>
                    <span class="font-mono-num font-bold">${formatARS(c.importeCuota)}</span>
                  </div>
                  <div class="text-sm font-semibold">${escapeHtml(c.descripcion)}</div>
                  <div class="text-xs text-[var(--text-muted)]">Fecha compra original: ${c.fechaCompra}</div>
                </div>
              `).join("")}
            </div>
          ` : `
            <table class="s-table">
              <thead><tr><th>Fecha Compra</th><th>Concepto / Origen</th><th>Cuota</th><th>Período Resumen</th><th class="text-right">Importe Exacto</th></tr></thead>
              <tbody>
                ${cuotasPeriodo.map(c => `
                  <tr>
                    <td class="font-mono-num text-xs">${c.fechaCompra}</td>
                    <td class="font-semibold">${escapeHtml(c.descripcion)}</td>
                    <td><span class="s-badge s-badge-amber font-mono-num">Cuota ${c.numeroCuota} de ${c.totalCuotas}</span></td>
                    <td class="font-mono-num text-xs">${c.periodoResumen}</td>
                    <td class="text-right font-mono-num font-bold">${formatARS(c.importeCuota)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          `}
        </div>
      </div>
    `;
  }

  function renderFacturasList(state) {
    if (state.currentUser.rol === "integrante") {
      return forbiddenScreen("Facturas Mensuales (/facturas)", "admin o cogestor");
    }
    const isMobile = state.device === "mobile";
    const isAdmin = state.currentUser.rol === "admin";
    const facturas = [...state.data.facturasMensuales].sort((a, b) => b.id - a.id);

    return `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="${isMobile ? "text-lg" : "text-2xl"} font-extrabold tracking-tight">Facturas Mensuales Familiares</h1>
            <p class="text-xs sm:text-sm text-[var(--text-muted)]">Liquidaciones internas mensuales (unicidad de 1 activa por período, PDF A4 CR-01 y cierre de mercadería).</p>
          </div>
          ${isAdmin ? `<button onclick="App.navigate('/facturas/nueva')" class="s-btn s-btn-primary">${icon("plus", 16)} Emitir Nueva Factura</button>` : `<span class="s-badge s-badge-neutral">Co-gestor: Consulta y Descarga PDF</span>`}
        </div>

        <div class="space-y-3">
          ${facturas.map(f => {
      const cierre = state.data.cierresMercaderia.find(c => c.facturaId === f.id);
      return `
              <div class="s-card-strong p-4 flex flex-wrap items-center justify-between gap-4 ${f.estado === "anulada" ? "opacity-70" : ""}">
                <div class="space-y-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="font-mono-num font-extrabold text-sm">${f.numeroFormateado}</span>
                    <span class="s-badge s-badge-teal font-mono-num">Período ${f.periodo}</span>
                    <span class="s-badge ${f.estado === "emitida" ? "s-badge-green" : "s-badge-red"} uppercase">${f.estado}</span>
                    ${f.estado === "emitida" ? `<span class="s-badge ${f.cierreMercaderiaEstado === "cerrado" ? "s-badge-neutral" : "s-badge-amber"}">Mercadería: ${f.cierreMercaderiaEstado === "cerrado" ? "Cerrada" : "En Ejecución"}</span>` : ""}
                  </div>
                  <div class="text-xs text-[var(--text-muted)]">
                    Emitida el ${f.fechaEmision} · Ingresos: <strong class="font-mono-num">${formatARS(f.totalIngresos)}</strong> · Mercadería: <strong class="font-mono-num">${formatARS(f.presupuestoMercaderia)}</strong> · Ahorro: <strong class="font-mono-num">${formatARS(f.ahorroPlanificado)}</strong>
                  </div>
                  ${f.motivoAnulacion ? `<div class="text-xs text-red-600 dark:text-red-400 font-medium">Motivo de anulación: "${escapeHtml(f.motivoAnulacion)}"</div>` : ""}
                  ${cierre ? `
                    <div class="text-xs font-medium ${cierre.resultado === "sobrante_a_ahorro" ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400"}">
                      ${cierre.resultado === "sobrante_a_ahorro"
            ? `✓ Cierre Mercadería: Sobró ${formatARS(cierre.diferencia)} → Transferido automáticamente a Fondo de Ahorros.`
            : `⚠ Cierre Mercadería: Exceso de ${formatARS(Math.abs(cierre.diferencia))} → Generó Alerta de Descuento para el mes siguiente.`}
                    </div>
                  ` : ""}
                </div>
                <div class="flex items-center gap-3 ml-auto">
                  <div class="text-right">
                    <div class="text-[11px] text-[var(--text-muted)]">Sobrante Neto</div>
                    <div class="font-mono-num font-extrabold text-base">${formatARS(f.sobranteNeto)}</div>
                  </div>
                  <button onclick="App.openFacturaDetail(${f.id})" class="s-btn s-btn-outline">${icon("printer", 15)} Ver / PDF</button>
                </div>
              </div>
            `;
    }).join("")}
        </div>
      </div>
    `;
  }

  function renderNuevaFactura(state) {
    if (state.currentUser.rol !== "admin") {
      return forbiddenScreen("Emisión de Factura Mensual (/facturas/nueva)", "admin (exclusivo)");
    }
    const isMobile = state.device === "mobile";
    const draft = state.nuevaFacturaDraft;
    const facturaYaEmitida = state.data.facturasMensuales.find(f => f.periodo === draft.periodo && f.estado === "emitida");
    const calc = App.calculateNuevaFacturaPreview();

    return `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <button onclick="App.navigate('/facturas')" class="s-btn s-btn-outline px-2.5 py-2">${icon("arrowLeft", 16)}</button>
            <div>
              <h1 class="${isMobile ? "text-lg" : "text-2xl"} font-extrabold tracking-tight">Armar Cuentas del Mes</h1>
              <p class="text-xs text-[var(--text-muted)]">Revisá los gastos, cumpleaños y ahorros a la izquierda y mirá el resumen en vivo a la derecha.</p>
            </div>
          </div>
          <div class="flex items-center gap-2">
            <label class="text-xs font-bold text-[var(--text-muted)]">Período a liquidar:</label>
            <select onchange="App.updateDraftPeriodo(this.value)" class="s-input py-1.5 font-mono-num font-bold text-xs">
              <option value="2026-12" ${draft.periodo === "2026-12" ? "selected" : ""}>2026-12 (Disponible)</option>
              <option value="2026-11" ${draft.periodo === "2026-11" ? "selected" : ""}>2026-11 (Ya emitida — Test 409)</option>
            </select>
          </div>
        </div>

        ${facturaYaEmitida ? `
          <div class="s-card p-3.5 bg-red-50 dark:bg-red-950/30 border-red-400 flex flex-wrap items-center justify-between gap-3">
            <div class="text-xs text-red-700 dark:text-red-300">
              <strong>Regla 10 (409 FACTURA_PERIODO_EXISTENTE):</strong> Ya existe la factura activa <code>${facturaYaEmitida.numeroFormateado}</code> para <strong>${draft.periodo}</strong>.
            </div>
            <div class="flex gap-2">
              <button onclick="App.openFacturaDetail(${facturaYaEmitida.id})" class="s-btn s-btn-outline text-xs py-1">Ver ${facturaYaEmitida.numeroFormateado}</button>
              <button onclick="App.updateDraftPeriodo('2026-12')" class="s-btn s-btn-primary text-xs py-1">Cambiar a 2026-12</button>
            </div>
          </div>
        ` : ""}

        <div class="grid ${isMobile ? "grid-cols-1 gap-4" : "grid-cols-12 gap-5 items-start"}">
          <div class="${isMobile ? "" : "col-span-7"} space-y-4">
            <div class="s-card-strong p-4 space-y-3 bg-amber-50/50 dark:bg-amber-950/15 border-amber-300 dark:border-amber-800/60">
              <div class="text-xs font-extrabold uppercase tracking-wide text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                ${icon("bell", 15)} Alertas Activas para Contemplar en la Liquidación
              </div>
              <label class="flex items-start justify-between gap-3 p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-color)] cursor-pointer">
                <div class="flex items-start gap-2.5">
                  <input type="checkbox" ${draft.aplicarExcesoAnterior ? "checked" : ""} onchange="App.updateDraftField('aplicarExcesoAnterior', this.checked)" class="mt-1 w-4 h-4 accent-teal-700" />
                  <div>
                    <div class="text-xs font-bold">Aplicar Descuento por Exceso de Mercadería pendiente (Octubre 2026)</div>
                    <div class="text-[11px] text-[var(--text-muted)]">Se gastó $ 428.400 sobre $ 400.000 previstos en compras al Contado.</div>
                  </div>
                </div>
                <span class="s-badge s-badge-red font-mono-num">- ${formatARS(calc.excesoPendienteMonto)}</span>
              </label>

              <div class="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-color)] space-y-2">
                <div class="flex items-center justify-between">
                  <span class="text-xs font-bold flex items-center gap-1.5">${icon("gift", 14, "text-amber-600")} Partida por Cumpleaños / Eventos de ${draft.periodo}</span>
                  <span class="text-[11px] text-[var(--text-muted)]">${calc.eventosMes.length} evento(s) detectados</span>
                </div>
                <div class="text-[11px] text-[var(--text-muted)]">
                  ${calc.eventosMes.length > 0 ? calc.eventosMes.map(e => `${e.dia}/${e.mes}: ${e.titulo} (${formatARSCompact(e.montoEstimado)})`).join(" · ") : "Sin cumpleaños cargados para este mes."}
                </div>
                <div class="flex items-center gap-2 pt-1">
                  <span class="text-xs font-semibold text-[var(--text-muted)]">Monto a reservar ($ ARS):</span>
                  <input type="number" step="1000" min="0" value="${Math.round(draft.partidaCumpleanos / 100)}"
                    oninput="App.updateDraftPesos('partidaCumpleanos', this.value)" class="s-input w-40 font-mono-num text-right" />
                </div>
              </div>
            </div>

            <div class="s-card p-4 space-y-3">
              <div class="flex items-center justify-between">
                <h2 class="text-sm font-bold">Compromisos Fijos del Mes</h2>
                <span class="font-mono-num text-xs font-bold text-[var(--text-muted)]">${formatARS(calc.totalFijos)}</span>
              </div>
              <div class="divide-y divide-[var(--border-subtle)]">
                ${state.data.gastosFijos.filter(g => g.activo).map(g => {
      const checked = draft.fijosSeleccionados[g.id] !== false;
      return `
                    <label class="py-2.5 flex items-center justify-between gap-3 cursor-pointer">
                      <span class="flex items-center gap-2.5">
                        <input type="checkbox" ${checked ? "checked" : ""} onchange="App.toggleDraftFijo(${g.id}, this.checked)" class="w-4 h-4 accent-teal-700" />
                        <span class="text-xs sm:text-sm font-medium">${escapeHtml(g.nombre)} <span class="text-[11px] text-[var(--text-soft)]">(vence día ${g.diaVencimiento})</span></span>
                      </span>
                      <span class="font-mono-num text-xs sm:text-sm font-bold">${formatARS(g.importeBase)}</span>
                    </label>
                  `;
    }).join("")}
              </div>
            </div>

            <div class="s-card p-4 grid ${isMobile ? "grid-cols-1 gap-3" : "grid-cols-2 gap-4"}">
              <div class="space-y-1.5">
                <label class="block text-xs font-bold uppercase text-[var(--text-muted)]">Variable de Mercadería ($ ARS)</label>
                <input type="number" step="5000" min="0" value="${Math.round(draft.presupuestoMercaderia / 100)}"
                  oninput="App.updateDraftPesos('presupuestoMercaderia', this.value)" class="s-input w-full font-mono-num font-bold" />
                <p class="text-[11px] text-[var(--text-soft)]">Presupuesto aislado para compras al Contado del mes.</p>
              </div>
              <div class="space-y-1.5">
                <label class="block text-xs font-bold uppercase text-[var(--text-muted)]">Ahorro Planificado ($ ARS)</label>
                <input type="number" step="5000" min="0" value="${Math.round(draft.ahorroPlanificado / 100)}"
                  oninput="App.updateDraftPesos('ahorroPlanificado', this.value)" class="s-input w-full font-mono-num font-bold" />
                <p class="text-[11px] text-[var(--text-soft)]">Se acredita automáticamente al Fondo de Ahorros.</p>
              </div>
            </div>
          </div>

          <div class="${isMobile ? "" : "col-span-5 sticky top-4"} s-card-strong p-5 space-y-4 border-teal-600/40">
            <div class="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
              <div>
                <span class="s-badge s-badge-teal">Vista Previa en Vivo</span>
                <h2 class="text-base font-extrabold mt-1">Liquidación Familiar ${draft.periodo}</h2>
              </div>
              <span class="font-mono-num text-xs text-[var(--text-muted)]">Próx. N.º ${calc.proximoNumero}</span>
            </div>

            <div class="space-y-2 text-xs sm:text-sm">
              <div class="flex justify-between py-1.5 px-2.5 rounded bg-emerald-500/10 font-bold text-emerald-700 dark:text-emerald-400">
                <span>(+) Ingresos Estimados / Activos</span>
                <span class="font-mono-num">${formatARS(calc.ingresos)}</span>
              </div>
              <div class="flex justify-between py-1 border-b border-[var(--border-subtle)]">
                <span class="text-[var(--text-muted)]">(−) Gastos Fijos seleccionados</span>
                <span class="font-mono-num font-semibold">- ${formatARS(calc.totalFijos)}</span>
              </div>
              <div class="flex justify-between py-1 border-b border-[var(--border-subtle)]">
                <span class="text-[var(--text-muted)]">(−) Resúmenes Tarjetas + Varios (${draft.periodo})</span>
                <span class="font-mono-num font-semibold">- ${formatARS(calc.tarjetasYVarios)}</span>
              </div>
              <div class="flex justify-between py-1 border-b border-[var(--border-subtle)]">
                <span class="text-[var(--text-muted)]">(−) Partida Cumpleaños / Eventos</span>
                <span class="font-mono-num font-semibold">- ${formatARS(draft.partidaCumpleanos)}</span>
              </div>
              <div class="flex justify-between py-1 border-b border-[var(--border-subtle)]">
                <span class="font-semibold text-teal-700 dark:text-teal-400">(−) Variable de Mercadería (Contado)</span>
                <span class="font-mono-num font-bold">- ${formatARS(draft.presupuestoMercaderia)}</span>
              </div>
              ${draft.aplicarExcesoAnterior ? `
                <div class="flex justify-between py-1 border-b border-[var(--border-subtle)] text-red-600 dark:text-red-400">
                  <span>(−) Ajuste Exceso Mercadería Anterior</span>
                  <span class="font-mono-num font-bold">- ${formatARS(calc.excesoPendienteMonto)}</span>
                </div>
              ` : ""}
              <div class="flex justify-between py-1 border-b border-[var(--border-subtle)]">
                <span class="text-[var(--text-muted)]">(−) Ahorro Planificado del Mes</span>
                <span class="font-mono-num font-semibold">- ${formatARS(draft.ahorroPlanificado)}</span>
              </div>
            </div>

            <div class="p-3.5 rounded-xl ${calc.sobranteNeto >= 0 ? "bg-teal-700 text-white" : "bg-red-600 text-white"} flex items-center justify-between">
              <div>
                <div class="text-[11px] uppercase tracking-wider opacity-85 font-semibold">(=) Sobrante Neto Disponible</div>
                <div class="text-xs opacity-80">${calc.sobranteNeto >= 0 ? "Equilibrio presupuestario positivo" : "¡Atención! Déficit proyectado"}</div>
              </div>
              <div class="text-xl font-extrabold font-mono-num">${formatARS(calc.sobranteNeto)}</div>
            </div>

            <button onclick="App.confirmarEmitirFactura()" ${facturaYaEmitida ? "disabled" : ""} class="s-btn s-btn-primary w-full py-2.5">
              ${icon("check", 17)} Confirmar y Emitir Factura ${draft.periodo}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function renderFacturaDetalle(state) {
    if (state.currentUser.rol === "integrante") {
      return forbiddenScreen("Comprobante de Factura (/facturas/[id])", "admin o cogestor");
    }
    const factura = state.data.facturasMensuales.find(f => f.id === state.selectedFacturaId) || state.data.facturasMensuales[3];
    const isAdmin = state.currentUser.rol === "admin";
    const isMobile = state.device === "mobile";

    const gastadoContadoPeriodo = state.data.comprasSuper
      .filter(c => c.estado === "confirmada" && c.periodo === factura.periodo && c.modalidadPago === "contado")
      .reduce((a, c) => a + c.total, 0);
    const gastadoCreditoPeriodo = state.data.comprasSuper
      .filter(c => c.estado === "confirmada" && c.periodo === factura.periodo && c.modalidadPago === "credito")
      .reduce((a, c) => a + c.total, 0);

    const cierre = state.data.cierresMercaderia.find(c => c.facturaId === factura.id);
    const disponibleMerc = factura.presupuestoMercaderia - gastadoContadoPeriodo;

    return `
      <div class="space-y-4">
        <div class="no-print flex flex-wrap items-center justify-between gap-3">
          <button onclick="App.navigate('/facturas')" class="s-btn s-btn-outline">${icon("arrowLeft", 16)} Volver a Facturas</button>
          <div class="flex flex-wrap gap-2">
            <button onclick="window.print()" class="s-btn s-btn-primary">${icon("printer", 16)} Descargar PDF / Imprimir</button>
            ${isAdmin && factura.estado === "emitida" && factura.cierreMercaderiaEstado === "abierto" ? `
              <button onclick="App.openModalCierreMercaderia(${factura.id})" class="s-btn s-btn-outline border-teal-600 text-teal-700 dark:text-teal-300">
                ${icon("piggy", 16)} Cerrar Variable de Mercadería
              </button>
            ` : ""}
            ${isAdmin && factura.estado === "emitida" ? `
              <button onclick="App.openModalAnularFactura(${factura.id})" class="s-btn s-btn-danger">${icon("ban", 16)} Anular Factura</button>
            ` : ""}
          </div>
        </div>

        <div class="s-card-strong print-sheet p-5 sm:p-8 max-w-4xl mx-auto space-y-6">
          <div class="flex flex-wrap items-start justify-between gap-4 pb-5 border-b-2 border-[var(--border-color)]">
            <div class="space-y-1">
              <div class="inline-flex items-center gap-2.5">
                ${brandLogo(36)}
                <span class="text-lg font-extrabold tracking-tight">${escapeHtml(state.data.configuracion.nombreHogar)}</span>
              </div>
              <p class="text-xs text-[var(--text-muted)]">Resumen mensual de cuentas del hogar · Documento interno familiar</p>
            </div>
            <div class="text-right space-y-1">
              <div class="flex items-center justify-end gap-2">
                <span class="s-badge ${factura.estado === "emitida" ? "s-badge-green" : "s-badge-red"} uppercase">${factura.estado}</span>
                <span class="font-mono-num text-lg font-extrabold">N.º ${factura.numeroFormateado}</span>
              </div>
              <div class="text-xs text-[var(--text-muted)] font-mono-num">Período Liquidado: <strong>${factura.periodo}</strong> · Emisión: ${factura.fechaEmision}</div>
            </div>
          </div>

          ${factura.motivoAnulacion ? `
            <div class="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-400 text-xs text-red-700 dark:text-red-300">
              <strong>COMPROBANTE ANULADO:</strong> ${escapeHtml(factura.motivoAnulacion)}
            </div>
          ` : ""}

          <div class="space-y-2">
            <h3 class="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">Detalle de Renglones Liquidados (Snapshot Congelado RF-FM2)</h3>
            <div class="border border-[var(--border-color)] rounded-lg overflow-hidden">
              <table class="s-table">
                <thead><tr><th>Rubro</th><th>Concepto</th><th class="text-right">Importe</th></tr></thead>
                <tbody>
                  ${(factura.renglones && factura.renglones.length > 0 ? factura.renglones : [
        { grupo: "ingreso", descripcion: "Total Ingresos Consolidados", importe: factura.totalIngresos },
        { grupo: "gasto_fijo", descripcion: "Total Gastos Fijos", importe: factura.totalGastosFijos },
        { grupo: "tarjeta", descripcion: "Tarjetas y Gastos Varios", importe: factura.totalTarjetasYVarios },
        { grupo: "mercaderia", descripcion: "Variable de Mercadería", importe: factura.presupuestoMercaderia },
        { grupo: "ahorro", descripcion: "Ahorro Planificado", importe: factura.ahorroPlanificado }
      ]).map(r => `
                    <tr>
                      <td><span class="s-badge s-badge-neutral uppercase text-[10px]">${r.grupo.replace("_", " ")}</span></td>
                      <td class="font-medium text-xs sm:text-sm">${escapeHtml(r.descripcion)}</td>
                      <td class="text-right font-mono-num font-semibold ${r.grupo === "ingreso" ? "text-emerald-600" : ""}">
                        ${r.grupo === "ingreso" ? "+ " : "- "}${formatARS(r.importe)}
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>

          <div class="grid ${isMobile ? "grid-cols-1 gap-4" : "grid-cols-2 gap-5"} pt-2">
            <div class="p-4 rounded-xl s-muted space-y-2 border border-[var(--border-color)]">
              <div class="flex items-center justify-between">
                <span class="text-xs font-extrabold uppercase tracking-wide">Seguimiento Aislado Mercadería (RF-FM3)</span>
                <span class="s-badge ${factura.cierreMercaderiaEstado === "cerrado" ? "s-badge-neutral" : "s-badge-teal"}">${factura.cierreMercaderiaEstado === "cerrado" ? "Período Cerrado" : "Abierto"}</span>
              </div>
              <div class="text-xs space-y-1 pt-1">
                <div class="flex justify-between"><span>Presupuesto asignado (Contado):</span><strong class="font-mono-num">${formatARS(factura.presupuestoMercaderia)}</strong></div>
                <div class="flex justify-between"><span>Ejecutado Súper al Contado:</span><strong class="font-mono-num">${formatARS(cierre ? cierre.gastadoContado : gastadoContadoPeriodo)}</strong></div>
                <div class="flex justify-between border-t border-[var(--border-color)] pt-1">
                  <span class="font-bold">${disponibleMerc >= 0 ? "Saldo / Remanente:" : "Exceso sobre presupuesto:"}</span>
                  <strong class="font-mono-num ${disponibleMerc >= 0 ? "text-emerald-600" : "text-red-600"}">${formatARS(cierre ? cierre.diferencia : disponibleMerc, true)}</strong>
                </div>
                <div class="flex justify-between text-[11px] text-[var(--text-soft)] pt-1">
                  <span>Dato analítico Súper con Crédito:</span>
                  <span class="font-mono-num">${formatARS(cierre ? cierre.gastadoCreditoInformativo : gastadoCreditoPeriodo)}</span>
                </div>
              </div>
            </div>

            <div class="p-4 rounded-xl border-2 border-teal-700/40 space-y-2 flex flex-col justify-between">
              <div class="space-y-1 text-xs">
                <div class="flex justify-between"><span>Total Ingresos del Período:</span><span class="font-mono-num font-bold text-emerald-600">${formatARS(factura.totalIngresos)}</span></div>
                <div class="flex justify-between"><span>Compromisos + Mercadería + Ahorro:</span><span class="font-mono-num font-semibold">- ${formatARS(factura.totalIngresos - factura.sobranteNeto)}</span></div>
              </div>
              <div class="pt-3 border-t border-[var(--border-color)] flex items-center justify-between">
                <span class="text-sm font-extrabold">SOBRANTE NETO DEL MES</span>
                <span class="text-xl font-extrabold font-mono-num text-teal-700 dark:text-teal-400">${formatARS(factura.sobranteNeto)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  return { renderTarjetas, renderTarjetaDetalle, renderFacturasList, renderNuevaFactura, renderFacturaDetalle };
})();
