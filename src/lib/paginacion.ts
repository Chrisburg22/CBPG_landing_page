/**
 * Orden alfabético y paginación para las tablas del panel que listan pacientes.
 *
 * Todo ocurre en el servidor y sin JavaScript: la página llega en el parámetro de
 * la URL (`?p=2`), así que un enlace a la página 3 se puede compartir y el botón
 * «atrás» del navegador funciona.
 */

const COLATOR = new Intl.Collator('es-MX', { sensitivity: 'base', numeric: true });

/**
 * Compara dos nombres como lo haría un directorio: sin distinguir mayúsculas ni
 * acentos («Álvaro» va con las A, no después de la Z) y con la ñ después de la n.
 * El orden de Postgres depende de la colación de la base y no es de fiar.
 */
export function compararNombres(a: string | null | undefined, b: string | null | undefined): number {
  return COLATOR.compare((a ?? '').trim(), (b ?? '').trim());
}

export interface Pagina<T> {
  filas: T[];
  /** Página mostrada, ya acotada a un valor válido (1 como mínimo). */
  pagina: number;
  totalPaginas: number;
  total: number;
  porPagina: number;
  /** Posición (1-based) de la primera y la última fila mostradas; 0 si no hay. */
  desde: number;
  hasta: number;
}

/** Lo que llega en `?p=`: un entero positivo, o 1 si es otra cosa. */
export function paginaDeUrl(valor: string | null): number {
  const n = Number.parseInt(valor ?? '', 10);
  return Number.isFinite(n) && n >= 1 ? n : 1;
}

/** Recorta `items` a una página. Si piden una que no existe, devuelve la última. */
export function paginar<T>(items: readonly T[], pedida: number, porPagina: number): Pagina<T> {
  const total = items.length;
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina));
  const pagina = Math.min(Math.max(1, pedida), totalPaginas);
  const inicio = (pagina - 1) * porPagina;
  const filas = items.slice(inicio, inicio + porPagina);
  return {
    filas,
    pagina,
    totalPaginas,
    total,
    porPagina,
    desde: filas.length ? inicio + 1 : 0,
    hasta: inicio + filas.length,
  };
}

/**
 * Los números de página que se dibujan: siempre la primera y la última, la
 * actual con una vecina a cada lado y `null` donde hay un hueco («…»).
 */
export function numerosDePagina(pagina: number, totalPaginas: number): (number | null)[] {
  const visibles = new Set<number>([1, totalPaginas, pagina - 1, pagina, pagina + 1]);
  const orden = [...visibles].filter((n) => n >= 1 && n <= totalPaginas).sort((a, b) => a - b);
  const resultado: (number | null)[] = [];
  let previo = 0;
  for (const n of orden) {
    if (n - previo > 1) resultado.push(null);
    resultado.push(n);
    previo = n;
  }
  return resultado;
}
