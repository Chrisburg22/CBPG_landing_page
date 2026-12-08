/**
 * Superficie flotante compartida por el selector y el calendario.
 *
 * En escritorio queda anclada al campo (se voltea hacia arriba si abajo no
 * cabe); en un teléfono se presenta como hoja inferior con fondo atenuado.
 * Solo hay una abierta a la vez, Escape la cierra y el foco vuelve al campo.
 */

export interface OpcionesPop {
  ancla: HTMLElement;
  contenido: HTMLElement;
  /** Rol ARIA de la superficie: 'listbox' no, porque la lista ya lo lleva; aquí suele ser 'dialog'. */
  rol?: string | undefined;
  etiqueta?: string | undefined;
  /** Título visible solo en la hoja móvil. */
  titulo?: string | undefined;
  /** Ancho mínimo igual al del campo (selector) o el que pida el contenido (calendario). */
  igualarAncho?: boolean;
  alCerrar?: () => void;
}

export interface Pop {
  el: HTMLElement;
  cerrar: (devolverFoco?: boolean) => void;
  reposicionar: () => void;
}

const esMovil = () => window.matchMedia('(max-width: 639px)').matches;
let abierta: Pop | null = null;

export function cerrarPop(devolverFoco = false) {
  abierta?.cerrar(devolverFoco);
}

export function abrirPop(o: OpcionesPop): Pop | null {
  // Un campo oculto (dentro de un <details> plegado, por ejemplo) no tiene dónde anclarse.
  if (o.ancla.getClientRects().length === 0) return null;
  cerrarPop();

  const el = document.createElement('div');
  el.className = 'ui-pop';
  if (o.rol) el.setAttribute('role', o.rol);
  if (o.rol === 'dialog') el.setAttribute('aria-modal', 'false');
  if (o.etiqueta) el.setAttribute('aria-label', o.etiqueta);

  if (o.titulo) {
    const t = document.createElement('p');
    t.className = 'ui-pop__titulo';
    t.textContent = o.titulo;
    el.append(t);
  }
  el.append(o.contenido);

  const movil = esMovil();
  let scrim: HTMLElement | null = null;
  let overflowPrevio = '';
  if (movil) {
    scrim = document.createElement('div');
    scrim.className = 'ui-scrim';
    document.body.append(scrim);
    overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  document.body.append(el);

  const reposicionar = () => {
    if (esMovil()) return; // la hoja inferior se fija por CSS
    const r = o.ancla.getBoundingClientRect();
    const margen = 8;
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    el.style.maxHeight = '';
    el.style.minWidth = o.igualarAncho ? `${Math.round(r.width)}px` : '';
    const ancho = el.offsetWidth;
    const alto = el.offsetHeight;
    const abajo = vh - r.bottom - margen;
    const arriba = r.top - margen;
    // Tres casos: cabe debajo, cabe encima, o ninguno de los dos. En el tercero,
    // si cabe en la ventana, se desliza lo justo (tapando el campo) para no
    // obligar a desplazarse dentro de la superficie.
    let hacia: 'abajo' | 'arriba' | 'ajustar' = 'abajo';
    if (alto > abajo) hacia = alto <= arriba || arriba > abajo ? 'arriba' : 'abajo';
    if (alto > Math.max(abajo, arriba) && alto + 2 * margen <= vh) hacia = 'ajustar';
    let top: number;
    if (hacia === 'ajustar') {
      top = Math.min(r.bottom + 4, vh - margen - alto);
    } else {
      const disponible = Math.max(180, hacia === 'abajo' ? abajo - 4 : arriba - 4);
      el.style.maxHeight = `${Math.round(disponible)}px`;
      const altoFinal = Math.min(alto, disponible);
      top = hacia === 'abajo' ? r.bottom + 4 : r.top - altoFinal - 4;
    }
    let left = r.left;
    if (left + ancho > vw - margen) left = vw - margen - ancho;
    el.style.left = `${Math.max(margen, Math.round(left))}px`;
    el.style.top = `${Math.max(margen, Math.round(top))}px`;
    el.classList.toggle('ui-pop--arriba', hacia === 'arriba');
  };

  let cerrada = false;
  const cerrar = (devolverFoco = true) => {
    if (cerrada) return;
    cerrada = true;
    document.removeEventListener('pointerdown', fuera, true);
    document.removeEventListener('keydown', tecla, true);
    window.removeEventListener('resize', reposicionar);
    window.removeEventListener('scroll', alScroll, true);
    el.remove();
    scrim?.remove();
    if (movil) document.body.style.overflow = overflowPrevio;
    if (abierta === pop) abierta = null;
    o.alCerrar?.();
    if (devolverFoco) o.ancla.focus({ preventScroll: true });
  };

  const fuera = (e: Event) => {
    const t = e.target as Node;
    if (el.contains(t) || o.ancla.contains(t)) return;
    cerrar(false);
  };
  const tecla = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      cerrar(true);
    }
  };
  const alScroll = (e: Event) => {
    if (el.contains(e.target as Node)) return;
    reposicionar();
  };

  const pop: Pop = { el, cerrar, reposicionar };
  abierta = pop;
  document.addEventListener('pointerdown', fuera, true);
  document.addEventListener('keydown', tecla, true);
  window.addEventListener('resize', reposicionar);
  window.addEventListener('scroll', alScroll, true);
  reposicionar();
  return pop;
}

/** Quita acentos y mayúsculas para buscar «Ortodoncia» escribiendo «ortodo». */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

let contador = 0;
export function idUnico(prefijo: string): string {
  contador += 1;
  return `${prefijo}-${contador}`;
}

export const ICONO_FLECHA =
  '<svg class="ui-trigger__icono ui-trigger__icono--flecha" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
export const ICONO_CALENDARIO =
  '<svg class="ui-trigger__icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
export const ICONO_MARCA =
  '<svg class="ui-opcion__marca" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
export const ICONO_IZQ =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg>';
export const ICONO_DER =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9.5 6 6 6-6 6"/></svg>';
