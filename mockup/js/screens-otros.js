/* ==========================================================================
   Familia Manca · SIGFAF — Pantallas: /calendario (12 meses), /movimientos, /usuarios y /perfil
   ========================================================================== */

window.ScreensOtros = (function () {
  const { MESES_NOMBRE, formatARS, formatARSCompact, getRoleMeta, brandLogo, icon, escapeHtml, forbiddenScreen } = window.UI;

  // --------------------------------------------------------------------------
  // 14. PANTALLA /calendario — 12 meses + Cambio de años + Regla sin fechas pasadas
  // --------------------------------------------------------------------------
  function renderCalendario(state) {
    const isMobile = state.device === "mobile";
    const canManage = state.currentUser.rol !== "integrante";
    const mesVista = Math.min(12, Math.max(1, Number(state.calendarioMes || 11)));
    const anioVista = Number(state.calendarioAnio || 2026);
    const nombreMes = `${MESES_NOMBRE[mesVista]} ${anioVista}`;

    const hoyISO = state.data.configuracion.fechaActualSimulada || "2026-11-29";
    const [hoyAnio, hoyMes, hoyDia] = hoyISO.split("-").map(Number);

    // Cálculo real de días del mes (soporta bisiestos como Febrero 2028) y día inicio Lunes=0..Dom=6
    const diasEnMes = new Date(anioVista, mesVista, 0).getDate();
    const primerDiaJS = new Date(anioVista, mesVista - 1, 1).getDay();
    const offsetLunes = (primerDiaJS + 6) % 7;

    const cfg = state.data.configuracion;
    const eventosMes = state.data.eventosCalendario.filter(
      e => e.activo && e.mes === mesVista && (e.anio === null || e.anio === anioVista)
    );

    function getHitosDia(dia) {
      const list = [];
      if (dia === cfg.diaAdministracion) list.push({ label: "Día de cuentas", badge: "s-badge-teal" });
      state.data.tarjetas.filter(t => t.activa).forEach(t => {
        if (dia === t.diaCierre) list.push({ label: `Cierre ${t.marca}`, badge: "s-badge-amber" });
        if (dia === t.diaVencimiento) list.push({ label: `Vence ${t.marca}`, badge: "s-badge-red" });
      });
      eventosMes.filter(e => e.dia === dia).forEach(e => {
        list.push({
          label: e.titulo + (e.montoEstimado > 0 ? ` (${formatARSCompact(e.montoEstimado)})` : ""),
          badge: e.tipo === "cumpleanos" ? "s-badge-warm" : "s-badge-neutral"
        });
      });
      return list;
    }

    const celdasVacias = Array.from({ length: offsetLunes }, () => `<div class="p-2 rounded-xl opacity-30 s-muted min-h-[64px]"></div>`).join("");
    const celdasDias = Array.from({ length: diasEnMes }, (_, idx) => {
      const d = idx + 1;
      const fechaISO = `${anioVista}-${String(mesVista).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const esPasado = fechaISO < hoyISO;
      const esHoy = fechaISO === hoyISO;
      const hitos = getHitosDia(d);
      const clickAttr = canManage
        ? (esPasado
          ? `onclick="App.toast('No se pueden agendar fechas pasadas (anteriores al ${String(hoyDia).padStart(2, "0")}/${String(hoyMes).padStart(2, "0")}/${hoyAnio}).', 'error')"`
          : `onclick="App.openModalNuevoEvento('${fechaISO}')"`)
        : "";

      return `
        <div ${clickAttr} title="${esPasado ? "Fecha pasada (no agendable)" : (canManage ? "Clic para agendar en esta fecha" : "")}"
          class="p-1.5 sm:p-2 rounded-xl border min-h-[72px] flex flex-col justify-between transition-all ${esHoy
          ? "border-2 border-[var(--primary)] bg-[var(--primary-soft)]/50 cursor-pointer"
          : esPasado
            ? "border-[var(--border-subtle)] bg-[var(--bg-muted)]/60 opacity-65 cursor-not-allowed"
            : "border-[var(--border-subtle)] bg-[var(--bg-surface)] " + (canManage ? "hover:border-[var(--primary)] cursor-pointer" : "")
        }">
          <div class="flex items-center justify-between">
            <span class="font-mono-num text-xs font-extrabold ${esHoy ? "text-[var(--primary)]" : ""}">${d}</span>
            ${esHoy ? `<span class="text-[9px] font-bold uppercase text-[var(--primary)]">Hoy</span>` : ""}
          </div>
          <div class="space-y-1 mt-1">
            ${hitos.map(h => `<div class="text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded font-semibold truncate ${h.badge}" title="${escapeHtml(h.label)}">${escapeHtml(h.label)}</div>`).join("")}
          </div>
        </div>
      `;
    }).join("");

    const aniosDisponibles = [2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032];

    return `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="${isMobile ? "text-lg" : "text-2xl"} font-extrabold tracking-tight">Calendario de la ${escapeHtml(cfg.nombreHogar)}</h1>
            <p class="text-xs sm:text-sm text-[var(--text-muted)]">Cumpleaños, fechas importantes, día de cuentas y cierre de tarjetas. Solo se agendan fechas desde hoy en adelante.</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <!-- Navegación continua de Meses y Años -->
            <div class="inline-flex items-center gap-1 s-card p-1">
              <button onclick="App.cambiarMesCalendario(-1)" title="Mes anterior" class="s-btn s-btn-ghost px-2 py-1">
                ${icon("chevronLeft", 16)}
              </button>
              <select onchange="App.setCalendarioMes(Number(this.value))" aria-label="Elegir mes"
                class="bg-transparent text-xs font-bold px-1.5 py-1 focus:outline-none cursor-pointer">
                ${MESES_NOMBRE.slice(1).map((nom, idx) => {
      const m = idx + 1;
      return `<option value="${m}" ${m === mesVista ? "selected" : ""}>${nom}</option>`;
    }).join("")}
              </select>
              <select onchange="App.setCalendarioAnio(Number(this.value))" aria-label="Elegir año"
                class="bg-transparent text-xs font-extrabold font-mono-num px-1.5 py-1 focus:outline-none cursor-pointer border-l border-[var(--border-subtle)]">
                ${aniosDisponibles.map(a => `<option value="${a}" ${a === anioVista ? "selected" : ""}>${a}</option>`).join("")}
              </select>
              <button onclick="App.cambiarMesCalendario(1)" title="Mes siguiente" class="s-btn s-btn-ghost px-2 py-1">
                ${icon("chevronRight", 16)}
              </button>
            </div>
            <button onclick="App.irHoyCalendario()" class="s-btn s-btn-outline text-xs py-1.5 px-2.5">Hoy</button>
            ${canManage ? `<button onclick="App.openModalNuevoEvento()" class="s-btn s-btn-primary text-xs">${icon("plus", 15)} Sumar Fecha</button>` : ""}
          </div>
        </div>

        <!-- Accesos rápidos a los 12 meses del año seleccionado -->
        <div class="flex items-center gap-1.5 overflow-x-auto pb-1">
          ${MESES_NOMBRE.slice(1).map((nom, idx) => {
      const m = idx + 1;
      const tieneEventos = state.data.eventosCalendario.some(e => e.activo && e.mes === m && (e.anio === null || e.anio === anioVista));
      return `
              <button onclick="App.setCalendarioMes(${m})" class="px-3 py-1.5 rounded-full text-xs font-bold shrink-0 border transition-all flex items-center gap-1.5 ${m === mesVista
          ? "bg-[var(--primary)] text-white border-[var(--primary)]"
          : "s-card border-[var(--border-color)] text-[var(--text-muted)] hover:text-[var(--text-main)]"
        }">
                <span>${nom.slice(0, 3)}</span>
                ${tieneEventos ? `<span class="w-1.5 h-1.5 rounded-full ${m === mesVista ? "bg-amber-200" : "bg-[var(--warm-accent)]"}"></span>` : ""}
              </button>
            `;
    }).join("")}
        </div>

        <div class="grid ${isMobile ? "grid-cols-1 gap-4" : "grid-cols-12 gap-5 items-start"}">
          <div class="${isMobile ? "" : "col-span-8"} s-card p-4 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="text-base font-extrabold">${nombreMes}</h2>
              <div class="flex flex-wrap gap-1.5 text-[10px]">
                <span class="s-badge s-badge-teal">Día ${cfg.diaAdministracion}: Cuentas</span>
                <span class="s-badge s-badge-amber">Día 28: Cierre Tarjetas</span>
                <span class="s-badge s-badge-warm">Cumpleaños</span>
              </div>
            </div>
            <div class="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-[var(--text-muted)] uppercase">
              <div>Lun</div><div>Mar</div><div>Mié</div><div>Jue</div><div>Vie</div><div>Sáb</div><div>Dom</div>
            </div>
            <div class="grid grid-cols-7 gap-1.5">${celdasVacias}${celdasDias}</div>
          </div>

          <div class="${isMobile ? "" : "col-span-4"} s-card-strong p-4 space-y-3">
            <h3 class="text-sm font-extrabold">Agenda de ${nombreMes}</h3>
            <div class="space-y-2 text-xs">
              <div class="p-2.5 rounded-xl s-muted flex items-center justify-between">
                <span><strong>Día ${cfg.diaAdministracion}:</strong> Sentarse a armar cuentas y pagar</span>
                <span class="s-badge s-badge-teal">Mensual</span>
              </div>
              ${state.data.tarjetas.filter(t => t.activa).map(t => `
                <div class="p-2.5 rounded-xl s-muted flex items-center justify-between">
                  <span><strong>Día ${t.diaVencimiento}:</strong> Vence ${escapeHtml(t.nombre)}</span>
                  <span class="s-badge s-badge-red">Resumen</span>
                </div>
              `).join("")}
              ${eventosMes.length === 0 ? `
                <div class="p-3 rounded-xl border border-dashed border-[var(--border-color)] text-center text-[var(--text-muted)]">
                  Sin fechas especiales cargadas en ${nombreMes}.
                </div>
              ` : eventosMes.sort((a, b) => a.dia - b.dia).map(e => `
                <div class="p-2.5 rounded-xl bg-[var(--warm-soft)]/70 border border-[var(--warm-accent)]/30 flex items-center justify-between gap-2">
                  <div>
                    <div class="font-bold">Día ${e.dia}: ${escapeHtml(e.titulo)}</div>
                    <div class="text-[11px] text-[var(--text-muted)]">${e.anio === null ? "Se repite todos los años" : `Evento único de ${e.anio}`}</div>
                  </div>
                  ${e.montoEstimado > 0 ? `<span class="font-mono-num font-bold text-[var(--warm-accent)]">${formatARSCompact(e.montoEstimado)}</span>` : ""}
                </div>
              `).join("")}
              <div class="p-2.5 rounded-xl s-muted flex items-center justify-between">
                <span><strong>Día 28:</strong> Cierre de Tarjetas Visa y Mastercard</span>
                <span class="s-badge s-badge-amber">Corte</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderMovimientos(state) {
    if (state.currentUser.rol === "integrante") {
      return forbiddenScreen("Historial de Movimientos", "admin o co-gestor");
    }
    const isMobile = state.device === "mobile";
    const modFilter = state.libroModuloFilter || "all";
    const q = (state.libroSearch || "").toLowerCase().trim();

    const lista = state.data.libroMovimientos.filter(m => {
      if (modFilter !== "all" && m.modulo !== modFilter) return false;
      if (q && !m.descripcion.toLowerCase().includes(q) && !m.tipo.toLowerCase().includes(q)) return false;
      return true;
    });
    const modulos = ["all", "Finanzas", "Facturas", "Supermercado", "Tarjetas / Varios", "Ahorros"];

    return `
      <div class="space-y-4">
        <div>
          <h1 class="${isMobile ? "text-lg" : "text-2xl"} font-extrabold tracking-tight">Cuaderno de Movimientos</h1>
          <p class="text-xs sm:text-sm text-[var(--text-muted)]">Registro completo de cada ingreso, gasto, compra de súper y ahorro de la Familia Manca.</p>
        </div>

        <div class="s-card p-3.5 flex flex-wrap items-center gap-2.5">
          <input type="text" value="${escapeHtml(state.libroSearch || "")}" oninput="App.setLibroSearch(this.value)"
            placeholder="Buscar movimiento por descripción..." class="s-input flex-1 min-w-[200px]" />
          <div class="flex flex-wrap gap-1.5">
            ${modulos.map(mod => `
              <button onclick="App.setLibroModulo('${mod}')" class="px-3 py-1.5 rounded-lg text-xs font-bold border ${modFilter === mod ? "bg-[var(--primary)] text-white border-[var(--primary)]" : "s-muted border-[var(--border-color)] text-[var(--text-muted)]"
      }">${mod === "all" ? "Todos" : mod}</button>
            `).join("")}
          </div>
        </div>

        <div class="s-card overflow-hidden">
          ${isMobile ? `
            <div class="divide-y divide-[var(--border-subtle)]">
              ${lista.map(m => {
        const u = state.data.usuarios.find(x => x.id === m.usuarioId);
        return `
                  <div class="p-3.5 space-y-1">
                    <div class="flex items-center justify-between"><span class="s-badge s-badge-neutral">${m.modulo}</span><span class="font-mono-num font-bold ${m.importe >= 0 ? "text-emerald-700 dark:text-emerald-400" : ""}">${formatARS(m.importe, true)}</span></div>
                    <div class="text-xs font-bold">${escapeHtml(m.descripcion)}</div>
                    <div class="text-[11px] text-[var(--text-muted)]">${m.fecha} · ${u ? escapeHtml(u.nombre) : "Familia Manca"}</div>
                  </div>
                `;
      }).join("")}
            </div>
          ` : `
            <table class="s-table">
              <thead><tr><th>Fecha</th><th>Sección</th><th>Detalle</th><th>Registró</th><th class="text-right">Importe</th></tr></thead>
              <tbody>
                ${lista.map(m => {
        const u = state.data.usuarios.find(x => x.id === m.usuarioId);
        return `
                    <tr>
                      <td class="font-mono-num text-xs text-[var(--text-muted)]">${m.fecha}</td>
                      <td><span class="s-badge s-badge-neutral">${escapeHtml(m.modulo)}</span></td>
                      <td class="text-xs sm:text-sm font-medium">${escapeHtml(m.descripcion)}</td>
                      <td class="text-xs">${u ? escapeHtml(u.nombre) : "Hogar"}</td>
                      <td class="text-right font-mono-num font-bold ${m.importe >= 0 ? "text-emerald-700 dark:text-emerald-400" : ""}">${formatARS(m.importe, true)}</td>
                    </tr>
                  `;
      }).join("")}
              </tbody>
            </table>
          `}
        </div>
      </div>
    `;
  }

  function renderUsuarios(state) {
    if (state.currentUser.rol !== "admin") {
      return forbiddenScreen("Integrantes de la Familia", "administrador del hogar");
    }
    const isMobile = state.device === "mobile";
    const cfg = state.data.configuracion;

    return `
      <div class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="${isMobile ? "text-lg" : "text-2xl"} font-extrabold tracking-tight">Integrantes de la ${escapeHtml(cfg.nombreHogar)}</h1>
            <p class="text-xs sm:text-sm text-[var(--text-muted)]">Elegí quién administra las cuentas, quién ayuda con compras y quién solo usa la alacena.</p>
          </div>
          <button onclick="App.openModalNuevoUsuario()" class="s-btn s-btn-primary">${icon("plus", 16)} Sumar Integrante</button>
        </div>

        <div class="grid ${isMobile ? "grid-cols-1 gap-3" : "grid-cols-2 gap-4"}">
          ${state.data.usuarios.map(u => {
      const rm = getRoleMeta(u.rol);
      const esYo = u.id === state.currentUser.id;
      return `
              <div class="s-card-strong p-4 flex flex-col justify-between gap-3 ${!u.activo ? "opacity-65" : ""}">
                <div class="flex items-start justify-between gap-3">
                  <div class="flex items-center gap-3">
                    <div class="w-11 h-11 rounded-full bg-[var(--warm-soft)] text-[var(--warm-accent)] font-extrabold flex items-center justify-center">${u.avatar}</div>
                    <div>
                      <div class="flex items-center gap-2"><span class="font-bold text-sm">${escapeHtml(u.nombre)}</span>${esYo ? `<span class="s-badge s-badge-teal">Vos</span>` : ""}</div>
                      <div class="text-xs text-[var(--text-muted)]">${escapeHtml(u.email)}</div>
                      <div class="text-[11px] text-[var(--text-soft)] mt-0.5">Último ingreso: ${u.ultimoAcceso}</div>
                    </div>
                  </div>
                  <div class="text-right space-y-1">
                    <span class="s-badge ${rm.badge}">${rm.label}</span>
                    <div><span class="s-badge ${u.activo ? "s-badge-green" : "s-badge-red"}">${u.activo ? "Activo" : "Pausado"}</span></div>
                  </div>
                </div>
                <div class="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
                  <select onchange="App.cambiarRolUsuario(${u.id}, this.value)" class="s-input py-1 px-2 text-xs font-semibold">
                    <option value="admin" ${u.rol === "admin" ? "selected" : ""}>Administrador</option>
                    <option value="cogestor" ${u.rol === "cogestor" ? "selected" : ""}>Co-gestor</option>
                    <option value="integrante" ${u.rol === "integrante" ? "selected" : ""}>Integrante</option>
                  </select>
                  <div class="flex gap-1.5">
                    <button onclick="App.resetPasswordDemo(${u.id})" class="s-btn s-btn-outline text-xs py-1 px-2.5">Nueva clave</button>
                    <button onclick="App.toggleActivoUsuario(${u.id})" class="s-btn ${u.activo ? "s-btn-outline" : "s-btn-primary"} text-xs py-1 px-2.5">${u.activo ? "Pausar" : "Activar"}</button>
                  </div>
                </div>
              </div>
            `;
    }).join("")}
        </div>

        <div class="s-card p-4 space-y-3">
          <h2 class="text-sm font-extrabold">Preferencias del Hogar</h2>
          <div class="grid ${isMobile ? "grid-cols-1 gap-3" : "grid-cols-3 gap-4"}">
            <div><label class="block text-xs font-bold text-[var(--text-muted)] mb-1">Nombre de la Familia</label><input type="text" value="${escapeHtml(cfg.nombreHogar)}" onchange="App.updateConfig('nombreHogar', this.value)" class="s-input w-full" /></div>
            <div><label class="block text-xs font-bold text-[var(--text-muted)] mb-1">Día del mes para hacer cuentas (1–28)</label><input type="number" min="1" max="28" value="${cfg.diaAdministracion}" onchange="App.updateConfig('diaAdministracion', Number(this.value))" class="s-input w-full font-mono-num" /></div>
            <div><label class="block text-xs font-bold text-[var(--text-muted)] mb-1">Presupuesto Mercadería sugerido ($)</label><input type="number" step="5000" value="${cfg.presupuestoMercaderiaDefault / 100}" onchange="App.updateConfig('presupuestoMercaderiaDefault', Number(this.value) * 100)" class="s-input w-full font-mono-num" /></div>
          </div>
        </div>
      </div>
    `;
  }

  function renderPerfil(state) {
    const u = state.currentUser;
    const rm = getRoleMeta(u.rol);
    const isMobile = state.device === "mobile";
    const pwaTab = state.pwaGuideTab || "android";

    return `
      <div class="space-y-5 max-w-4xl">
        <div>
          <h1 class="${isMobile ? "text-lg" : "text-2xl"} font-extrabold tracking-tight">Mi Perfil y Acceso en el Celular</h1>
          <p class="text-xs sm:text-sm text-[var(--text-muted)]">Cambiá tu contraseña o guardá el ícono de la Familia Manca en la pantalla de tu teléfono.</p>
        </div>

        <div class="grid ${isMobile ? "grid-cols-1 gap-4" : "grid-cols-2 gap-5"}">
          <div class="s-card-strong p-5 space-y-4">
            <div class="flex items-center gap-3 pb-3 border-b border-[var(--border-subtle)]">
              <div class="w-12 h-12 rounded-full bg-[var(--warm-soft)] text-[var(--warm-accent)] font-extrabold flex items-center justify-center text-lg">${u.avatar}</div>
              <div>
                <div class="font-extrabold text-base">${escapeHtml(u.nombre)}</div>
                <div class="text-xs text-[var(--text-muted)]">${escapeHtml(u.email)}</div>
                <span class="s-badge ${rm.badge} mt-1">${rm.label}</span>
              </div>
            </div>

            <form onsubmit="App.handlePasswordChange(event)" class="space-y-3">
              <h2 class="text-sm font-bold">Cambiar mi contraseña</h2>
              <div><label class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Contraseña actual</label><input type="password" required placeholder="••••••••" class="s-input w-full" /></div>
              <div><label class="block text-xs font-semibold text-[var(--text-muted)] mb-1">Nueva contraseña (mín. 8 caracteres)</label><input type="password" minlength="8" required placeholder="Nueva clave" class="s-input w-full" /></div>
              <button type="submit" class="s-btn s-btn-primary w-full">Guardar nueva clave</button>
            </form>
          </div>

          <div class="s-card-strong p-5 space-y-4">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2.5">
                ${brandLogo(40)}
                <div><h2 class="text-sm font-extrabold">Tener el ícono en tu celular</h2><p class="text-xs text-[var(--text-muted)]">Entrás en un toque desde la cocina o el súper</p></div>
              </div>
              <span class="s-badge s-badge-green">Listo</span>
            </div>

            <div class="flex gap-1.5 p-1 s-muted rounded-lg">
              <button onclick="App.setPwaTab('android')" class="flex-1 py-1.5 rounded text-xs font-bold ${pwaTab === 'android' ? 'bg-[var(--bg-surface)] shadow-sm text-[var(--primary)]' : 'text-[var(--text-muted)]'}">Android (Chrome)</button>
              <button onclick="App.setPwaTab('ios')" class="flex-1 py-1.5 rounded text-xs font-bold ${pwaTab === 'ios' ? 'bg-[var(--bg-surface)] shadow-sm text-[var(--primary)]' : 'text-[var(--text-muted)]'}">iPhone (Safari)</button>
            </div>

            ${pwaTab === "android" ? `
              <ol class="space-y-2 text-xs text-[var(--text-main)] list-decimal pl-4">
                <li>Abrí la app de <strong>Familia Manca</strong> desde Google Chrome.</li>
                <li>Tocá el menú <strong>⋮</strong> arriba a la derecha.</li>
                <li>Elegí <strong>«Agregar a la pantalla principal»</strong> o <strong>«Instalar aplicación»</strong>.</li>
                <li>¡Listo! Ya tenés el ícono de la casita en tu teléfono.</li>
              </ol>
            ` : `
              <ol class="space-y-2 text-xs text-[var(--text-main)] list-decimal pl-4">
                <li>Abrí la app de <strong>Familia Manca</strong> desde Safari en tu iPhone.</li>
                <li>Tocá <strong>Compartir</strong> (el cuadradito con la flecha hacia arriba).</li>
                <li>Deslizá y tocá <strong>«Agregar a inicio»</strong>.</li>
                <li>¡Listo! Abre en pantalla completa como una app más.</li>
              </ol>
            `}

            <button onclick="App.toast('¡Ícono de Familia Manca listo para instalar en pantalla de inicio!', 'success')" class="s-btn s-btn-outline w-full text-xs">
              ${icon("smartphone", 15)} Probar instalación en celular
            </button>
          </div>
        </div>
      </div>
    `;
  }

  return { renderCalendario, renderMovimientos, renderUsuarios, renderPerfil };
})();
