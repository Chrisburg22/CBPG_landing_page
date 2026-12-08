---
tipo: nota
area: panel
estado: verificado
actualizado: 2026-10-28
resumen: Fichas, plan de tratamiento, cuotas derivadas, pagos y recordatorios de cobro.
fuentes:
  - src/lib/pacientes.ts
  - src/lib/pagos.ts
  - src/lib/cobranza.ts
  - docs/panel/pacientes.md
  - docs/panel/pagos.md
tags:
  - panel
  - pacientes
  - cobranza
---

# Pacientes y cobranza

Todo esto es **solo doctora**: la interfaz lo esconde, `SOLO_DOCTORA` corta la
ruta y RLS devuelve cero filas a la recepcionista.

## Pacientes

- `pacientes` tiene `solicitud_id` único (null si el alta fue directa), nombre,
  teléfono, tratamiento, estado e inicio.
- Estados: `activo`, `retencion`, `alta`, `pausado`.
- Se puede convertir un prospecto o dar de alta directo en
  `/admin/pacientes/nuevo`.
- `pacientes.notas` puede contener datos de salud: no va a logs, URLs ni
  `set:html`.

## Plan y cuotas

Al guardar un plan se llama al RPC `crear_plan_con_cuotas` con:

- costo total, enganche, número de mensualidades, día de corte (1–28) e inicio.

El RPC genera las cuotas iguales; el estado de cada cuota **no se guarda**, se
deriva en `vista_cuotas`:

```text
pendiente → parcial (abono menor) → pagada (pagado ≥ monto)
     ↓           ↓
  vencida ← ─ ─ ┘   (vence_el < current_date)
```

- `vista_saldo_paciente` resume costo, pagado, saldo, cuotas vencidas y próxima
  fecha.
- `cuotas` no tiene `UPDATE` en los GRANT: se rehacen borrando el plan y
  creándolo de nuevo. `tipos.ts` refleja eso con `Update: Record<string, never>`.

## Pagos

- `pagos` puede ser `mensualidad`, `enganche` o `cargo_suelto`.
- `cuota_id` nulo = abono al plan, enganche o cargo suelto.
- Métodos: `efectivo`, `transferencia`, `tarjeta`. **No hay datos de tarjeta**:
  solo se registra el método.
- Un pago menor al monto deja la cuota en `parcial`.
- Los importes llegan de Postgres `numeric` como **string**; no los conviertas a
  `number` sin pasar por `dinero()` de `src/lib/formato.ts`.

## Cobro rápido de una mensualidad

- Botón **Marcar pagado** en cada mensualidad pendiente (ficha del paciente y
  «Por cobrar» de `/admin/pagos`). Abre `CobroRapido.astro`, un modal que solo
  pregunta el método (efectivo, transferencia o tarjeta).
- Envía `accion=pagar_cuota` con `cuota` y `metodo`. El importe **no viaja en el
  formulario**: `marcarCuotaPagada()` (`src/lib/pagos.ts`) lee `restante` de
  `vista_cuotas` y registra el pago de esa cifra. Si la cuota ya está pagada no
  escribe nada, así que un doble clic no duplica el pago.
- «Otro monto» sigue llevando a `/admin/pagos/nuevo?cuota=…` para abonos
  parciales.

## Orden y paginación en tablas con pacientes

- Las tablas con pacientes van **alfabéticas** (`compararNombres`, sin distinguir
  acentos ni mayúsculas) y **paginadas** en el servidor: `paginar()` y
  `Paginacion.astro` (`src/lib/paginacion.ts`).
- `/admin/pacientes`: 15 por página, parámetro `?p=`. El resumen de saldos y citas
  se pide solo de la página visible.
- `/admin/pagos`: «Por cobrar» (10, `?pc=`) y «Movimientos» (15, `?pm=`) paginan
  por separado; `?q=` busca por nombre de paciente en ambas.
- El tablero (`/admin`) conserva su cola corta por urgencia; no es una tabla.

## Recibos

- Cada pago tiene un recibo imprimible en `/admin/pagos/recibo/<id>`, solo para
  la doctora.
- **No hay columna `folio`**: `folioDePago()` lo deriva del `id` y de
  `pagado_el` (`R-AAAAMMDD-XXXXXXXXXXXX`). Es estable y no necesita migración.
- `obtenerPago()` trae el pago con nombre y tratamiento del paciente.
- La página usa `ReciboLayout` (sin navegación) y `src/styles/recibo.css`;
  `@media print` oculta la barra de acciones y ajusta a carta.
- Es un comprobante **interno**, no un CFDI. Al quitar el pago, su recibo deja
  de existir y la ruta responde 404.

## Recordatorios

El panel **no manda mensajes**. La doctora abre WhatsApp con `wa.me` y el panel
solo lleva la cuenta:

- `recordatorios_cobro` registra `whatsapp` o `llamada`, quién y cuándo.
- «Marcar enviado» apunta el recordatorio; «Registrar» abre el pago con la cuota
  elegida.
- `src/lib/cobranza.ts` arma el mensaje con nombre, número de mensualidad, monto
  y fecha.

## Archivos

| Quiero… | Archivo |
| --- | --- |
| Fichas y estados | `src/lib/pacientes.ts` |
| Planes, cuotas, pagos y saldos | `src/lib/pagos.ts` |
| Recordatorios y mensaje de cobro | `src/lib/cobranza.ts` |
| Pantallas | `src/pages/admin/pacientes/`, `src/pages/admin/pagos/` |
| Recibo imprimible | `src/pages/admin/pagos/recibo/[id].astro`, `src/components/admin/Recibo.astro` |
| Formato de dinero/fechas | `src/lib/formato.ts` |

Ver [[Modelo de datos]] y [[Tablas]].
