/**
 * Arranque de la biblioteca de componentes.
 *
 * Mejora los selectores y las fechas del documento. Los que están dentro de
 * una isla de React todavía sin hidratar (`astro-island[ssr]`) se esperan:
 * insertar nodos antes de hidratar rompería la hidratación.
 *
 * Opt-out: `data-ui="nativo"` en el control deja el del navegador.
 */
import { mejorarFecha } from './datepicker';
import { mejorarSelect } from './select';

function mejorar(raiz: ParentNode) {
  for (const sel of raiz.querySelectorAll<HTMLSelectElement>('select')) {
    if (sel.closest('astro-island[ssr]')) continue;
    mejorarSelect(sel);
  }
  for (const inp of raiz.querySelectorAll<HTMLInputElement>('input[type="date"], input[type="datetime-local"]')) {
    if (inp.closest('astro-island[ssr]')) continue;
    mejorarFecha(inp);
  }
}

function iniciar() {
  mejorar(document);
  // Cada isla se mejora cuando Astro le quita el atributo `ssr` (ya hidratada).
  for (const isla of document.querySelectorAll('astro-island[ssr]')) {
    const obs = new MutationObserver(() => {
      if (isla.hasAttribute('ssr')) return;
      obs.disconnect();
      // Un fotograma después: React termina de montar el primer render.
      requestAnimationFrame(() => mejorar(isla));
    });
    obs.observe(isla, { attributes: true, attributeFilter: ['ssr'] });
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar, { once: true });
else iniciar();

export { mejorar as mejorarUi };
