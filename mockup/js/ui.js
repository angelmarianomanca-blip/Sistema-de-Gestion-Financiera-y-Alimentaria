/* ==========================================================================
   Familia Manca · SIGFAF — Utilidades, Logo Familiar SVG, Formatos AR y Primitivas
   ========================================================================== */

window.UI = (function () {
  const MESES_NOMBRE = [
    "", "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
  ];

  function formatARS(centavos, showSign) {
    const n = Number(centavos || 0);
    const abs = Math.abs(n) / 100;
    const formatted = abs.toLocaleString("es-AR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    if (n < 0) return `- $ ${formatted}`;
    if (showSign && n > 0) return `+ $ ${formatted}`;
    return `$ ${formatted}`;
  }

  function formatARSCompact(centavos) {
    const n = Number(centavos || 0) / 100;
    return "$ " + n.toLocaleString("es-AR", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  }

  function formatPeriodoLabel(periodo) {
    const [anio, mes] = String(periodo || "2026-11").split("-");
    const idx = Number(mes);
    return `${MESES_NOMBRE[idx] || mes} ${anio}`;
  }

  function nextPeriodo(periodo) {
    const [y, m] = periodo.split("-").map(Number);
    if (m === 12) return `${y + 1}-01`;
    return `${y}-${String(m + 1).padStart(2, "0")}`;
  }

  function getStockSemaforo(p) {
    if (p.existencia <= p.stockMinimo) {
      return { key: "rojo", label: "Falta comprar", badgeClass: "s-badge-red", dot: "bg-red-500" };
    }
    if (p.existencia <= p.stockMinimo + 1) {
      return { key: "amarillo", label: "Queda poco", badgeClass: "s-badge-amber", dot: "bg-amber-500" };
    }
    return { key: "verde", label: "Hay stock", badgeClass: "s-badge-green", dot: "bg-emerald-600" };
  }

  function getRoleMeta(rol) {
    if (rol === "admin") return { label: "Administrador", short: "Admin", badge: "s-badge-teal" };
    if (rol === "cogestor") return { label: "Co-gestor", short: "Co-gestor", badge: "s-badge-warm" };
    return { label: "Integrante", short: "Integrante", badge: "s-badge-neutral" };
  }

  // Logo familiar ilustrado: Casita cálida con techo terracota y corazón del hogar
  function brandLogo(size = 40) {
    return `
      <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" class="shrink-0">
        <rect width="48" height="48" rx="14" fill="#2d6a57"/>
        <!-- Techo cálido terracota -->
        <path d="M9 23.5L24 11L39 23.5" stroke="#f5d0b5" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- Chimenea hogareña -->
        <path d="M33 15.5V11.5H36.5V18.5" fill="#e0835a"/>
        <!-- Paredes de la casa -->
        <path d="M14 22.5V35.5C14 36.88 15.12 38 16.5 38H31.5C32.88 38 34 36.88 34 35.5V22.5" fill="#faf7f2"/>
        <!-- Corazón familiar en el centro -->
        <path d="M24 33.2C24 33.2 18.6 29.7 18.6 26.2C18.6 24.4 20 23.2 21.6 23.2C22.6 23.2 23.5 23.8 24 24.6C24.5 23.8 25.4 23.2 26.4 23.2C28 23.2 29.4 24.4 29.4 26.2C29.4 29.7 24 33.2 24 33.2Z" fill="#c2653c"/>
      </svg>
    `;
  }

  const ICONS = {
    home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    card: '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>',
    receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/>',
    box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
    cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
    calendar: '<rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/>',
    book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    minus: '<path d="M5 12h14"/>',
    printer: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
    smartphone: '<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>',
    monitor: '<rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    menu: '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    arrowLeft: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    chevronLeft: '<path d="m15 18-6-6 6-6"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    piggy: '<path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2h0V5z"/><path d="M2 9v1c0 1.1.9 2 2 2h1"/><path d="M16 11h.01"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
    sliders: '<line x1="4" x2="4" y1="21" y2="14"/><line x1="4" x2="4" y1="10" y2="3"/><line x1="12" x2="12" y1="21" y2="12"/><line x1="12" x2="12" y1="8" y2="3"/><line x1="20" x2="20" y1="21" y2="16"/><line x1="20" x2="20" y1="12" y2="3"/><line x1="2" x2="6" y1="14" y2="14"/><line x1="10" x2="14" y1="8" y2="8"/><line x1="18" x2="22" y1="16" y2="16"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
    history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    ban: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>'
  };

  function icon(name, size = 18, extraClass = "") {
    const svgBody = ICONS[name] || ICONS.box;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="inline-block shrink-0 ${extraClass}">${svgBody}</svg>`;
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function forbiddenScreen(recurso, rolesRequeridos) {
    return `
      <div class="s-card p-8 max-w-xl mx-auto my-8 text-center space-y-4">
        <div class="w-14 h-14 rounded-full mx-auto flex items-center justify-center s-badge-warm">
          ${icon("shield", 28)}
        </div>
        <div class="space-y-1.5">
          <span class="s-badge s-badge-red">Sección privada del hogar</span>
          <h2 class="text-xl font-bold mt-2">Esta sección es solo para ${escapeHtml(rolesRequeridos)}</h2>
          <p class="text-sm text-[var(--text-muted)]">
            Tu perfil actual no tiene habilitado el acceso a <strong>${escapeHtml(recurso)}</strong>. Podés seguir usando la alacena, la lista del súper y el calendario familiar.
          </p>
        </div>
        <div class="pt-2 flex flex-wrap justify-center gap-2">
          <button onclick="App.navigate('/')" class="s-btn s-btn-primary">${icon("home", 16)} Volver al Inicio</button>
          <button onclick="App.switchRole('admin')" class="s-btn s-btn-outline">Probar como Admin Manca</button>
        </div>
      </div>
    `;
  }

  return {
    MESES_NOMBRE,
    formatARS,
    formatARSCompact,
    formatPeriodoLabel,
    nextPeriodo,
    getStockSemaforo,
    getRoleMeta,
    brandLogo,
    icon,
    escapeHtml,
    forbiddenScreen
  };
})();
