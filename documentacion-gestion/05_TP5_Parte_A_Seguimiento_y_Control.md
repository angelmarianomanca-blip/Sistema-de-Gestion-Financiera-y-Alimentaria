# GESTIÓN DE DESARROLLO DE SOFTWARE — UNIDAD N.º 6
# TRABAJO PRÁCTICO N.º 5
## PARTE A: SEGUIMIENTO Y CONTROL

| Ficha de Control | Datos y Parámetros del Proyecto |
| :--- | :--- |
| **Proyecto / TFI** | Sistema Integral de Gestión Financiera y Alimentaria Familiar (SIGFAF) |
| **Punto de Control** | Auditoría al Cierre de la Semana 5 (50 % del Cronograma Global) |
| **Hito Auditado** | Hito H2 — MVP Administración Financiera, Tarjetas (Día 28) y Facturación Mensual |
| **Línea Base del Proyecto (TP 3 / TP 4)** | 10 Semanas · 8 Paquetes (26 tareas) · $BAC = 419,0\text{ hs}$ PERT ($\sigma = 13,5\text{ hs}$) / $456,0\text{ hs}$ Juicio de Expertos (Línea base adoptada: $437,5\text{ hs}$) |
| **Capacidad Neta Semanal** | 44,6 hs/semana (52,5 hs brutas con factor de productividad real del 85 %) |
| **Fecha de Corte / Control** | Fin de Semana 5 (Mitad exacta del cronograma de 10 semanas) |
| **Diagnóstico Integrado** | **EN CONTROL** — Desvío técnico leve dentro del margen de Juicio de Expertos (0 % Riesgos Materializados) |

---

## 1. Indicadores de Seguimiento a la Fecha de Corte (Fin de Semana 5)

Se establece como fecha de corte formal el cierre de la **Semana 5** (punto de auditoría del Hito H2). Según la línea base planificada en el TP N.º 4 ($BAC_{\text{PERT}} = 419,0\text{ hs}$ / $437,5\text{ hs}$ adoptadas), a esta fecha debían encontrarse finalizados los Paquetes 1, 2 y 3, más las tareas 4.1 y 4.2 del Paquete 4 ($16,0 + 16,7 = 32,7\text{ hs}$). Esto configuraba un Valor Planificado acumulado de **$PV = 233,7\text{ hs}$**, equivalente al **55,8 %** del BAC PERT.

| Dimensión | Indicador y Fórmula | Meta / Línea Base | Valor Real al Corte | Estado y Diagnóstico |
| :--- | :--- | :--- | :--- | :--- |
| **1. Cronograma**<br>*(Físico y Temporal)* | • Avance Planificado ($PV\%$)<br>• Avance Físico Real ($EV\%$)<br>• Variación ($SV = EV - PV$)<br>• Desempeño ($SPI = EV / PV$)<br>• Cumplimiento Hitos H1 y H2 | • $PV = 233,7\text{ hs}$ (55,8 %)<br>• $SPI$ meta $\ge 0,95$<br>• H1 (S2) y H2 (S5) al 100 % | • $EV = 220,3\text{ hs}$ (52,6 %)<br>• $SV = -13,4\text{ hs}$ (-3,2 %)<br>• $SPI = 0,943$ (94,3 %)<br>• H1: 100 % \| H2: 100 % (Finanzas) | **DESVÍO LEVE (ÁMBAR)**<br>Hito H2 cumplido en finanzas/facturación; atraso de 13,4 hs (~1,5 días laborables) en el cierre de la vista de stock y ajuste rápido (tarea 4.2 al 20 %). |
| **2. Esfuerzo / Costo**<br>*(Horas-Hombre)* | • Esfuerzo Real Imputado ($AC$)<br>• Variación Esfuerzo ($CV = EV - AC$)<br>• Eficiencia ($CPI = EV / AC$)<br>• Proyección ($EAC = BAC / CPI$) | • $PV$ a S5 $= 233,7\text{ hs}$<br>• $BAC_{\text{PERT}} = 419,0\text{ hs}$<br>• Techo J. Exp. $= 456,0\text{ hs}$<br>• $CPI$ meta $\ge 0,95$ | • $AC = 236,0\text{ hs}$ (56,3 %)<br>• $CV = -15,7\text{ hs}$<br>• $CPI = 0,933$ (93,3 %)<br>• $EAC = 449,1\text{ hs}$ | **DENTRO DEL TECHO (VERDE)**<br>Se consumieron 15,7 hs más que PERT, proyectando un cierre ($EAC = 449,1\text{ hs}$) que calza cómodamente debajo del techo de 456,0 hs de Juicio de Expertos. |
| **3. Riesgos**<br>*(Matriz TP N.º 4)* | • Tasa Materialización<br>• Efectividad Mitigaciones<br>• Desvíos por Causas Externas | • 5 riesgos (RI1 a RI5)<br>• Meta: 0 riesgos críticos materializados | • **0 de 5 materializados (0,0 %)**<br>• Mitigaciones RI2 y RI3 100 % efectivas | **ÓPTIMO (VERDE)**<br>Ningún riesgo se materializó. El desvío es puramente técnico y responde a la precisión del motor de tarjetas (día 28) y cierre de Variable de Mercadería. |

