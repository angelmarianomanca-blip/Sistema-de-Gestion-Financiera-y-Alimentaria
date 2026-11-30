# GESTIÓN DE DESARROLLO DE SOFTWARE — UNIDAD N.º 7
# TRABAJO PRÁCTICO N.º 5
## PARTE B: CIERRE, ENTREGABLES, GESTIÓN DEL CAMBIO E INFORME FINAL

| Ficha de Cierre Auditado | Datos y Resultados Finales del Proyecto |
| :--- | :--- |
| **Proyecto / TFI** | Sistema Integral de Gestión Financiera y Alimentaria Familiar (SIGFAF) |
| **Hito de Cierre Auditado** | Hito H4 — Pase a Producción, Entrega Documental y Aceptación Formal (Fin Semana 10) |
| **Línea Base (TP 3 / TP 4 / TP 5A)** | 10 Semanas · 8 Paquetes (26 tareas) · $BAC = 419,0\text{ hs}$ PERT ($\sigma = 13,5\text{ hs}$) / $456,0\text{ hs}$ Juicio de Expertos (Línea base adoptada: $437,5\text{ hs}$ · Capacidad: $44,6\text{ hs/sem}$) |
| **Desempeño Final Acumulado** | $EV = 419,0\text{ hs}$ PERT (100 % Alcance Base + CR-01 PDF) · $AC\text{ Final} = 437,0\text{ hs}$ · $SPI = 1,000$ · $CPI = 1,001$ (s/ línea adoptada) · 0 % Riesgos Materializados |
| **Estado de Acreditación** | **PROYECTO CERRADO AL 100 % EN TIEMPO Y FORMA** — Aceptado formalmente por la Administración Familiar |

---

## 1. Verificación de Criterios de Aceptación (con Evidencia Concreta)

En cumplimiento de la Unidad N.º 7, se audita uno por uno cada criterio de aceptación definido en el TP N.º 1 y TP N.º 2 y trazado en los Hitos H1–H4 del TP N.º 4:

