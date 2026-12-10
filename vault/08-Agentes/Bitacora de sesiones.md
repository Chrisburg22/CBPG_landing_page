---
tipo: bitacora
area: agentes
estado: verificado
actualizado: 2026-10-27
resumen: Una entrada por conversación, de la más reciente a la más antigua.
tags:
  - agentes
  - bitacora
---

# Bitacora de sesiones

Una entrada por conversación, de la más reciente a la más antigua. Sirve para
que la siguiente sesión sepa qué se decidió y qué quedó pendiente sin releer el
historial completo.

## Plantilla

```markdown
## AAAA-MM-DD — Objetivo en una línea

- **Objetivo**: qué se quería lograr.
- **Cambios**: archivos y comportamiento; enlaces a las notas tocadas.
- **Decisión**: lo que la siguiente sesión necesita saber y por qué.
- **Verificación**: comandos que pasaron y qué quedó sin probar.
- **Pendiente**: riesgos, datos que faltan, migraciones sin aplicar.
```

## 2026-12-10 — Calendario siempre visible en «Nueva cita», con lo agendado

- **Objetivo**: que en «Nueva cita» el calendario se vea directamente (no un
  campo que lo abre) y que muestre lo agendado, incluido el calendario
  compartido de Google.
- **Cambios**: modo `data-ui="en-linea"` en `src/scripts/ui/datepicker.ts`,
  con marcas por día y por hora (`uiAnotar`, eventos `ui:mes` y
  `ui:repintar`). `src/lib/ocupacion.ts` devuelve títulos y añade
  `resumenDelMes`; `GET /admin/agenda/ocupacion` acepta `?mes=`. En
  `nueva.astro`: calendario en línea, lista «Agendado el …» y aviso de choque
  con el nombre de lo que se cruza. Ver [[Google Calendar]].
- **Decisión**: los títulos sí viajan en la respuesta de ocupación (doctora y
  recepción ya los ven en la agenda); notas, teléfonos y descripciones no. La
  lista se pinta con `textContent`, nunca con HTML. Lo «Disponible» de Google
  se lista pero no ocupa.
- **Verificación**: `pnpm check`, `pnpm build`, `pnpm verify:build`,
  `google.spec.ts`/`roles.spec.ts`; capturas a 640 y 390 px con datos
  simulados (puntos, horas rayadas, lista y choque). E2E con Supabase sin
  correr: no había `.env`.
- **Pendiente**: `pnpm test` completo. Reprogramar (`/admin/agenda/[id]`)
  sigue con el selector emergente.

## 2026-12-10 — Leer el calendario compartido de Google en la agenda

- **Objetivo**: que la agenda del panel muestre lo que la doctora apunta en su
  calendario compartido de Google, no solo las citas creadas desde el panel.
- **Cambios**: `listarEventos` y marca `ORIGEN_PANEL` en
  `src/lib/google/calendario.ts`; `src/lib/google/externos.ts` (puro);
  `src/lib/google/lectura.ts`; `src/lib/ocupacion.ts`. La agenda pinta los
  eventos ajenos en la rejilla y los de todo el día en un aviso; la franja de
  «Nueva cita» y `GET /admin/agenda/ocupacion` los cuentan como ocupado.
  `playwright.config.ts` anula `GOOGLE_*`. Ver [[Google Calendar]].
- **Decisión**: Google se lee en paralelo con Supabase, con límite de 4 s, y un
  fallo nunca tumba la página. Las citas del panel se excluyen por marca de
  origen y por `google_evento_id`. Privados se muestran como «Ocupado».
- **Verificación**: `pnpm check`, `pnpm build`, `pnpm verify:build`;
  `google.spec.ts` y `roles.spec.ts` (30 pasan). Las e2e con Supabase no se
  corrieron: la sesión no tenía `.env`.
- **Pendiente**: correr `pnpm test` completo con `.env`. Borrar a mano del
  calendario los eventos «E2E» que dejaron corridas anteriores.

## 2026-12-10 — Merge de `main` y barra inferior con seis pestañas