### Interpretación Conjunta y Diagnóstico Metodológico
El 0 % de riesgos materializados demuestra que la definición temprana de reglas contables (RI3) y el control del alcance (RI2) funcionaron correctamente. Al contrastar $AC = 236,0\text{ hs}$ contra $PV = 233,7\text{ hs}$, se confirma que el equipo cumplió con regularidad su carga horaria semanal prevista (+2,3 hs). El valor ganado ($EV = 220,3\text{ hs}$, $SPI = 0,943$, $CPI = 0,933$) refleja que los Paquetes 1, 2 y 3 consumieron en la práctica las horas proyectadas por el **Juicio de Expertos** (86, 68 y 61 hs reales frente a 87, 68 y 62 hs de J. Exp.), confirmando la validez del rango definido en el TP N.º 3.

---

## 2. Comparación Planificado vs. Real (Semanas 1 a 5)

### 2.1 Evolución Semanal Acumulada (Línea Base PERT vs. Valor Ganado y Esfuerzo Real)

| Semana / Hito | Planificado ($PV$) | Real Ganado ($EV$) | Esfuerzo Real ($AC$) | Variaciones y Estado de Tareas |
| :--- | :--- | :--- | :--- | :--- |
| **Semana 1** | 44,0 hs \| **44,0 hs** (10,5 %) | 44,0 hs \| **44,0 hs** (10,5 %) | 46,0 hs \| **46,0 hs** | $SV = 0,0\text{h}$ ($SPI\ 1,00$) \| $CV = -2,0\text{h}$ ($CPI\ 0,96$)<br>1.1, 1.2 y avance de 1.3 cerrados. UI híbrida (PC + Móvil) insumió 21 hs (J. Exp.). |
| **Semana 2 (★ H1)** | 45,0 hs \| **89,0 hs** (21,2 %) | 45,0 hs \| **89,0 hs** (21,2 %) | 48,0 hs \| **94,0 hs** | $SV = 0,0\text{h}$ ($SPI\ 1,00$) \| $CV = -5,0\text{h}$ ($CPI\ 0,95$)<br>Paquete 1 cerrado al 100 % (★ Hito H1 cumplido) e inicio de 2.1. |
| **Semana 3** | 48,0 hs \| **137,0 hs** (32,7 %) | 44,0 hs \| **133,0 hs** (31,7 %) | 47,0 hs \| **141,0 hs** | $SV = -4,0\text{h}$ ($SPI\ 0,97$) \| $CV = -8,0\text{h}$ ($CPI\ 0,94$)<br>2.1 y 2.2 (motor de cuotas y corte día 28) completados con rigor J. Exp. |
| **Semana 4** | 49,0 hs \| **186,0 hs** (44,4 %) | 45,0 hs \| **178,0 hs** (42,5 %) | 48,0 hs \| **189,0 hs** | $SV = -8,0\text{h}$ ($SPI\ 0,96$) \| $CV = -11,0\text{h}$ ($CPI\ 0,94$)<br>Se cierra Paquete 2 (100 %) y se completan 3.1 y 3.2 (pase a Ahorro / alerta descuento). |
| **Semana 5 (★ H2)** | 47,7 hs \| **233,7 hs** (55,8 %) | 42,3 hs \| **220,3 hs** (52,6 %) | 47,0 hs \| **236,0 hs** | $SV = -13,4\text{h}$ ($SPI\ 0,943$) \| $CV = -15,7\text{h}$ ($CPI\ 0,933$)<br>Se cierra Paquete 3 (100 %, ★ Hito H2 aprobado) y 4.1. Resta 80 % de 4.2 (13,4 hs). |

### 2.2 Desempeño Acumulado por Paquete de Trabajo al Corte (Fin S5)

| Paquete de Trabajo | Planificado ($PV$) | Ganado Real ($EV$) | Esfuerzo Real ($AC$) | Estado al Corte |
| :--- | :---: | :---: | :---: | :--- |
| Paquete 1: Plataforma Base, Diseño Híbrido y PWA | 81,0 hs (100 %) | 81,0 hs (100 %) | 86,0 hs | **COMPLETADO** (J. Exp.: 87 hs) |
| Paquete 2: Finanzas, Tarjetas (Día 28) y Ahorros | 63,0 hs (100 %) | 63,0 hs (100 %) | 68,0 hs | **COMPLETADO** (J. Exp.: 68 hs) |
| Paquete 3: Facturas y Cierre Variable Mercadería | 57,0 hs (100 %) | 57,0 hs (100 %) | 61,0 hs | **COMPLETADO** (J. Exp.: 62 hs) |
| Paquete 4: Stock por Unidades (4.1 y 4.2) | 32,7 hs (69,6 %) | 19,3 hs (41,1 %) | 21,0 hs | **EN CURSO** (Resta 80 % de 4.2) |
| **TOTALES AL CORTE (S5)** | **233,7 hs** | **220,3 hs** | **236,0 hs** | **Desvío: -13,4 hs en cronograma** |

