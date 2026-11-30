/* ==========================================================================
   SIGFAF v1.0 — Pantallas: /stock, /stock/[id], /stock/categorias, /supermercado, /supermercado/historial
   ========================================================================== */

window.ScreensStockSuper = (function () {
  const { formatARS, formatARSCompact, getStockSemaforo, icon, escapeHtml } = window.UI;

  function renderStock(state) {
    const isMobile = state.device === "mobile";
    const rol = state.currentUser.rol;
    const canManage = rol === "admin" || rol === "cogestor";

    const q = (state.stockSearch || "").toLowerCase().trim();
    const catFilter = state.stockCategoriaFilter || "all";
    const soloFaltantes = Boolean(state.stockSoloFaltantes);

    const activos = state.data.productos.filter(p => p.activo);
    const countRojo = activos.filter(p => p.existencia <= p.stockMinimo).length;
    const countAmarillo = activos.filter(p => p.existencia > p.stockMinimo && p.existencia <= p.stockMinimo + 1).length;

    const filtrados = activos
      .filter(p => {
        if (catFilter !== "all" && p.categoriaId !== Number(catFilter)) return false;
        if (soloFaltantes && p.existencia > p.stockMinimo) return false;
        if (q && !p.nombre.toLowerCase().includes(q) && !p.codigo.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        const sa = getStockSemaforo(a).key === "rojo" ? 0 : getStockSemaforo(a).key === "amarillo" ? 1 : 2;
        const sb = getStockSemaforo(b).key === "rojo" ? 0 : getStockSemaforo(b).key === "amarillo" ? 1 : 2;
        return sa - sb || a.nombre.localeCompare(b.nombre);
      });

    return `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="${isMobile ? "text-lg" : "text-2xl"} font-extrabold tracking-tight">Alacena y Stock por Unidades</h1>
            <p class="text-xs sm:text-sm text-[var(--text-muted)]">Descuento táctil en ≤ 2 toques (<code>moverStock()</code>) sobre los ${activos.length} productos del hogar (RF-S1..5).</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button onclick="App.navigate('/stock/categorias')" class="s-btn s-btn-outline text-xs sm:text-sm">${icon("tag", 15)} Categorías</button>
            ${canManage ? `
              <button onclick="App.openModalAjusteAlacena()" class="s-btn s-btn-outline border-teal-600 text-teal-700 dark:text-teal-300 text-xs sm:text-sm">${icon("sliders", 15)} Ajuste Rápido Alacena</button>
              <button onclick="App.openModalNuevoProducto()" class="s-btn s-btn-primary text-xs sm:text-sm">${icon("plus", 15)} Nuevo Producto</button>
            ` : ""}
          </div>
        </div>

        <div class="s-card p-3.5 space-y-3">
          <div class="flex flex-wrap items-center gap-2.5">
            <div class="relative flex-1 min-w-[200px]">
              <input type="text" value="${escapeHtml(state.stockSearch || "")}"
                oninput="App.setStockSearch(this.value)"
                placeholder="Buscar por nombre o código (ej. Leche, ALM-001)..."
                class="s-input w-full pl-9" />
              <span class="absolute left-3 top-2.5 text-[var(--text-soft)]">${icon("search", 16)}</span>
            </div>
            <button onclick="App.toggleStockSoloFaltantes()" class="s-btn ${soloFaltantes ? "s-btn-danger" : "s-btn-outline"} text-xs">
              ${icon("alert", 15)} Solo Faltantes (${countRojo})
            </button>
            <span class="s-badge s-badge-amber text-xs">Próximos mín.: ${countAmarillo}</span>
          </div>

          <div class="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button onclick="App.setStockCategoria('all')" class="px-3 py-1.5 rounded-full text-xs font-bold shrink-0 border ${
              catFilter === "all" ? "bg-teal-700 text-white border-teal-700" : "s-muted border-[var(--border-color)] text-[var(--text-muted)]"
            }">Todas (${activos.length})</button>
            ${state.data.categorias.filter(c => c.activa).map(cat => {
              const cnt = activos.filter(p => p.categoriaId === cat.id).length;
              return `
                <button onclick="App.setStockCategoria('${cat.id}')" class="px-3 py-1.5 rounded-full text-xs font-bold shrink-0 border ${
                  String(catFilter) === String(cat.id) ? "bg-teal-700 text-white border-teal-700" : "s-muted border-[var(--border-color)] text-[var(--text-muted)]"
                }">${escapeHtml(cat.nombre)} (${cnt})</button>
              `;
            }).join("")}
          </div>
        </div>

        ${filtrados.length === 0 ? `<div class="s-card p-8 text-center text-sm text-[var(--text-muted)]">No se encontraron productos con los filtros seleccionados.</div>` : `
          <div class="grid ${isMobile ? "grid-cols-1 gap-2.5" : "grid-cols-2 gap-3"}">
            ${filtrados.map(p => {
              const sem = getStockSemaforo(p);
              const cat = state.data.categorias.find(c => c.id === p.categoriaId);
              return `
                <div class="s-card-strong p-3.5 flex items-center justify-between gap-3 ${
                  sem.key === "rojo" ? "border-l-4 border-l-red-600" : sem.key === "amarillo" ? "border-l-4 border-l-amber-500" : "border-l-4 border-l-emerald-600"
                }">
                  <div class="min-w-0 flex-1 space-y-1">
                    <div class="flex flex-wrap items-center gap-1.5">
                      <span class="s-badge ${sem.badgeClass}">${sem.label}</span>
                      <span class="text-[11px] font-mono-num text-[var(--text-soft)]">${p.codigo}</span>
                      ${cat ? `<span class="text-[11px] text-[var(--text-muted)]">· ${escapeHtml(cat.nombre)}</span>` : ""}
                    </div>
                    <button onclick="App.openProductoDetail(${p.id})" class="text-left block font-bold text-sm hover:text-teal-600 truncate w-full">
                      ${escapeHtml(p.nombre)}
                    </button>
                    <div class="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
                      <span>Mín: <strong>${p.stockMinimo} u.</strong></span>
                      <span>Últ. precio: <strong class="font-mono-num">${formatARS(p.ultimoPrecio)}</strong></span>
                      ${canManage ? `<button onclick="App.openModalAjusteAlacena(${p.id})" class="text-teal-600 dark:text-teal-400 font-semibold hover:underline">Ajustar</button>` : ""}
                    </div>
                  </div>
                  <div class="flex items-center gap-2 shrink-0">
                    <button onclick="App.consumirUnidad(${p.id}, -1)" ${p.existencia <= 0 ? "disabled" : ""}
                      title="Descontar 1 unidad consumida" class="touch-btn-44 bg-red-600 hover:bg-red-700 text-white disabled:opacity-35 shadow-sm">−</button>
                    <div class="w-11 text-center">
                      <div class="text-lg font-extrabold font-mono-num leading-none">${p.existencia}</div>
                      <div class="text-[10px] text-[var(--text-soft)] uppercase font-bold mt-0.5">unid.</div>
                    </div>
                    <button onclick="App.consumirUnidad(${p.id}, 1)" ${!canManage ? "disabled" : ""}
                      title="Ajuste rápido +1 sin impacto financiero" class="touch-btn-44 s-btn-outline border-2 font-extrabold disabled:opacity-35">+</button>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        `}
      </div>
    `;
  }

  function renderProductoDetalle(state) {
    const isMobile = state.device === "mobile";
    const canManage = state.currentUser.rol !== "integrante";
    const p = state.data.productos.find(x => x.id === state.selectedProductoId) || state.data.productos[0];
    const sem = getStockSemaforo(p);
    const cat = state.data.categorias.find(c => c.id === p.categoriaId);
    const movs = state.data.movimientosStock.filter(m => m.productoId === p.id).sort((a, b) => b.id - a.id);

    return `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <button onclick="App.navigate('/stock')" class="s-btn s-btn-outline px-2.5 py-2">${icon("arrowLeft", 16)}</button>
            <div>
              <div class="flex items-center gap-2">
                <span class="font-mono-num text-xs s-badge s-badge-neutral">${p.codigo}</span>
                <span class="s-badge ${sem.badgeClass}">${sem.label}</span>
              </div>
              <h1 class="${isMobile ? "text-lg" : "text-2xl"} font-extrabold mt-0.5">${escapeHtml(p.nombre)}</h1>
            </div>
          </div>
          <div class="flex flex-wrap gap-2">
            <button onclick="App.consumirUnidad(${p.id}, -1)" ${p.existencia <= 0 ? "disabled" : ""} class="s-btn s-btn-danger text-xs">${icon("minus", 14)} Descontar Consumo (-1)</button>
            ${canManage ? `
              <button onclick="App.openModalAjusteAlacena(${p.id})" class="s-btn s-btn-outline text-xs">${icon("sliders", 14)} Ajuste Rápido Alacena</button>
              <button onclick="App.openModalEditarProducto(${p.id})" class="s-btn s-btn-primary text-xs">Editar Ficha</button>
            ` : ""}
          </div>
        </div>

        <div class="grid ${isMobile ? "grid-cols-2 gap-3" : "grid-cols-4 gap-4"}">
          <div class="s-card p-4"><div class="text-xs text-[var(--text-muted)] font-semibold">Existencia Actual</div><div class="text-2xl font-extrabold font-mono-num mt-1">${p.existencia} u.</div><div class="text-[11px] text-[var(--text-soft)]">== Σ movimientos_stock</div></div>
          <div class="s-card p-4"><div class="text-xs text-[var(--text-muted)] font-semibold">Umbral Stock Mínimo</div><div class="text-2xl font-extrabold font-mono-num mt-1">${p.stockMinimo} u.</div><div class="text-[11px] text-[var(--text-soft)]">Dispara alerta si ≤ ${p.stockMinimo}</div></div>
          <div class="s-card p-4"><div class="text-xs text-[var(--text-muted)] font-semibold">Último Precio Pagado</div><div class="text-xl font-extrabold font-mono-num mt-1">${formatARS(p.ultimoPrecio)}</div><div class="text-[11px] text-[var(--text-soft)]">Referencia para Modo Súper</div></div>
          <div class="s-card p-4"><div class="text-xs text-[var(--text-muted)] font-semibold">Categoría / Modo Súper</div><div class="text-sm font-bold mt-1">${cat ? escapeHtml(cat.nombre) : "-"}</div><div class="text-xs text-teal-600 font-semibold mt-0.5">${p.habitualSuper ? "✓ Incluido en lista habitual" : "Ocasional"}</div></div>
        </div>

        <div class="s-card overflow-hidden">
          <div class="p-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <span class="text-sm font-bold">Historial Auditable de Stock (<code>movimientos_stock</code> — RF-S6)</span>
            <span class="text-xs text-[var(--text-muted)]">${movs.length} movimiento(s)</span>
          </div>
          <div class="divide-y divide-[var(--border-subtle)]">
            ${movs.map(m => {
              const usr = state.data.usuarios.find(u => u.id === m.usuarioId);
              return `
                <div class="p-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div class="flex items-center gap-2">
                      <span class="s-badge ${m.tipo === "compra_super" ? "s-badge-green" : m.tipo === "consumo" ? "s-badge-red" : m.tipo === "ajuste_alacena" ? "s-badge-amber" : "s-badge-neutral"}">${m.tipo.replace(/_/g, " ")}</span>
                      <span class="text-xs sm:text-sm font-semibold">${escapeHtml(m.motivo)}</span>
                    </div>
                    <div class="text-[11px] text-[var(--text-muted)] mt-0.5">
                      ${m.fecha} · Usuario: <strong>${usr ? escapeHtml(usr.nombre) : "Sistema"}</strong>
                      ${m.tipo === "ajuste_alacena" ? " · <em>Neutro en finanzas (Regla 3)</em>" : ""}
                    </div>
                  </div>
                  <div class="text-right font-mono-num">
                    <div class="font-extrabold ${m.cantidad >= 0 ? "text-emerald-600" : "text-red-600"}">${m.cantidad > 0 ? `+${m.cantidad}` : m.cantidad} u.</div>
                    <div class="text-[11px] text-[var(--text-soft)]">Saldo: ${m.existenciaResultante} u.</div>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      </div>
    `;
  }

  function renderCategorias(state) {
    const canManage = state.currentUser.rol !== "integrante";
    return `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <button onclick="App.navigate('/stock')" class="s-btn s-btn-outline px-2.5 py-2">${icon("arrowLeft", 16)}</button>
            <div>
              <h1 class="text-xl sm:text-2xl font-extrabold">Categorías de Alacena (RF-S6)</h1>
              <p class="text-xs text-[var(--text-muted)]">No se permite desactivar una categoría que tenga productos activos (409 CATEGORIA_EN_USO).</p>
            </div>
          </div>
          ${canManage ? `<button onclick="App.openModalNuevaCategoria()" class="s-btn s-btn-primary text-xs sm:text-sm">${icon("plus", 15)} Nueva Categoría</button>` : ""}
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          ${[...state.data.categorias].sort((a, b) => a.orden - b.orden).map(c => {
            const prodsActivos = state.data.productos.filter(p => p.activo && p.categoriaId === c.id).length;
            return `
              <div class="s-card-strong p-4 flex items-center justify-between gap-3">
                <div>
                  <div class="flex items-center gap-2">
                    <span class="font-mono-num text-xs s-badge s-badge-neutral">Orden #${c.orden}</span>
                    <span class="s-badge ${c.activa ? "s-badge-green" : "s-badge-neutral"}">${c.activa ? "Activa" : "Inactiva"}</span>
                  </div>
                  <div class="text-base font-bold mt-1">${escapeHtml(c.nombre)}</div>
                  <div class="text-xs text-[var(--text-muted)]">${prodsActivos} producto(s) activo(s) vinculados</div>
                </div>
                ${canManage ? `<button onclick="App.intentarDesactivarCategoria(${c.id})" class="s-btn s-btn-outline text-xs">${c.activa ? "Desactivar" : "Reactivar"}</button>` : ""}
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
  }

  function renderSupermercado(state) {
    const isMobile = state.device === "mobile";
    const rol = state.currentUser.rol;
    const canBuy = rol === "admin" || rol === "cogestor";
    const filter = state.superFilter || "todos";

    const habituales = state.data.productos
      .filter(p => p.activo && (p.habitualSuper || state.data.carritoSuper[p.id]))
      .sort((a, b) => {
        const sa = getStockSemaforo(a).key === "rojo" ? 0 : getStockSemaforo(a).key === "amarillo" ? 1 : 2;
        const sb = getStockSemaforo(b).key === "rojo" ? 0 : getStockSemaforo(b).key === "amarillo" ? 1 : 2;
        return sa - sb || a.nombre.localeCompare(b.nombre);
      });

    const itemsVisibles = habituales.filter(p => {
      const enCarrito = state.data.carritoSuper[p.id]?.seleccionado;
      if (filter === "carrito") return Boolean(enCarrito);
      if (filter === "faltantes") return p.existencia <= p.stockMinimo;
      return true;
    });

    const resumenCarrito = App.getSuperCartSummary();
    const merc = App.getDashboardMetrics(state.periodoActivo).mercaderia;
    const proyectadoContado = merc.gastadoContado + resumenCarrito.totalCentavos;
    const pctProyectado = merc.presupuesto > 0 ? (proyectadoContado / merc.presupuesto) * 100 : 0;
    const barClass = pctProyectado > 100 ? "bg-red-600" : pctProyectado >= 80 ? "bg-amber-500" : "bg-emerald-500";

    return `
      <div class="space-y-4 pb-36">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div class="flex items-center gap-2">
              <h1 class="${isMobile ? "text-lg" : "text-2xl"} font-extrabold tracking-tight">Lista del Supermercado</h1>
              <span class="s-badge s-badge-warm">Faltantes primero</span>
            </div>
            <p class="text-xs sm:text-sm text-[var(--text-muted)]">Tildá lo que ponés en el changuito y actualizá el precio sobre la marcha.</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button onclick="App.navigate('/supermercado/historial')" class="s-btn s-btn-outline text-xs">${icon("history", 15)} Historial Compras</button>
            ${canBuy ? `<button onclick="App.openModalProductoExtraSuper()" class="s-btn s-btn-primary text-xs">${icon("plus", 15)} Producto Nuevo / Extra</button>` : `<span class="s-badge s-badge-neutral">Integrante: Solo lectura de lista</span>`}
          </div>
        </div>

        <div class="flex flex-wrap gap-1.5">
          ${[
            { id: "todos", label: `Lista Completa (${habituales.length})` },
            { id: "faltantes", label: `Faltantes Urgentes (${habituales.filter(p => p.existencia <= p.stockMinimo).length})` },
            { id: "carrito", label: `En el Changuito (${resumenCarrito.itemsSeleccionados})` }
          ].map(f => `
            <button onclick="App.setSuperFilter('${f.id}')" class="px-3 py-1.5 rounded-full text-xs font-bold border ${
              filter === f.id ? "bg-teal-700 text-white border-teal-700" : "s-card text-[var(--text-muted)]"
            }">${f.label}</button>
          `).join("")}
        </div>

        <div class="space-y-2.5">
          ${itemsVisibles.map(p => {
            const sem = getStockSemaforo(p);
            const entry = state.data.carritoSuper[p.id] || { seleccionado: false, cantidad: Math.max(1, p.stockMinimo - p.existencia + 1), precioUnitario: p.ultimoPrecio };
            const subtotal = entry.seleccionado ? entry.cantidad * entry.precioUnitario : 0;

            return `
              <div class="s-card-strong p-3.5 transition-all ${entry.seleccionado ? "ring-2 ring-teal-600/60 bg-teal-50/30 dark:bg-teal-950/15" : ""}">
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <label class="flex items-start gap-3 cursor-pointer flex-1 min-w-[200px]">
                    <input type="checkbox" ${entry.seleccionado ? "checked" : ""} ${!canBuy ? "disabled" : ""}
                      onchange="App.toggleSuperItem(${p.id}, this.checked)"
                      class="mt-1 w-5 h-5 accent-teal-700 rounded cursor-pointer" />
                    <div class="space-y-0.5">
                      <div class="flex flex-wrap items-center gap-1.5">
                        <span class="s-badge ${sem.badgeClass}">${sem.label} (${p.existencia}/${p.stockMinimo})</span>
                        <span class="text-sm font-bold">${escapeHtml(p.nombre)}</span>
                      </div>
                      <div class="text-xs text-[var(--text-muted)]">Último precio ref.: <strong class="font-mono-num">${formatARS(p.ultimoPrecio)}</strong></div>
                    </div>
                  </label>

                  <div class="flex flex-wrap items-center gap-2.5 ml-auto">
                    <div class="flex items-center gap-1">
                      <button onclick="App.changeSuperQty(${p.id}, -1)" ${!canBuy ? "disabled" : ""} class="w-9 h-9 rounded-lg s-btn-outline border font-bold">−</button>
                      <span class="w-8 text-center font-mono-num font-extrabold text-sm">${entry.cantidad}</span>
                      <button onclick="App.changeSuperQty(${p.id}, 1)" ${!canBuy ? "disabled" : ""} class="w-9 h-9 rounded-lg s-btn-outline border font-bold">+</button>
                    </div>
                    <div class="w-32">
                      <label class="block text-[10px] uppercase font-bold text-[var(--text-soft)]">Precio Unit. ($)</label>
                      <input type="number" step="50" min="0" ${!canBuy ? "disabled" : ""}
                        value="${(entry.precioUnitario / 100).toFixed(0)}"
                        onchange="App.changeSuperPrice(${p.id}, this.value)"
                        class="s-input w-full py-1 px-2 text-right font-mono-num font-bold text-xs" />
                    </div>
                    <div class="w-28 text-right">
                      <div class="text-[10px] uppercase font-bold text-[var(--text-soft)]">Subtotal</div>
                      <div class="font-mono-num font-extrabold text-sm ${entry.seleccionado ? "text-teal-700 dark:text-teal-400" : "text-[var(--text-soft)]"}">
                        ${entry.seleccionado ? formatARS(subtotal) : "$ 0,00"}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            `;
          }).join("")}
        </div>

        <!-- RF-SM3: STICKY BAR EN VIVO -->
        <div class="${isMobile ? "sticky bottom-2 z-20" : "fixed bottom-4 right-6 left-72 z-30"} s-card-strong p-3.5 shadow-2xl border-2 border-teal-600 bg-[var(--bg-surface)]">
          <div class="space-y-2">
            <div class="flex items-center justify-between text-xs">
              <span class="font-semibold text-[var(--text-muted)]">Impacto si pagás al Contado sobre Variable Mercadería (${Math.round(pctProyectado)}%):</span>
              <span class="font-mono-num font-bold ${pctProyectado > 100 ? "text-red-600" : ""}">${formatARSCompact(proyectadoContado)} / ${formatARSCompact(merc.presupuesto)}</span>
            </div>
            <div class="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div class="${barClass} h-full transition-all" style="width: ${Math.min(100, Math.round(pctProyectado))}%"></div>
            </div>
            ${pctProyectado > 100 ? `<div class="text-[11px] text-red-600 dark:text-red-400 font-semibold">⚠ Supera el disponible de Mercadería al Contado (${formatARS(merc.disponible)}). Podés abonar con Tarjeta de Crédito o asumir exceso.</div>` : ""}
            <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div>
                <div class="text-[11px] text-[var(--text-muted)] font-semibold">Total en vivo (${resumenCarrito.itemsSeleccionados} prod. · ${resumenCarrito.unidadesTotales} u.)</div>
                <div class="text-xl font-extrabold font-mono-num">${formatARS(resumenCarrito.totalCentavos)}</div>
              </div>
              ${canBuy ? `
                <button onclick="App.openModalCheckoutSuper()" ${resumenCarrito.itemsSeleccionados === 0 ? "disabled" : ""} class="s-btn s-btn-primary py-2.5 px-4">
                  ${icon("check", 16)} Confirmar Compra (Contado / Crédito)
                </button>
              ` : `<span class="s-badge s-badge-neutral">Solo Admin/Co-gestor confirman</span>`}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderSuperHistorial(state) {
    if (state.currentUser.rol === "integrante") {
      return window.UI.forbiddenScreen("Historial Financiero de Compras (/supermercado/historial)", "admin o cogestor");
    }
    const isAdmin = state.currentUser.rol === "admin";
    const compras = [...state.data.comprasSuper].sort((a, b) => b.id - a.id);

    return `
      <div class="space-y-4">
        <div class="flex items-center gap-2.5">
          <button onclick="App.navigate('/supermercado')" class="s-btn s-btn-outline px-2.5 py-2">${icon("arrowLeft", 16)}</button>
          <div>
            <h1 class="text-xl sm:text-2xl font-extrabold">Historial de Compras de Supermercado</h1>
            <p class="text-xs text-[var(--text-muted)]">Precios unitarios congelados por ticket e imputación Contado vs. Crédito (RF-SM4..5).</p>
          </div>
        </div>
        <div class="space-y-3">
          ${compras.map(c => {
            const tj = c.tarjetaId ? state.data.tarjetas.find(t => t.id === c.tarjetaId) : null;
            return `
              <div class="s-card-strong p-4 space-y-3 ${c.estado === "anulada" ? "opacity-65" : ""}">
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="font-mono-num font-extrabold text-sm">${c.numeroFormateado}</span>
                      <span class="text-sm font-bold">${escapeHtml(c.comercio)}</span>
                      <span class="s-badge ${c.estado === "confirmada" ? "s-badge-green" : "s-badge-red"} uppercase">${c.estado}</span>
                      <span class="s-badge ${c.modalidadPago === "contado" ? "s-badge-teal" : "s-badge-amber"}">
                        ${c.modalidadPago === "contado" ? `Contado (${c.medioContado}) → Variable Mercadería` : `Crédito ${tj ? tj.nombre : ""} (${c.cantidadCuotas} cuotas)`}
                      </span>
                    </div>
                    <div class="text-xs text-[var(--text-muted)] font-mono-num mt-1">Fecha: ${c.fecha} · Período: ${c.periodo} · ${c.items.length} renglones</div>
                    ${c.motivoAnulacion ? `<div class="text-xs text-red-600 font-semibold mt-1">Anulada: "${escapeHtml(c.motivoAnulacion)}"</div>` : ""}
                  </div>
                  <div class="flex items-center gap-2.5 ml-auto">
                    <div class="text-right font-mono-num font-extrabold text-lg">${formatARS(c.total)}</div>
                    <button onclick="App.openModalDetalleCompra(${c.id})" class="s-btn s-btn-outline text-xs">Ver Ticket</button>
                    ${isAdmin && c.estado === "confirmada" ? `<button onclick="App.openModalAnularCompra(${c.id})" class="s-btn s-btn-danger text-xs">Anular</button>` : ""}
                  </div>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
  }

  return { renderStock, renderProductoDetalle, renderCategorias, renderSupermercado, renderSuperHistorial };
})();