| Código / Trazab. | Criterio de Aceptación | Estado | Evidencia Concreta de Cumplimiento (o Justificación) |
| :--- | :--- | :---: | :--- |
| **CA-01**<br>*(Paq. 1 · H1)* | **Diseño Híbrido (PC + Móvil), Sesiones, Roles (RBAC), Libro de Movimientos y PWA Base:** Acceso privado por perfil, auditoría global e ícono instalable (Tareas 1.1 a 1.5). | **CUMPLIDO** | Validado en Hito H1 (Semana 2). Matriz de permisos verificada para 3 roles familiares, Bottom Bar móvil y Dashboard PC aprobados e ícono PWA instalado en Android/iOS. |
| **CA-02**<br>*(Paq. 2 · OE1 · H2)* | **Finanzas Mensuales, Tarjetas (Cierre Día 28) en Cuotas y Ahorros:** Ingresos, gastos fijos/varios, corte día 28, cuotas y ahorros con 100 % de exactitud (Tareas 2.1 a 2.3). | **CUMPLIDO** | Cerrado en Hito H2 (Semana 5). 20 escenarios contables aprobados con 0 % de error en compras realizadas el día 28 vs. día 29 y prorrateo en 1, 3, 6 y 12 cuotas. |
| **CA-03**<br>*(Paq. 3 · OE2 · H2)* | **Facturas Mensuales y Cierre de Variable de Mercadería:** Emisión/anulación con motivo, sobrante de mercadería a **Ahorro** automático y **alerta de descuento** por exceso en factura siguiente (Tareas 3.1 a 3.3). | **CUMPLIDO** | Cerrado en Hito H2 (Semana 5). Simulación de 3 meses consecutivos confirmó aislamiento de mercadería, transferencia automática de remanente a Ahorro y alerta de descuento visible ante exceso. |
| **CA-04**<br>*(Paq. 4 · OE3 · H3)* | **Stock Familiar por Unidades, Consumo Táctil y Ajuste Rápido:** Categorías, semáforo de mínimos, botones `+`/`-` y ajuste de alacena sin movimiento de dinero (Tareas 4.1 a 4.3). | **CUMPLIDO** | Validado en Hito H3 (Semana 7). Catálogo de 45 productos cargado por script *seed* (ahorro 5,3 hs por AC-1); 15 consumos descontaron stock en $< 300\text{ ms}$ y 5 ajustes rápidos actualizaron sin tocar finanzas. |
| **CA-05**<br>*(Paq. 5 · OE4 · H3)* | **Modo Supermercado con Último Precio e Imputación Contado/Crédito:** Lista automática + extras, precio de referencia, Sticky Bar en vivo, suma al stock e imputación Contado (Mercadería) o Crédito (Cuotas día 28) (Tareas 5.1 a 5.3). | **CUMPLIDO** | Entregado en Hito H3 (Semana 7) reutilizando componentes UI (ahorro 6,0 hs por AC-1). 6 compras de prueba (Contado y Crédito en cuotas) conciliaron al 100 % en stock, precios de referencia y finanzas. |
| **CA-06**<br>*(Paq. 6 · OE5 · Iter. 3)* | **Calendario Familiar (Cumpleaños/Día 28) y Alertas Visuales In-App:** Previsión de cumpleaños, vencimientos y centro de alertas dentro de la app sin SMS pagos (Tareas 6.1 a 6.3). | **CUMPLIDO** | Completado en Semana 8. Calendario unificado y centro de alertas visuales verificados al 100 % mostrando faltantes de stock, recordatorio de día de pago y alertas de descuento de mercadería. |
| **CA-07**<br>*(Paq. 7 · OE5 · H4)* | **Pruebas E2E, Usabilidad Móvil y Uptime $\ge 99,5\%$:** Alto contraste en súper, deploy cloud con SSL, backups y monitoreo activo (Tareas 7.1 a 7.3). | **CUMPLIDO** | Hito H4 aprobado en Semana 10. Pruebas E2E aprobadas al 100 %, validación móvil en campo satisfactoria, despliegue cloud con SSL/TLS, backups diarios y monitor externo activo ($\ge 99,5\%$ mensual). |
| **CA-08**<br>*(Cambio CR-01)* | **Exportación PDF de Factura Mensual + Lector OCR de Tickets con IA:** Solicitado al inicio de la Semana 6. | **CUMPLIDO PARCIAL\*** | Se implementó al 100 % la descarga de la **Factura Mensual en PDF** (6,0 hs en S9). *\*El lector OCR de tickets por foto con IA (18,0 hs) se difirió formalmente a v1.1 aplicando RI2.* |

---

## 2. Paquete de Documentación Mínima y Manual de Usuario (Paquete 8)

### 2.1 Estructura del Paquete Documental Entregado

```text
PAQUETE DE DOCUMENTACIÓN MÍNIMA ENTREGADO (HITO H4 - SEMANA 10)
├── 1. DOCUMENTACIÓN DE GESTIÓN DEL PROYECTO (Trazabilidad TP 1 a TP 5)
│   ├── 01_TP1_Problema_Propuesta_y_Objetivos.md (Objetivos OE1–OE5 SMART)
│   ├── 02_TP2_Interesados_Alcance_y_Condiciones.md (Alcance, Diseño Híbrido, Exclusiones y CA1–CA5)
│   ├── 03_TP3_Estimacion_del_Proyecto.md (WBS 8 Paquetes/26 Tareas, PERT 419 hs / J.Exp. 456 hs)
│   ├── 04_TP4_Planificacion_Cronograma_y_Riesgos.md (Gantt 10 Semanas, H1–H4 y Riesgos RI1–RI5)
│   ├── 05_TP5_Parte_A_Seguimiento_y_Control.md (Auditoría EVM Corte S5 y Acciones AC-1 / AC-2)
│   └── 06_TP5_Parte_B_Cierre_Entregables_e_Informe_Final.md (Cambio CR-01, Cierre y Lecciones)
│
├── 2. DOCUMENTACIÓN TÉCNICA Y DE OPERACIONES (Mantenimiento y Continuidad)
│   ├── Documento de Arquitectura de Software (SAD - PWA Híbrida Mobile-First + Dashboard PC)
│   ├── Diagrama Entidad-Relación (DER) y Diccionario de Datos (Finanzas, Facturas, Stock, Precios)
│   ├── Especificación de API REST (30 operaciones y pruebas contables automatizadas)
│   └── Runbook de Despliegue Cloud, SSL/TLS, Backups y Monitor de Uptime
│
└── 3. DOCUMENTACIÓN DE USUARIO FINAL (Adopción Familiar)
    ├── Guía del Administrador Familiar (Tarjetas Día 28, Emisión/Anulación de Facturas y Ahorros)
    └── Manual Breve de Uso Diario (Consumo por Unidades, Ajuste Rápido y Modo Súper Móvil)
```