- **Objetivo**: poner la rama al día con `main` (PR #17 salía con conflictos) y
  comprobar que lo nuevo no rompe el responsive.
- **Cambios**: merge de `origin/main` (módulo «Consultorio»). Los conflictos eran
  solo de la bóveda: `Bitacora de sesiones.md` (se conservaron ambas entradas) y
  `Mapa del repositorio.md` (generado: se tomó el de `main` y `pnpm boveda` lo
  regeneró). En `admin.css`, la barra inferior compacta ahora cubre hasta 479 px
  y por debajo de 340 px se desliza, porque la doctora ahora ve seis pestañas.
- **Verificación**: `pnpm check`, `pnpm build`, `pnpm verify:build`; sin
  recortes de etiqueta a 360, 390, 430 y 600 px.
- **Pendiente**: a 320 px «Consultorio» queda fuera de la vista hasta deslizar
  la barra; valorar acortar la etiqueta a «Consult.» o llevarla a un menú.

## 2026-12-09 — Skeletons y loaders

- **Objetivo**: que ninguna espera quede muda.
- **Cambios**: `ui.css` (`.spinner`, `.cargando`, `.skeleton*`, `.sr-only`, sin
  movimiento si se pide reducirlo), `admin.css` (barra `.carga-barra`, esqueleto
  de página, franja de ocupación en carga), `AdminLayout.astro` (script: barra al
  tocar un enlace del panel y esqueleto del contenido pasados ~200 ms),
  `BookingForm.tsx` (botón con `aria-busy`), `nueva.astro` (ocupación del día) y
  `recibo/[id].astro` (botón de compartir PDF).
- **Decisión**: el panel navega con páginas completas, no hay streaming; el
  esqueleto es genérico (título, tres tarjetas, filas) y solo anima
  `transform`/`opacity`. Los enlaces a PDF e impresión no lo disparan.
- **Verificación**: `pnpm check`; en el panel real la barra sale al instante, el
  esqueleto a ~200 ms y ambos se limpian al llegar la página.
- **Pendiente**: esqueletos específicos por pantalla; fotos de la landing aún
  sin marcador de carga animado.

## 2026-12-09 — Auditoría responsive de landing y panel

- **Objetivo**: que landing y panel se vean bien de 320 a 1920 px.
- **Cambios**: `global.css` (el botón `.nav__cta-movil` se veía en escritorio y
  empujaba «Agendar cita» fuera de pantalla; logo con área táctil de 44 px;
  subtítulo a 10.5 px), `landing.css` (etiquetas de 10 a 10.5 px), `admin.css`
  (menú «Origen» anclado a la izquierda en móvil, pestañas de 320 px sin
  cortar «Prospectos», chips de evolución y «Editar plan» con blanco táctil de
  44 px) y `recibo.css` (etiquetas de 10 a 11 px).
- **Decisión**: un `display: none` de una clase suelta pierde contra `.btn` de
  `ui.css`; los ocultos de la barra llevan `.nav__links` delante.
- **Verificación**: barrido con Playwright en 10 anchos sin scroll horizontal
  (landing, legales, 404, login); panel revisado con sesión real en 320/390/768/
  1024/1440 en inicio, agenda, prospectos, pacientes (ficha, plan, historia,
  evolución, consentimiento), pagos, recibo, consultorios y formularios nuevos.
  `pnpm check`, `pnpm build` y `pnpm verify:build` pasan.
- **Pendiente**: sin datos no se vieron el detalle de prospecto ni de cita; los
  checkboxes nativos de 13 px dependen de que su etiqueta sea el área táctil.

## 2026-12-08 — Módulo propio «Consultorio» en el panel

- **Objetivo**: separar los consultorios en una sección propia de la navegación, en vez de una pantalla escondida tras el enlace «Administrar» de Pacientes.
- **Cambios**: sección `consultorios` en `src/lib/panel.ts` y `NavPanel.astro` (solo doctora; icono nuevo). `/admin/consultorios` ahora es un tablero de tarjetas (pacientes, citas próximas y cobrado del mes por consultorio) más el alta; nueva ficha `/admin/consultorios/[id]` con pacientes, próximas citas, cobros del mes y ajustes (renombrar, cerrar/reabrir). Nuevos `resumenes()` y `obtener()` en `src/lib/consultorios.ts`, `proximasDelConsultorio()` en `citas.ts` y filtro `consultorioId` en `listarMovimientos`. Ver [[Prospectos y agenda]] y [[Pacientes y cobranza]].
- **Decisión**: sin migración; todo sale de `consultorio_id` en citas y pagos y de `paciente_consultorios`. Los totales se agregan en JS con tres consultas (límite 5000); si crece, pasar a una vista SQL. Citas y cobros anteriores a 0009 no tienen consultorio y no cuentan en ninguna tarjeta.
- **Verificación**: `pnpm check`, `pnpm build` y `pnpm verify:build` pasan. No se probó en navegador con sesión ni se corrieron E2E.
- **Pendiente**: revisar el diseño de las tarjetas con la doctora; asignar consultorio a lo histórico para que los totales reflejen todo.

## 2026-12-07 — Consultorios que no aparecían al registrar un pago

- **Objetivo**: que el selector de consultorio del pago ofrezca todos y no se pierda en silencio.
- **Causa**: `pagos/nuevo` pedía solo consultorios activos (Jalisco estaba cerrado) y, si la carga fallaba, el campo desaparecía sin aviso. Tras un error al guardar se recalculaba el consultorio y se perdían paciente, monto y método.
- **Cambios**: `CampoConsultorio.astro` (props `incluirCerrados`, `requerido`, `fallo`; grupo «Cerrados»), `pagos/nuevo.astro` (carga todos, exige consultorio si hay alguno, conserva lo enviado), `agenda/nueva.astro` (aviso si falla la carga). Ver [[Pacientes y cobranza]].
- **Decisión**: el pago exige consultorio solo si hay consultorios y la carga salió bien. Agenda sigue ofreciendo solo activos. «Marcar pagado» en `pagos/index` no se tocó: guarda el consultorio solo si el paciente tiene uno.
- **Verificación**: `pnpm check`, `pnpm build` y `pnpm verify:build` pasan. No se corrieron E2E ni se probó en navegador con sesión.
- **Pendiente**: 30 de 34 pagos y 6 de 7 pacientes siguen sin consultorio; asignarlos a mano. Probar con la doctora y con recepción.

## 2026-12-08 — Catálogos en la historia clínica

- **Objetivo**: cambiar los campos de texto libre de la historia clínica por catálogos, selección múltiple, números con unidad y sugerencias.
- **Cambios**: `src/lib/historia-clinica.ts` (tipos de campo `multi`, `numero` con rango, `edad` derivada y «Otro» en las listas; `armarSugerencias`), componente `CampoHistoria.astro`, `sugerenciasHistoria` en `expediente.ts`, `src/config/evolucion.ts` (frases rápidas de las notas de evolución), hoja impresa con `textoDeCampo`, estilos en `admin.css`, y `e2e/expediente.spec.ts` ampliada.
- **Decisión**: todo se guarda como texto legible (`Otro: …`, opciones separadas por `; `), no como códigos: si un catálogo cambia, lo capturado sigue diciendo lo mismo. La edad no se guarda, se calcula. Overjet, overbite, apiñamiento, curva de Spee y línea media pasan a catálogo + medida; las claves viejas `linea_media_desviada`, `apinamiento`, `overjet`, `overbite` y `curva_spee` ya no existen (no había historias reales). Convexidad, profundidad facial, profundidad maxilar e IS ENP-ENA siguen en texto porque la doctora no ha confirmado su unidad.
- **Verificación**: `pnpm check`, `pnpm build`, `pnpm verify:build` y `e2e/expediente.spec.ts` (4 pruebas) pasan. Los `<select>` y fechas los reemplaza `src/scripts/ui/*`: en pruebas hay que apuntarlos por `id`, `getByLabel` coincide con dos elementos.
- **Pendiente**: la doctora debe validar los catálogos y los valores de referencia de las cefalometrías (Steiner/Downs, orientativos). No se revisó la pantalla a mano.

## 2026-12-07 — Expediente clínico del paciente

- **Objetivo**: capturar por paciente la historia clínica, el consentimiento informado (con firma en pantalla), las indicaciones y las notas de evolución que la doctora llevaba en Word.
- **Cambios**: migración `0010_expediente_clinico.sql` (`historias_clinicas`, `consentimientos`, `notas_evolucion`, solo doctora, ON DELETE CASCADE); `src/lib/historia-clinica.ts` (esquema declarativo de los campos) y `src/lib/expediente.ts`; textos en `src/config/consentimiento.ts` e `indicaciones.ts`; `FirmaCanvas.astro`; páginas `pacientes/[id]/{historia,consentimiento,evolucion}` y `imprimir/[doc]`; sección «Expediente clínico» en la ficha; `e2e/expediente.spec.ts`.
- **Decisión**: la historia vive en un `jsonb` validado por el esquema (se lee y escribe entera). El consentimiento es evidencia: solo insert, guarda la `version_texto` firmada; si cambia la redacción, subir `VERSION_CONSENTIMIENTO`. Indicaciones son texto fijo, sin tabla. Los bloques repetidos del Word (facial, tejidos blandos, hábitos, sonrisa) se capturan una vez.
- **Verificación**: `pnpm check`, `pnpm build` y `pnpm verify:build` pasan. `e2e/expediente.spec.ts` NO se ha corrido: necesita la migración aplicada.
- **Pendiente**: aplicar `0010` a producción a mano; correr `pnpm test`; la doctora debe dictar el catálogo de tipo de sonrisa, línea de sonrisa y forma de dientes (hoy texto libre con una sugerencia); confirmar que «C.D.E.O.» + nombre en la firma es lo que quiere.


## 2026-12-07 — Biblioteca de componentes propia (botones, campos, selector, calendario)

- **Objetivo**: que todos los botones, inputs, selects y fechas sean piezas propias de la app, con un catálogo tipo Storybook.
- **Cambios**: `src/styles/ui.css` unifica botones y campos (se retiraron los duplicados de `global.css`, `admin.css` y `landing.css`); `src/components/ui/` (Button, Field, Input, Textarea, Select, DatePicker); `src/scripts/ui/` (selector y calendario propios sobre el control nativo); catálogo en `/admin/componentes`.
- **Decisión**: el control nativo sigue en el formulario y solo se oculta, así el valor viaja igual. `data-ui="nativo"` es el opt-out. Variante «app» por defecto en el panel y «editorial» en la landing (`.landing` / `.ui-line`). Las islas de React se mejoran tras hidratar.
- **Pendiente**: revisar en navegador pagos/nuevo, pacientes y el chip de prospectos con datos reales; migrar `.icbtn` y botones sueltos; si en dev aparece `_jsxDEV is not a function`, borrar `node_modules/.vite` y reiniciar.

## 2026-12-07 — Cobro rápido de mensualidades y tablas de pacientes alfabéticas y paginadas

- **Objetivo**: un botón para marcar rápido una mensualidad como pagada, y que
  toda tabla con pacientes salga ordenada alfabéticamente y con paginación.
- **Cambios**: `CobroRapido.astro` + `marcarCuotaPagada()` en `src/lib/pagos.ts`;
  botón en la ficha del paciente y en «Por cobrar»; `src/lib/paginacion.ts` y
  `Paginacion.astro`; `/admin/pacientes` y `/admin/pagos` ordenados y paginados;
  búsqueda `?q=` en Pagos. Ver [[Pacientes y cobranza]].
- **Decisión**: el importe del cobro rápido lo toma la base, no el formulario.
  El listado de pacientes ya no ordena por inicio sino por nombre. El tablero
  `/admin` se dejó como cola por urgencia. Las E2E de Pagos entran con `?q=` para
  no depender de la página en que caiga la fila de prueba.
- **Verificación**: `pnpm check`, `pnpm build` y `pnpm verify:build` pasan. No se
  corrieron las E2E (escriben en el Supabase real) ni se probó la interfaz con
  sesión.
- **Pendiente**: probar a mano el modal de cobro y la paginación con datos reales.

## 2026-12-07 — Recibo: compartir PDF y descargar o imprimir

- **Objetivo**: tras registrar un pago, ofrecer dos botones: compartir el recibo como PDF a otras apps y descargar o imprimir el PDF.
- **Cambios**: `src/pages/admin/pagos/recibo/[id]/pdf.ts` (GET, SSR, genera el PDF con la sesión de quien pregunta), `src/lib/recibo-pdf.ts` (escritor de PDF mínimo, Helvetica WinAnsi, sin dependencias), botones y script en `recibo/[id].astro`, estilos en `recibo.css`.
- **Decisión**: no se añadió `pdf-lib` (la instalación no se autorizó); el PDF se escribe a mano porque el recibo es una hoja de texto y líneas. «Compartir» usa Web Share API con archivo y, si el navegador no puede, descarga el PDF. «Descargar o imprimir» abre el PDF en pestaña nueva, cuyo visor trae ambas cosas.
- **Pendientes**: probar en un teléfono real (hoja de compartir) y correr `pnpm test` con `.env` enlazado; en este worktree no hay `.env`, solo pasaron `pnpm check` y el render del PDF.
## 2026-12-07 — Consultorios por paciente, cita y pago

- **Objetivo**: la doctora atiende en varios consultorios y un paciente puede ir a más de uno.
- **Cambios**: migración `0009_consultorios.sql` (tablas `consultorios` y `paciente_consultorios`; `citas.consultorio_id` y `pagos.consultorio_id`); `src/lib/consultorios.ts`; pantalla `/admin/consultorios` (solo doctora); selector múltiple en alta, conversión y edición de paciente; selector único en cita y pago; filtros en agenda y pacientes; el recibo muestra el consultorio. Nuevo estilo `bloque--extraoficial` en la agenda.
- **Decisión**: relación muchos a muchos paciente↔consultorio; cada cita y pago guardan UN consultorio. Los consultorios se desactivan, no se borran. `paciente_consultorios` solo la lee la doctora (como `pacientes`), así que recepción elige el consultorio a mano al agendar.
- **Pendiente**: `0009` ya está aplicada en el remoto. El evento de Google Calendar no incluye el consultorio todavía.

## 2026-12-07 — Ajustes pedidos por la doctora tras usar el panel

- **Objetivo**: aplicar cinco correcciones de uso real en iPad.
- **Cambios**: «Enganche» se muestra como «Adelanto» (solo etiqueta; el valor en BD sigue siendo `enganche`); el recibo ofrece «Enviar por WhatsApp» (`aWhatsappRecibo` en `contacto-directo.ts`) y deja «Imprimir» como secundario; nuevo tipo de cita `extraoficial` (migración `0008`); «Nombre de quien viene» pasa a «Nombre del paciente»; el sábado trabaja de 9 a 19 (`horario.ts`, `site.ts`).
- **Decisión**: el horario público de la landing también cambió a «Lun a Sáb · 9:00 – 19:00» para no contradecir la agenda; confirmar con la doctora.
- **Pendiente**: `0008_citas_tipo_extraoficial.sql` ya está aplicada en el remoto.

## 2026-12-07 — Modal de confirmación al registrar un pago

- **Objetivo**: que la doctora confirme los datos del cobro antes de registrarlo.
- **Cambios**: `src/pages/admin/pagos/nuevo.astro` (un `<dialog>` dentro del formulario con paciente, a qué corresponde, método, fecha, concepto, nota, saldo después y monto; script que intercepta el `submit`) y `src/styles/admin.css` (`.confirmar*`).
- **Decisión**: el servidor no cambia; el modal es solo capa de cliente y sin JavaScript el formulario se envía directo. Si el monto no es válido no se abre el modal y responde el servidor. Un flag `data-confirmado` evita duplicar el pago con doble clic.
- **Verificación**: `pnpm check`, `pnpm build` y `pnpm verify:build` pasaron. El flujo en navegador no se probó (requiere sesión de `/admin`).
- **Pendiente**: probar el modal a mano con una cuenta de la doctora, en móvil también.

## 2026-11-04 — Rediseño editorial de la landing y movimiento

- **Objetivo**: que la landing se sienta como un consultorio de autor y no como
  una plantilla, y que la foto de la doctora tenga presencia real.
- **Cambios**: `src/styles/landing.css` (nuevo) con toda la capa editorial,
  importada solo desde `src/pages/index.astro` y activada por `body.landing`
  (prop `bodyClass` en `Layout.astro`, que además carga Inter Tight). Tokens
  nuevos al final de `src/styles/tokens.css`. Componentes reescritos: `Nav`,
  `Hero`, `Strip`, `About`, `Treatments`, `CaseStudy`, `Process`, `Contact`,
  `FAQ`, `Footer`. Movimiento en `src/scripts/landing-scroll.ts` (nuevo):
  revelado de fotos con `clip-path`, acercamiento `[data-zoom]`, paralaje
  `[data-parallax]` y barra `.progreso`. Ver [[Landing y contenido]].
- **Decisión**: el hero queda **solo tipográfico**; se borra
  `src/assets/doctora-retrato.jpg` y su paso en `scripts/preparar-imagenes.mjs`.
  La foto de «Sobre la doctora» pasa a dominar la sección: montaje sobre papel,
  etiqueta de archivo y acercamiento ligado al scroll. Nada de librerías (ni
  GSAP ni Lenis): todo en `requestAnimationFrame`, y con
  `prefers-reduced-motion` no se mueve nada.
- **Verificación**: `pnpm check` (0 errores), `pnpm build` +
  `pnpm verify:build` (60 archivos, ningún `/admin` estático), sin desbordes en
  320/390/768/900/1024/1440, consola limpia, comparadores intactos. **Sin
  probar**: los e2e siguen sin correr por falta de `E2E_ADMIN_PASSWORD`.
- **Pendiente**: la doctora debe aprobar la cinta de tratamientos (sustituyó a
  la de certificaciones, que no eran verificables), los titulares en mayúsculas
  y el copy del caso clínico.

## 2026-10-28 — Guía de la doctora y recibo por pago

- **Objetivo**: que la doctora aprenda a usar la plataforma sin leer diez
  páginas por sección ni depender de alguien que se la explique, y que cada
  pago tenga un comprobante que pueda entregar.
- **Cambios**: `docs/panel/guia-doctora.md` (nuevo): qué es el panel y qué no
  hace, primer acceso, primer día, rutina diaria/semanal/mensual, diez tareas
  paso a paso, cómo leer el dinero, diez cuidados que evitan errores,
  solución de problemas, chuleta y glosario. `docs/panel/README.md` la enlaza
  como primera entrada. **Recibo**: `src/pages/admin/pagos/recibo/[id].astro`,
  `src/components/admin/Recibo.astro`, `src/layouts/ReciboLayout.astro` y
  `src/styles/recibo.css`; el pago redirige al recibo al guardarse y se enlaza
  desde Movimientos e Historial de pagos.
- **Decisión**: la guía se organiza por **trabajo de la doctora**, no por menú;
  no repite los diagramas ni los videos de las páginas por sección. Se
  verificaron los rótulos contra el código (el campo es **Mensualidades**, el
  aviso de WhatsApp solo sale con prospectos en **Nueva**, **Sin recordar**
  cuenta mensualidades vencidas, no pacientes). El recibo **no lleva migración**:
  el folio se deriva del `id` del pago y de su fecha (`R-AAAAMMDD-XXXXXXXXXXXX`),
  así que no bloquea el despliegue ni depende de una columna nueva. Es un
  comprobante **interno**, no un CFDI; el pie lo dice.
- **Verificación**: `pnpm check` (78 archivos, 0 errores), `pnpm build` y
  `pnpm verify:build` en verde. Recibo revisado con datos falsos a 900, 390 y
  320 px y en impresión a tamaño carta: se corrigió la tabla en móvil y el
  recorte del importe al imprimir. Falta verlo con datos reales de Supabase.
- **Pendiente**: los e2e siguen sin correr por falta de `E2E_ADMIN_PASSWORD` de
  una cuenta `doctora` en `ADMIN_EMAILS` y en `admins`. Si la doctora quiere
  folios consecutivos en vez de derivados del `id`, hará falta una migración
  con columna o tabla y volver a aplicar los recibos existentes.

## 2026-10-27 — Sistema visual y rediseño de landing y panel

- **Objetivo**: mejorar el diseño de toda la aplicación —landing y panel— con
  un sistema, no con ajustes pantalla por pantalla.
- **Cambios**: `src/styles/tokens.css` como única fuente de color, tipografía,
  espacio, radio, elevación, movimiento y capas; `global.css` y `admin.css`
  reescritos sobre esos tokens; `login.astro` con marca y copy de consultorio;
  `404.astro` con clases en vez de estilos en línea; se quitaron los estilos en
  línea de `Treatments`, `About`, `Contact`, `FAQ`, `BookingForm` y `Footer`.
- **Decisión**: la dirección es **papel clínico** —se conserva la paleta cálida
  y Newsreader/Hanken— porque el panel es a la vez CRM y expediente. No hay modo
  oscuro: sería un segundo producto y el panel es una herramienta de trabajo
  diurna; `color-scheme: light` evita que los controles nativos se pinten oscuros.
  Los `h2` de sección comparten `--text-h2` (32→54) y el `h1` baja su techo a
  72 px para cerrar en tres líneas a 1440. En móvil el héroe pone el mensaje y
  los CTA antes del retrato, y la tabla del panel se vuelve tarjetas con estado
  e importe en la columna derecha (antes compartían celda y se encimaban).
  Todo control táctil mide 44 px; `.seg` y `.estado-rapido` solo suben a 44 con
  `pointer: coarse` para no perder densidad en escritorio.
- **Verificación**: `pnpm check` (75 archivos, 0 errores), `pnpm build` y
  `pnpm verify:build` en verde. Revisión visual con Playwright a 1440×900,
  390×844 y 320 px, y banco estático del panel porque `.env` no tiene
  `E2E_ADMIN_PASSWORD`. Los e2e contra Supabase siguen sin correr.
- **Pendiente**: el aviso de privacidad vacío en `src/config/site.ts` bloquea
  publicar fotos de menores; falta una cuenta `doctora` en `.env` para los e2e.

## 2026-10-27 — Definición de producto del panel

- **Objetivo**: acordar qué es el panel para la doctora y qué se construye
  después, antes de seguir agregando funciones.
- **Decisiones**: es **las dos cosas** — CRM administrativo y expediente
  clínico. El consultorio comparte espacio: la renta es **1/3 de lo cobrado**
  del mes (2/3 para la doctora) y un corte cerrado **se puede reabrir** con
  motivo y versión. Hay **15 pacientes activos**, hay wifi (no hace falta
  captura sin conexión) y la facturación la lleva la contadora. Los menores
  llevan tutor y el consentimiento se firma por paciente o tutor.
- **Descartado**: recordatorios automáticos de cita (0–1 no-shows al mes),
  facturación/CFDI, atribución de producción por doctor, portal del paciente,
  captura offline.
- **Pendiente**: el aviso de privacidad sigue vacío en `src/config/site.ts` y
  ahora se van a guardar fotos de menores: hay que revisarlo antes de la
  primera subida. Los campos clínicos del expediente los valida la doctora, no
  el código.
- **Verificación**: no se tocó código; `pnpm boveda` en verde.

## 2026-10-27 — Bóveda, AGENTS.md y hooks de OpenCode

- **Objetivo**: que cada conversación lea un mapa del proyecto en vez de
  explorar el repo, y que la documentación se actualice sola al cerrar.
- **Cambios**: bóveda Obsidian en `vault/` (inicio, arquitectura, comandos,
  entorno, despliegue, panel, datos, recetas y agentes); `scripts/vault/vault.py`
  con `generar`, `verificar` y `brief`; scripts `boveda*` en `package.json`;
  `opencode.json` con la nota de inicio en `instructions`; plugin
  `.opencode/plugins/boveda-cbpg.ts`; `AGENTS.md` en la raíz.
- **Decisión**: las notas derivadas del código se generan y no se editan a mano;
  las decisiones y pendientes se escriben aquí. El plugin inyecta el mapa una vez
  por sesión y regenera al quedar inactiva, pero no sustituye la entrada de la
  bitácora. `session.idle` llega en ráfaga: sin espaciar las corridas, el
  generador competía con las ediciones.
- **Verificación**: `pnpm boveda`, `pnpm check` y `pnpm build` +
  `pnpm verify:build`. El generador probado contra una edición manual de una nota
  generada: `verificar` la marca y `generar` la restaura.
- **Pendiente**: completar los datos legales de `src/config/site.ts` (los pone la
  doctora) y revisar el texto del caso clínico antes de publicarlo.
