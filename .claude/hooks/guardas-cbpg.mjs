#!/usr/bin/env node
// Guardas del proyecto CBPG. Un solo script para tres eventos:
//   node guardas-cbpg.mjs pre    -> PreToolUse  (Write|Edit|MultiEdit): bloquea
//   node guardas-cbpg.mjs post   -> PostToolUse (Write|Edit|MultiEdit): avisa
//   node guardas-cbpg.mjs stop   -> Stop: recuerda qué verificación toca
// Las reglas salen de AGENTS.md. Si algo falla aquí, el hook nunca bloquea.
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { relative, resolve } from 'node:path';

const modo = process.argv[2];

let entrada = {};
try {
  entrada = JSON.parse(readFileSync(0, 'utf8') || '{}');
} catch {
  process.exit(0);
}

const raiz = process.env.CLAUDE_PROJECT_DIR || entrada.cwd || process.cwd();
const ruta = (p) => relative(raiz, resolve(raiz, p)).replaceAll('\\', '/');

const responder = (obj) => {
  process.stdout.write(JSON.stringify(obj));
  process.exit(0);
};

const NOTAS_GENERADAS = [
  'vault/00-Inicio/Indice completo.md',
  'vault/01-Proyecto/Mapa del repositorio.md',
  'vault/02-Panel/Rutas del panel.md',
  'vault/04-Datos/Tablas.md',
];

const esRutaDelPanel = (r) =>
  /^src\/pages\/(admin|api)\/.+\.(astro|ts)$/.test(r) && !/\/_/.test(r);

const contenidoNuevo = (ti) => {
  if (typeof ti.content === 'string') return ti.content; // Write
  if (typeof ti.new_string === 'string') return ti.new_string; // Edit
  if (Array.isArray(ti.edits)) return ti.edits.map((e) => e.new_string ?? '').join('\n'); // MultiEdit
  return '';
};

// ---------------------------------------------------------------- PreToolUse
if (modo === 'pre') {
  const ti = entrada.tool_input ?? {};
  if (!ti.file_path) process.exit(0);
  const r = ruta(ti.file_path);
  const nuevo = contenidoNuevo(ti);

  const negar = (motivo) =>
    responder({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: motivo,
      },
    });

  if (NOTAS_GENERADAS.includes(r)) {
    negar(`"${r}" es una nota generada desde el código; no se edita a mano. Cambia la fuente y corre \`pnpm boveda\`.`);
  }

  if (/(^|\/)\.env(\.|$)/.test(r) && !/\.example$/.test(r)) {
    negar(`"${r}" contiene secretos. Edítalo tú; no lo toco. Para documentar variables usa .env.example.`);
  }

  // La clave secreta bypasa RLS: solo desde /api/*.
  const tocaClaveSecreta = /SUPABASE_SECRET_KEY/.test(nuevo);
  if (tocaClaveSecreta && /^src\/(pages\/(?!api\/)|components\/)/.test(r)) {
    negar('SUPABASE_SECRET_KEY bypasa RLS y solo se usa desde src/pages/api/*. No va en páginas ni componentes.');
  }
  if (/PUBLIC_[A-Z_]*SECRET/.test(nuevo)) {
    negar('Una variable PUBLIC_ llega al navegador; nunca le pongas un secreto.');
  }

  // Ruta nueva de /admin o /api sin prerender = false: el panel quedaría público.
  if (
    typeof ti.content === 'string' &&
    esRutaDelPanel(r) &&
    !existsSync(resolve(raiz, r)) &&
    !/export\s+const\s+prerender\s*=\s*false/.test(ti.content)
  ) {
    negar(`Toda ruta de /admin y /api con sesión lleva \`export const prerender = false\`. Agrégalo a "${r}"; sin él, el middleware no corre y el panel queda público.`);
  }
  process.exit(0);
}