### 2.2 Manual de Usuario Breve: Funcionalidad Principal Familiar

| Paso | Operación Cotidiana |
| :---: | :--- |
| **1** | **Acceso Directo desde Celular o Computadora:** Tocá el ícono de **SIGFAF** en la pantalla de inicio de tu celular (o ingresá desde el navegador en la PC) e iniciá sesión con tu usuario familiar. En el inicio verás el centro de **alertas visuales**, el saldo disponible de tu *Variable de Mercadería* y los próximos vencimientos o cumpleaños. |
| **2** | **Día de Administración y Emisión de Factura Mensual (PC):** Cargá los ingresos, revisá gastos fijos, resúmenes de tarjetas (con corte el día 28), cumpleaños del mes y cualquier **alerta de descuento** si el mes anterior se gastó de más en mercadería, y presioná **«Emitir Factura del Mes»**. Al cerrar el mes, si sobró plata de mercadería, el sistema la pasará automáticamente a **Ahorro**. (Si hubo un error, podés **Anular** la factura con motivo y reemitirla). |
| **3** | **Descuento Diario de Alimentos y Ajuste Rápido (Celular):** Cuando se abre o termina un envase en casa, abrí **«Stock»** en la barra inferior y tocá el botón `-` del producto. Si cae por debajo del mínimo, aparecerá marcado en rojo como **«Faltante»**. Antes de salir a comprar, podés usar **«Ajuste rápido de alacena»** para corregir cantidades sin afectar tus finanzas. |
| **4** | **Compras en el Supermercado («Modo Súper» desde el Celular):** Abrí **«Súper»**: verás tus productos habituales (con los faltantes arriba y el **último precio pagado** como referencia) más el botón para sumar extras. Ingresá cantidad y precio viendo la barra fija del **total en vivo** y tu margen de mercadería. Al pagar, elegí **Contado** (efectivo, débito o transferencia $\to$ descuenta de *Variable de Mercadería*) o **Crédito** (tarjeta + cuotas con corte día 28 $\to$ viaja a *Gastos Varios/Tarjetas*): tu stock y tus precios de referencia se actualizarán al instante. |

---

## 3. Gestión de un Cambio de Último Momento (Solicitud de Cambio CR-01)

