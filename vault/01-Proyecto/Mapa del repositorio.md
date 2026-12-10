---
tipo: generado
generado_por: scripts/vault/vault.py
hash: 340f9184cfca
actualizado: 2026-12-10
tags:
  - proyecto
  - generado
---

<!-- No editar a mano: pnpm boveda:generar -->

# Mapa del repositorio

Estructura y tamaño del código, generada desde el árbol de archivos.
Excluye `.git`, artefactos de build, dependencias y la propia bóveda.

- **257 archivos** en las carpetas del proyecto.
- Los números entre paréntesis son líneas, no KB.

## Raíz

| Carpeta | Archivos |
| --- | --- |
| `.opencode/` | 1 |
| `design/` | 54 |
| `docs/` | 21 |
| `e2e/` | 24 |
| `public/` | 11 |
| `scripts/` | 8 |
| `src/` | 127 |
| `supabase/` | 11 |

Archivos sueltos en la raíz:

`.env.example` (54) · `.gitignore` (29) · `.npmrc` (6) · `AGENTS.md` (114) · `astro.config.mjs` (67) · `opencode.json` (4) · `package.json` (48) · `playwright.config.ts` (98) · `playwright.demo.config.ts` (74) · `playwright.manual.config.ts` (68) · `playwright.movil.config.ts` (79) · `tsconfig.json` (13) · `vercel.json` (9)

## `src/`

| Carpeta | Archivos |
| --- | --- |
| `src/assets/` | 9 |
| `src/components/` | 30 |
| `src/config/` | 4 |
| `src/layouts/` | 3 |
| `src/lib/` | 31 |
| `src/pages/` | 36 |
| `src/scripts/` | 5 |
| `src/styles/` | 6 |
| `src/types/` | 1 |

## `src/lib/` — dominio

`admin.ts` (28) · `citas.ts` (223) · `cobranza.ts` (106) · `consultorios.ts` (221) · `contacto-directo.ts` (112) · `expediente.ts` (208) · `formato.ts` (145) · `historia-clinica.ts` (483) · `horario.ts` (109) · `metricas.ts` (199) · `ocupacion.ts` (113) · `pacientes.ts` (323) · `paginacion.ts` (71) · `pagos.ts` (332) · `panel.ts` (39) · `recibo-pdf.ts` (288) · `roles.ts` (64) · `seguimiento.ts` (147) · `solicitudes.ts` (176) · `tiempo.ts` (218) · `validate.ts` (73)

## `src/lib/supabase/` — clientes y tipos

`servicio.ts` (20) · `servidor.ts` (41) · `tipos.ts` (665)

## `src/lib/google/` — Calendar

`almacen.ts` (214) · `calendario.ts` (372) · `cripto.ts` (82) · `externos.ts` (129) · `lectura.ts` (68) · `plan.ts` (39) · `sincronizar.ts` (157)

## `src/components/` — landing

`About.astro` (71) · `CaseStudy.astro` (202) · `Contact.astro` (47) · `Footer.astro` (70) · `Hero.astro` (36) · `Nav.astro` (80) · `Process.astro` (26) · `Strip.astro` (17) · `Testimonials.astro` (32) · `Treatments.astro` (44)

## `src/components/admin/` — panel

`AvisoContactado.astro` (88) · `CampoConsultorio.astro` (77) · `CampoHistoria.astro` (135) · `CamposPaciente.astro` (93) · `CobroRapido.astro` (57) · `FirmaCanvas.astro` (107) · `Icono.astro` (51) · `NavPanel.astro` (111) · `Paginacion.astro` (85) · `Recibo.astro` (110) · `SelectorConsultorios.astro` (51)

## `scripts/`

`admin.mjs` (186) · `generar-iconos.mjs` (207) · `preparar-imagenes.mjs` (168) · `verificar-build.mjs` (157) · `videos-manual.mjs` (54)

## `scripts/vault/` — generador de esta bóveda

`vault.py` (961)

## `e2e/`

`acceso.spec.ts` (59) · `agenda.spec.ts` (249) · `apoyo.ts` (365) · `cobranza.spec.ts` (78) · `conversion.spec.ts` (181) · `demo.spec.ts` (78) · `expediente.spec.ts` (129) · `formulario.spec.ts` (102) · `global-setup.ts` (12) · `google.spec.ts` (446) · `navegacion.spec.ts` (82) · `pagos.spec.ts` (174) · `panel.spec.ts` (246) · `pwa.spec.ts` (152) · `roles.spec.ts` (146) · `seguridad.spec.ts` (126) · `tablero.spec.ts` (153)

## `docs/panel/`

`README.md` (57) · `acceso-y-roles.md` (56) · `agenda.md` (77) · `arquitectura.md` (79) · `google.md` (40) · `guia-doctora.md` (384) · `hallazgos.md` (51) · `inicio.md` (48) · `modelo-datos.md` (112) · `pacientes.md` (61) · `pagos.md` (55) · `prospectos.md` (70)

## `supabase/migrations/`

`0001_solicitudes_estado_terminado.sql` (22) · `0002_pacientes.sql` (79) · `0003_pacientes_sin_trigram.sql` (17) · `0004_planes_cuotas_pagos.sql` (155) · `0005_vistas_y_generar_cuotas.sql` (142) · `0006_roles.sql` (115) · `0007_agenda_y_seguimiento.sql` (246) · `0008_citas_tipo_extraoficial.sql` (27) · `0009_consultorios.sql` (80) · `0010_expediente_clinico.sql` (163)

## `public/`

`apple-touch-icon.png` · `favicon.svg` (10) · `og-image.jpg` · `panel-sin-conexion.html` (78) · `panel-sw.js` (199) · `panel.webmanifest` (23) · `robots.txt` (16)

Ver [[Arquitectura]] para saber qué hace cada carpeta y [[Rutas del panel]]
para las rutas.
