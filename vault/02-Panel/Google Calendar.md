---
tipo: nota
area: panel
estado: verificado
actualizado: 2026-12-10
resumen: Integración opcional con el calendario compartido de Google (escritura de citas y lectura de eventos), cifrado de tokens y estados de sincronización.
fuentes:
  - src/lib/google/
  - src/pages/admin/integracion/
  - docs/panel/google.md
tags:
  - panel
  - google
---

# Google Calendar

La agenda del panel es la **fuente de verdad** de las citas; Google es un espejo.
Si Google falla, la cita sigue guardada y se reintenta.

La doctora agenda en un **calendario de Google compartido**. Además de copiar ahí
las citas, el panel **lee** ese calendario para que lo apuntado directamente en
Google (comidas, congresos, días libres, citas tomadas por teléfono) también se
vea y nadie agende encima.

## Conectar

1. Doctora → Agenda → Google Calendar → **Conectar con Google**.
2. OAuth con `calendar.events` y `calendar.readonly`.
3. Se guardan `refresh_token` y `access_token` **cifrados** con
   `GOOGLE_TOKEN_KEY` en `integracion_google`.
4. Se elige un calendario donde la cuenta pueda escribir.

Sin `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` y `GOOGLE_TOKEN_KEY` la agenda
funciona igual: las citas quedan con `google_sync = 'desactivada'`.

## Estados

| `google_sync` | Significado |
| --- | --- |
| `desactivada` | No hay integración; no es un error |
| `pendiente` | Hay que crear/actualizar el evento |
| `sincronizada` | Evento al día |
| `error` | Google falló; se reintenta |

- Editar o cancelar una cita la vuelve a poner `pendiente`.
- Cancelar en el panel **borra** el evento de Google (según el plan de
  sincronización).
- Un `401/403` no se arregla reintentando: hay que reconectar.
- El botón «Google · N sin sincronizar» y «Reintentar ahora» recogen los errores.

## Qué se lee del calendario

`src/lib/google/lectura.ts` → `eventosDelCalendario(primerDia, ultimoDia)`.

- **Agenda** (`/admin/agenda`): los eventos ajenos al panel se pintan en la
  rejilla con estilo propio (borde gris, «Google Calendar») y abren el evento en
  Google. Los de todo el día van en un aviso encima de la rejilla. No cuentan
  como citas ni entran en los filtros.
- **Nueva cita**: el calendario está **siempre visible** (selector en línea,
  `data-ui="en-linea"`), no detrás de un campo que lo abre. Cada día lleva
  puntos (arcilla: citas del panel; gris: eventos de Google) y las horas que ya
  tienen algo salen rayadas. Debajo, «Agendado el …» lista lo del día elegido
  con hora, título y origen. La franja de ocupación raya los eventos de Google
  y el aviso de choque dice con qué choca.
- `GET /admin/agenda/ocupacion?dia=AAAA-MM-DD` da lo del día con hora, título
  y origen; `?mes=AAAA-MM` da cuántas citas y eventos hay cada día de las seis
  semanas que dibuja el calendario. Títulos sí (es lo que ya se ve en la
  agenda); notas, teléfonos y descripciones, nunca.
- Una cita del panel **no se cuenta dos veces**: los eventos que crea el panel
  llevan `extendedProperties.private.origen = 'cbpg-panel'`, y además se
  descartan los ids guardados en `citas.google_evento_id` (para eventos creados
  antes de la marca).
- Eventos marcados «Disponible» en Google se ven pero no ocupan la franja. Los
  privados se muestran como «Ocupado», sin título. La descripción ni se pide.
- La lectura va **en paralelo** con Supabase, con un límite de 4 s, y **nunca
  tumba la página**: si Google falla o tarda, la agenda sale con las citas del
  panel y un aviso. Un 401/403 se anota para pedir reconexión.
- No hacen falta permisos nuevos: `calendar.events` ya permite leer.

## Qué se copia

Tipo de cita, nombre, hora, duración y teléfono. **No** se copian las notas de la
agenda ni nada de pagos: el calendario lo ve todo el consultorio.

## Seguridad

- `integracion_google` tiene RLS activo, **cero políticas y ningún GRANT**. Solo
  se lee con la clave secreta desde el servidor; el cliente del panel no la
  alcanza.
- Si se cambia `GOOGLE_TOKEN_KEY`, los tokens guardados dejan de descifrarse y hay
  que volver a conectar.

## Pruebas

`e2e/google.spec.ts` prueba el adaptador contra un `fetch` simulado (crear,
actualizar, cancelar, error de Google, caída de red) y las conversiones de hora.
No necesita una cuenta de Google.

También prueba la lectura: parámetros de la petición, conversión de eventos
(con hora, todo el día, privados, «Disponible», del panel, cancelados),
paginación, y cómo se colocan en la franja y en la rejilla.

`playwright.config.ts`, `playwright.movil.config.ts` y
`playwright.manual.config.ts` **anulan** las credenciales de Google: la
integración apunta al calendario compartido real, y las citas `E2E` se copiarían
ahí (la limpieza solo borra la fila en Supabase). Antes de 2026-12-10 la suite
principal no las anulaba y dejó eventos de prueba en el calendario.

## Archivos

| Pieza | Archivo |
| --- | --- |
| OAuth y API de Calendar | `src/lib/google/calendario.ts` |
| Cifrado de tokens | `src/lib/google/cripto.ts` |
| Guardado/lectura de tokens | `src/lib/google/almacen.ts` |
| Evento y plan | `src/lib/google/plan.ts` |
| Sincronización y reintentos | `src/lib/google/sincronizar.ts` |
| Lectura del calendario | `src/lib/google/lectura.ts` |
| Eventos ajenos → agenda (puro) | `src/lib/google/externos.ts` |
| Ocupación de un día y resumen del mes (citas + Google) | `src/lib/ocupacion.ts` |
| Calendario en línea y marcas | `src/scripts/ui/datepicker.ts` (`data-ui="en-linea"`, `uiAnotar`, `ui:mes`) |
| Pantallas | `src/pages/admin/integracion/google.astro` y `google/` |