| Campo | Detalle y Resolución Metodológica |
| :--- | :--- |
| **Código y Fecha del Pedido** | **Solicitud de Cambio CR-01** — Presentada al inicio de la Semana 6 (inmediatamente después del corte de control del Hito H2). |
| **Descripción del Pedido** | El administrador familiar solicitó agregar dos mejoras no previstas en el TP N.º 2: (a) **exportar la Factura/Liquidación Mensual en PDF** para archivarla o compartirla, y (b) incorporar un **lector automático de tickets de supermercado por foto con IA (OCR)** para evitar cargar precios manualmente. |
| **Impacto Analizado**<br>*(Cronograma y Esfuerzo)* | • **Estado al corte S5:** $EV = 220,3\text{ hs}$, $AC = 236,0\text{ hs}$, $EAC = 449,1\text{ hs}$ (margen de $6,9\text{ hs}$ bajo el techo de $456,0\text{ hs}$ de J. Exp.).<br>• **Esfuerzo del cambio completo:** $24,0\text{ hs}$ totales ($6,0\text{ hs}$ para generación de PDF + $18,0\text{ hs}$ para integración OCR/IA de tickets), lo cual rompería el techo presupuestario ($> 465\text{ hs}$) y pondría en riesgo el Hito H3 (Stock y Modo Súper). |
| **Decisión Tomada y Justificación**<br>*(Trazabilidad RI2 y AC-1/AC-2)* | **DECISIÓN: APROBACIÓN PARCIAL CON PARTICIÓN DE ALCANCE (6,0 hs en v1.0 / 18,0 hs diferidas a v1.1).**<br>1. **Protocolo RI2 (TP 4):** Se protege el alcance núcleo (OE1–OE5) y el techo de $456,0\text{ hs}$.<br>2. **Financiamiento sin desvío (TP 5A):** Las $11,3\text{ hs}$ recuperadas mediante AC-1 (script *seed* en 4.3 + reutilización UI en 5.2) permitieron absorber las **6,0 hs** de la exportación PDF en Semana 9, cerrando el proyecto en $437,0\text{ hs}$ (0,5 h debajo de la línea base adoptada de $437,5\text{ hs}$). El lector OCR de tickets queda documentado para v1.1. |

---

## 4. Informe Ejecutivo de Cierre del Proyecto (Hito H4 — Fin Semana 10)

### 4.1 Balance de Alcance: Línea Base Acordada vs. Alcance Final Entregado

| Paquete de Trabajo (EDT TP 3 / TP 4) | PERT (TP 3) | J. Exp. (TP 3) | Real ($AC$) | Estado Final | Alcance Entregado y Observaciones |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Paquete 1:** Plataforma Base, Diseño Híbrido y PWA | 81,0 hs | 87,0 hs | 86,0 hs | **100 % ENTREGADO** | Arquitectura, UI híbrida, PWA instalable, RBAC y libro de movimientos (S1–S2). |
| **Paquete 2:** Finanzas, Tarjetas (Día 28) y Ahorros | 63,0 hs | 68,0 hs | 68,0 hs | **100 % ENTREGADO** | Ingresos, gastos fijos/varios, motor de tarjetas corte día 28 y ahorros (S2–S4). |
| **Paquete 3:** Facturas y Cierre Variable Mercadería | 57,0 hs | 62,0 hs | 61,0 hs | **100 % ENTREGADO** | Emisión/anulación auditable, pase automático a Ahorro y alerta descuento (S4–S5). |
| **Paquete 4:** Stock por Unidades y Ajuste Rápido | 47,0 hs | 50,0 hs | 44,0 hs | **100 % ENTREGADO** | Inventario por unidades, mínimos, consumo táctil y ajuste rápido (ahorro 5,3 hs AC-1). |
| **Paquete 5:** Modo Supermercado e Imputación | 56,0 hs | 61,0 hs | 55,0 hs | **100 % ENTREGADO** | Lista con último precio, Sticky Bar móvil y checkout Contado/Crédito (ahorro 6,0 hs AC-1). |
| **Paquete 6:** Calendario y Alertas Visuales In-App | 39,0 hs | 43,0 hs | 40,0 hs | **100 % ENTREGADO** | Cumpleaños, cierre día 28 y centro de alertas visuales sin SMS pagos (S7–S8). |
| **Paquete 7:** Calidad, Testing y Deploy | 45,0 hs | 51,0 hs | 46,0 hs | **100 % ENTREGADO** | Pruebas E2E contables/móviles, deploy cloud SSL, backups y uptime (S8–S10). |
| **Paquete 8:** Gestión, Manuales + **CR-01 PDF** | 31,0 hs (+0) | 34,0 hs (+0) | 37,0 hs *(31+6)* | **100 % + CR-01\*** | Paquete documental completo, capacitación + Exportación PDF CR-01 (6,0 hs). |
| **TOTALES DEL PROYECTO (10 SEMANAS)** | **419,0 hs** | **456,0 hs** | **437,0 hs** | **100 % CERRADO** | **-0,5 h bajo Línea Base Adoptada (437,5 hs) y -19,0 hs bajo Techo J. Exp.** |