---

## 3. Análisis de Desvíos y Causa Raíz

* **Descarte de bloqueos externos (0 % riesgos activados):** El listado inicial de productos habituales por unidad y las reglas de cierre de tarjetas fueron definidos a tiempo; no hubo cambios de alcance no autorizados.
* **Causa Raíz Primaria — Convergencia de horas hacia Juicio de Expertos en el núcleo contable:**
  * **Paquete 2 (Tarjetas y Cuotas — Corte Día 28):** PERT estimaba 63,0 hs frente a 68,0 hs de Juicio de Expertos. Validar las compras realizadas hasta el 28 vs. a partir del 29 y el prorrateo automático en $N$ cuotas consumió exactamente las 68,0 hs reales.
  * **Paquete 3 (Facturación y Cierre de Mercadería):** PERT estimaba 57,0 hs frente a 62,0 hs de Juicio de Expertos. Garantizar la inmutabilidad de las facturas anuladas, el pase automático de sobrante a Ahorro y la alerta de descuento por exceso demandó 61,0 hs reales.
  * **Efecto de desplazamiento:** Esas ~15 hs adicionales desplazaron 13,4 hs de la interfaz de alacena/stock y ajuste rápido (tarea 4.2) al arranque de la Semana 6.

---

## 4. Plan de Acción Correctiva y Recuperación

| Código y Acción Correctiva | Causa Raíz que Resuelve | Implementación Operativa Concreta | Impacto Cuantificable |
| :--- | :--- | :--- | :--- |
| **AC-1: Script *seed* de catálogo inicial (4.3) y reutilización de componentes UI en Modo Súper (5.2)** | Desfasaje de -13,4 hs al cierre de S5 por mayor esfuerzo en el núcleo financiero. | • Automatizar la carga inicial de los ~40 productos familiares por unidad y categorías mediante un script *seed* en BD (ahorro de **5,3 hs** en tarea 4.3).<br>• Reutilizar los componentes de listas filtrables y totalizadores ya probados en el módulo financiero para construir el Modo Supermercado y su Sticky Bar en S7 (ahorro de **6,0 hs** en tarea 5.2). | • Recupera **11,3 hs netas** antes del Hito H3 (Fin S7).<br>• Eleva el $SPI$ nuevamente por encima de $0,98$. |
| **AC-2: Absorción del margen restante en la holgura de Semanas 9 y 10** | Brecha residual de esfuerzo (+8,8 % entre PERT y Juicio de Expertos). | • En el Gantt (TP 4), las Semanas 9 y 10 poseen holgura respecto a la capacidad de 44,6 hs/sem (reforzada al no tener integraciones de mensajería externa en Paquete 6).<br>• Se asigna esa reserva para absorber el saldo remanente sin estrés ni costos adicionales. | • Garantiza el cierre del Hito H4 en la Semana 10 dentro de la línea base adoptada (437,5 hs) y por debajo del techo de 456,0 hs. |

---

## 5. Reporte de Avance para Interesados Clave (1 Página Ejecutiva)

> **REPORTE EJECUTIVO DE AVANCE N.º 02 — CORTE SEMANA 5 (MITAD DE PROYECTO)**  
> **Estado:** EN CONTROL · **52,6 % Avance Físico Real** · **0 % Riesgos Materializados**  
> **Para:** Administración del Grupo Familiar (Patrocinador y Co-gestores)

1. **Resumen de Estado:** Al cumplirse la mitad del cronograma (Semana 5 de 10), el sistema registra un avance real del 52,6 % frente al 55,8 % planificado, manteniendo intacta la fecha de entrega final al cierre de la Semana 10.
2. **Módulos Ya Completados y Operativos (100 %):**
   * **Plataforma Base, Diseño Híbrido e Ícono Móvil (PWA):** Acceso seguro por rol familiar, interfaz adaptativa PC/Celular e instalación directa en celular validados.
   * **Administración Financiera y Tarjetas (Corte Día 28):** Ingresos, gastos fijos/varios, ahorros, tarjetas en cuotas respetando el cierre del día 28 y libro auditable de movimientos al 100 %.
   * **Facturación Mensual y Cierre de Variable de Mercadería:** Emisión/anulación de facturas mensuales, cálculo de sobrante, pase automático del remanente de mercadería a Ahorro y alerta de descuento por exceso al 100 %.
3. **Explicación de la Leve Variación (~1,5 días):** La diferencia de 13,4 horas se debió a reforzar la precisión del corte día 28 en tarjetas y las reglas de cierre mensual. Está contemplada dentro de nuestro margen de seguridad (456 hs máximas), sin costo extra ni impacto en la fecha final.
4. **Próximo Punto de Control (Fin Semana 7 — Hito H3):** Entregaremos el control completo de Stock por Unidades (consumo táctil + ajuste rápido) y el Modo Supermercado con último precio de referencia conectado a pagos Contado/Crédito.