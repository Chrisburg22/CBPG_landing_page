import { defineConfig, devices } from '@playwright/test';
import { config as cargarEnv } from 'dotenv';

// Las pruebas hablan con el Supabase real, así que necesitan el mismo .env que
// la aplicación. No hay proyecto de pruebas aparte: el plan free no da branching.
cargarEnv();

/**
 * Puerto propio y fijo. `astro dev` salta de puerto cuando el 4321 está ocupado,
 * y con varias sesiones de trabajo abiertas eso pasa a menudo: las pruebas
 * acabarían apuntando al servidor de otra rama.
 */
const PUERTO = 4329;
export const BASE_URL = `http://localhost:${PUERTO}`;

export default defineConfig({
  testDir: './e2e',
  // La demo y la auditoría móvil se corren aparte, con sus propios configs.
  testIgnore: ['demo.spec.ts', 'movil/**'],
  globalSetup: './e2e/global-setup.ts',
  // En serie a propósito: todas las pruebas comparten una base de datos real y
  // el listado del panel cuenta filas. En paralelo se pisarían.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  // Sin reintentos ni en CI: el rate limit de /api/contact es por IP y en
  // memoria, así que un reintento gastaría cuota y volvería a fallar por 429.
  // Un fallo aquí es un fallo, no ruido que se arregle repitiendo.
  retries: 0,
  reporter: process.env.CI ? 'list' : [['list']],
  // 45 y no 30 por cómo funciona `astro dev`: Vite compila cada ruta la primera
  // vez que se visita, así que la prueba que estrena una ruta paga la
  // compilación entera y las siguientes no. Con 30 s, estrenar dos rutas en la
  // misma prueba se salía del presupuesto y fallaba de forma intermitente según
  // el orden de ejecución — un fallo que no dice nada del producto.
  timeout: 45_000,
  expect: { timeout: 10_000 },

  use: {
    baseURL: BASE_URL,
    locale: 'es-MX',
    timezoneId: 'America/Mexico_City',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    /**
     * Vídeo de todas las corridas, no solo de las que fallan: un `✓` en la
     * terminal no dice si el panel se ve bien, y esto es lo que permite
     * revisarlo a ojo sin abrir el navegador a mano.
     *
     * Cuesta: cada spec deja un .webm en test-results/ y la corrida se alarga.
     * `PW_VIDEO=0 pnpm test:e2e` lo apaga cuando estorbe.
     */
    video:
      process.env.PW_VIDEO === '0'
        ? 'off'
        : { mode: 'on', size: { width: 1280, height: 800 } },
  },

  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],

  webServer: {
    // `--ignore-lock`: no toca el archivo de bloqueo de Astro, así que este
    // servidor de pruebas y el `astro dev` normal conviven, y un `astro dev
    // stop` en otra terminal no se lleva este por delante.
    command: `pnpm astro dev --port ${PUERTO} --ignore-lock`,
    env: {
      // Astro 7 detecta que corre bajo un agente de IA y demoniza el servidor
      // solo: el proceso en primer plano termina y Playwright cree que murió
      // ("Process from config.webServer exited early"), además de dejar
      // servidores huérfanos. Definir esta variable apaga esa autodetección y
      // deja el servidor en primer plano, que es lo que Playwright necesita
      // para poder pararlo al terminar.
      ASTRO_DEV_BACKGROUND: '0',
      // Tapa la barra de pestañas del panel en anchos de teléfono.
      ASTRO_DEV_TOOLBAR: '0',
      // Sin credenciales de Google, igual que en los configs de móvil y del
      // manual. La integración está conectada al calendario compartido real
      // de la doctora: con las credenciales puestas, cada cita «E2E» que crea
      // la suite se copiaría allí, y la limpieza solo borra la fila en
      // Supabase, no el evento en Google. Tampoco debe LEERLO: la agenda
      // pintaría eventos reales y las pruebas dependerían de su calendario.
      // El adaptador se prueba aparte, contra un fetch simulado
      // (`google.spec.ts`).
      GOOGLE_CLIENT_ID: '',
      GOOGLE_CLIENT_SECRET: '',
      GOOGLE_TOKEN_KEY: '',
    },
    url: BASE_URL,
    // Nunca reutilizar: el limitador por IP de /api/contact vive en memoria del
    // proceso y su ventana es de 10 minutos. Reutilizando el servidor, la cuota
    // gastada por una corrida hace fallar la siguiente. Un proceso nuevo por
    // corrida es lo que hace la suite determinista.
    reuseExistingServer: false,
    timeout: 60_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