### 4.2 Resumen de Indicadores de Seguimiento: Corte Semana 5 vs. Cierre Semana 10

| Dimensión / Indicador EVM | Estado al Corte S5 (Parte A) | Resultado Final S10 (Parte B) | Análisis de Evolución y Cierre |
| :--- | :--- | :--- | :--- |
| **Cronograma y Valor Ganado**<br>($PV, EV, SV, SPI$) | • $PV = 233,7\text{ hs}$ (55,8 %)<br>• $EV = 220,3\text{ hs}$ (52,6 %)<br>• $SV = -13,4\text{ hs}$<br>• $SPI = 0,943$ (Ámbar) | • $PV = 419,0\text{ hs}$ (100 %)<br>• $EV = 419,0\text{ hs}$ (100 %)<br>• $SV = 0,0\text{ hs}$<br>• **$SPI = 1,000$ (Verde)** | Recuperación completa de las 13,4 hs mediante AC-1 (11,3 hs ahorradas en S6–S7) y absorción final en Iteración 3 (AC-2). |
| **Esfuerzo / Costo en Horas**<br>($AC, CV, CPI, EAC$) | • $AC = 236,0\text{ hs}$<br>• $CV = -15,7\text{ hs}$ (s/ PERT)<br>• $CPI = 0,933$ (s/ PERT)<br>• $EAC = 449,1\text{ hs}$ | • **$AC\text{ Final} = 437,0\text{ hs}$** (incl. CR-01)<br>• Var. s/ Base Adoptada (437,5h) $= +0,5\text{ h}$<br>• $CPI$ s/ Base $= \mathbf{1,001}$<br>• 19,0 hs bajo Techo J. Exp. (456h) | La simplificación de alertas in-app y la optimización operativa permitieron absorber CR-01 PDF cerrando por debajo de la línea base. |
| **Gestión de Riesgos**<br>*(RI1 a RI5 del TP 4)* | • 0 de 5 materializados (0 %)<br>• RI2 y RI3 controlados | • **0 de 5 materializados (0 %)**<br>• RI1 a RI5 mitigados al 100 % | Efectividad plena de las mitigaciones: stock por unidades y ajuste rápido (RI1), partición CR-01 (RI2), pruebas día 28/ahorro (RI3), UI móvil de alto contraste (RI4) y caché PWA (RI5). |

### 4.3 Lecciones Aprendidas del Proyecto

* **LA-01 · Estimación Dual PERT + Juicio de Expertos en Lógica Contable:** Los módulos de tarjetas (corte día 28) y cierre de *Variable de Mercadería* (pase a Ahorro / alerta de descuento) consumieron exactamente las horas del Juicio de Expertos. Adoptar la línea base intermedia (437,5 hs) permitió absorber la desviación ($\sigma = 13,5\text{ hs}$) sin comprometer la calidad.
* **LA-02 · Simplificación Temprana de Alertas In-App:** Descartar mensajería externa paga (SMS/WhatsApp) en favor de un centro de alertas visuales dentro de la app redujo 8,0 hs de esfuerzo, eliminó costos recurrentes y quitó un punto externo de falla.
* **LA-03 · Gestión Disciplinada del Alcance ante Pedidos Nuevos (CR-01 / RI2):** Particionar el pedido de Semana 6 —entregando la exportación PDF en 6,0 hs para v1.0 y difiriendo el OCR con IA a v1.1— maximizó el valor inmediato para la familia sin arriesgar el cronograma.
* **LA-04 · Diseño Híbrido Adaptativo y Stock por Unidades (RI1 / RI4):** Separar la vista analítica de escritorio (Bento Grid y factura dividida) de la vista móvil rápida (Bottom Bar, Sticky Bar con último precio y botones `+`/`-` por unidad) fue determinante para sostener el hábito diario de registro familiar.