// --------------------------------------------------------------- PostToolUse
if (modo === 'post') {
  const ti = entrada.tool_input ?? {};
  if (!ti.file_path) process.exit(0);
  const r = ruta(ti.file_path);
  const nuevo = contenidoNuevo(ti);
  const avisos = [];

  if (esRutaDelPanel(r) && existsSync(resolve(raiz, r))) {
    const disco = readFileSync(resolve(raiz, r), 'utf8');
    if (!/export\s+const\s+prerender\s*=\s*false/.test(disco)) {
      avisos.push(`"${r}" no tiene \`export const prerender = false\`. Sin eso el panel puede quedar público. Corrige antes de seguir.`);
    }
  }

  if (r === 'public/panel-sw.js') {
    avisos.push('Cambiaste el service worker: sube `VERSION` en public/panel-sw.js en el mismo commit y confirma que el HTML del panel sigue sin cachearse. Verifica con `pnpm build && pnpm verify:build`.');
  }

  if (/^supabase\/migrations\/.+\.sql$/.test(r)) {
    avisos.push('Migración nueva: se aplica a mano sobre producción (no hay CLI ni base local). Aplícala, actualiza src/lib/supabase/tipos.ts a mano, corre `pnpm check` y después despliega. Ver supabase/migrations/README.md.');
  }

  if (r === 'src/lib/supabase/tipos.ts') {
    avisos.push('Editaste tipos.ts: debe reflejar el esquema real ya aplicado en Supabase. Corre `pnpm check` y `pnpm boveda` (la nota Tablas se regenera).');
  }

  if (/^src\/.+\.(ts|astro|tsx)$/.test(r) && r !== 'src/lib/tiempo.ts') {
    if (/\.slice\(\s*0\s*,\s*10\s*\)/.test(nuevo)) {
      avisos.push('`.slice(0, 10)` sobre un ISO da el día en UTC, no en Ciudad de México. Usa `diaEnMexico` de src/lib/tiempo.ts.');
    }
    if (/new Date\(\s*[`'"][^`'"]*\d{1,2}:\d{2}/.test(nuevo) || /new Date\(\s*`[^`]*T\$\{/.test(nuevo)) {
      avisos.push('`new Date()` sobre una hora de pared interpreta la zona del servidor. Usa `deMexicoAIso` / `aCampoLocal` de src/lib/tiempo.ts.');
    }
  }

  if (/set:html/.test(nuevo) && /solicitud|paciente|nota|mensaje/i.test(r + nuevo)) {
    avisos.push('`set:html` junto a datos de solicitudes/pacientes: `mensaje` y `notas` pueden traer datos de salud y texto no confiable. No los inyectes como HTML.');
  }

  if (/^src\/.+\.(ts|astro|tsx)$/.test(r) && /(console\.(log|info|warn|error)|print)\s*\([^)]*(mensaje|notas|\.email|telefono)/i.test(nuevo)) {
    avisos.push('Parece que se registra `mensaje`, `notas` o un dato de contacto en logs. Son datos sensibles: no van a logs, URLs ni ejemplos.');
  }

  if (avisos.length) {
    responder({
      hookSpecificOutput: {
        hookEventName: 'PostToolUse',
        additionalContext: avisos.map((a) => `⚠ CBPG: ${a}`).join('\n'),
      },
    });
  }
  process.exit(0);
}

// ---------------------------------------------------------------------- Stop
if (modo === 'stop') {
  if (entrada.stop_hook_active) process.exit(0);
  let cambios = [];
  try {
    cambios = execFileSync('git', ['status', '--porcelain'], { cwd: raiz, encoding: 'utf8' })
      .split('\n')
      .filter(Boolean)
      .map((l) => l.slice(3).replace(/^"|"$/g, '').split(' -> ').pop());
  } catch {
    process.exit(0);
  }
  if (!cambios.length) process.exit(0);

  const hay = (re) => cambios.some((c) => re.test(c));
  const pasos = [];
  if (hay(/^src\/pages\/(admin|api)\//) || hay(/^src\/middleware\.ts$/)) {
    pasos.push('`pnpm test` (incluye verify:build)');
  } else if (hay(/^public\/panel-sw\.js$/) || hay(/^public\/.*manifest/)) {
    pasos.push('`pnpm build && pnpm verify:build`');
  } else if (hay(/^src\/(components|config|pages|styles|layouts)\//)) {
    pasos.push('`pnpm check && pnpm build`');
  }
  if (hay(/^supabase\/migrations\//)) pasos.push('aplicar la migración al remoto + tipos.ts + `pnpm check`');
  if (hay(/^(src\/pages|src\/lib\/supabase|supabase\/migrations|src\/lib\/roles)/)) {
    pasos.push('`pnpm boveda` y entrada nueva en vault/08-Agentes/Bitacora de sesiones.md');
  }
  if (pasos.length) {
    responder({
      systemMessage: `CBPG · antes de cerrar: ${[...new Set(pasos)].join(' · ')}`,
    });
  }
  process.exit(0);
}

process.exit(0);
