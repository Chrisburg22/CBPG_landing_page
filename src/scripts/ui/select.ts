/**
 * Selector propio.
 *
 * El `<select>` nativo se queda en el formulario (valor, envío, validación y
 * etiquetas siguen funcionando) pero invisible; encima va un botón que abre
 * una lista con la misma marca del resto de la app. Sin JavaScript, el
 * nativo se ve con su estilo de `ui.css`.
 *
 * Teclado: Enter/Espacio/Flechas abren; Flechas, Inicio, Fin y escribir la
 * primera letra mueven; Enter elige; Escape cierra y devuelve el foco.
 */
import { abrirPop, idUnico, normalizar, ICONO_FLECHA, ICONO_MARCA, type Pop } from './popover';

interface Item {
  valor: string;
  texto: string;
  deshabilitada: boolean;
  grupo: string;
}

function leerItems(sel: HTMLSelectElement): Item[] {
  const items: Item[] = [];
  for (const hijo of Array.from(sel.children)) {
    if (hijo instanceof HTMLOptGroupElement) {
      for (const o of Array.from(hijo.children) as HTMLOptionElement[]) {
        items.push({ valor: o.value, texto: o.textContent?.trim() ?? '', deshabilitada: o.disabled || hijo.disabled, grupo: hijo.label });
      }
    } else if (hijo instanceof HTMLOptionElement) {
      items.push({ valor: hijo.value, texto: hijo.textContent?.trim() ?? '', deshabilitada: hijo.disabled, grupo: '' });
    }
  }
  return items;
}

export function mejorarSelect(sel: HTMLSelectElement) {
  if (sel.dataset.uiListo || sel.multiple || sel.size > 1 || sel.dataset.ui === 'nativo') return;
  sel.dataset.uiListo = '1';

  const envoltura = document.createElement('div');
  envoltura.className = 'ui-picker';
  sel.before(envoltura);
  envoltura.append(sel);

  const etiqueta = sel.labels?.[0];
  if (etiqueta && !etiqueta.id) etiqueta.id = idUnico('ui-etq');
  const idValor = idUnico('ui-val');
  const idLista = idUnico('ui-lista');

  const trigger = document.createElement('button');
  trigger.type = 'button';
  // Variante «chip» (estado rápido de prospectos): el botón hereda las clases de color del select.
  const esChip = sel.dataset.uiChip !== undefined;
  trigger.className = esChip
    ? `ui-trigger ui-trigger--chip ${sel.className.replace('estado-rapido__select', '').trim()}`
    : 'ui-trigger';
  if (esChip) envoltura.classList.add('ui-picker--chip');
  trigger.setAttribute('role', 'combobox');
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-controls', idLista);
  if (etiqueta) trigger.setAttribute('aria-labelledby', `${etiqueta.id} ${idValor}`);
  else if (sel.getAttribute('aria-label')) trigger.setAttribute('aria-label', sel.getAttribute('aria-label')!);
  trigger.innerHTML = `<span class="ui-trigger__valor" id="${idValor}"></span>${ICONO_FLECHA}`;
  const valorEl = trigger.querySelector<HTMLElement>('.ui-trigger__valor')!;
  envoltura.append(trigger);

  sel.classList.add('ui-native');
  sel.tabIndex = -1;
  sel.setAttribute('aria-hidden', 'true');

  const pintar = () => {
    const opt = sel.selectedOptions[0];
    const vacio = !opt || opt.value === '';
    valorEl.textContent = opt?.textContent?.trim() || ' ';
    trigger.classList.toggle('es-vacio', vacio);
    if (esChip) {
      for (const c of Array.from(trigger.classList)) if (c.startsWith('chip--')) trigger.classList.remove(c);
      trigger.classList.add(`chip--${sel.value}`);
    }
    trigger.disabled = sel.disabled;
  };
  pintar();

  // Una etiqueta o el aviso de «campo obligatorio» enfocan el nativo: lo llevamos al botón.
  sel.addEventListener('focus', () => trigger.focus());
  sel.addEventListener('invalid', () => {
    trigger.setAttribute('aria-invalid', 'true');
    trigger.focus();
  });
  sel.addEventListener('change', () => {
    trigger.removeAttribute('aria-invalid');
    pintar();
  });
  sel.form?.addEventListener('reset', () => setTimeout(pintar));
  new MutationObserver(pintar).observe(sel, { attributes: true, attributeFilter: ['disabled'] });

  let pop: Pop | null = null;
  let cerradoEn = 0;

  const abrir = () => {
    if (trigger.disabled || pop) return;
    pintar();
    const items = leerItems(sel);
    const conBusqueda = items.filter((i) => i.valor !== '').length > 8 || sel.dataset.buscar !== undefined;

    const caja = document.createElement('div');
    caja.className = 'ui-lista-caja';
    let buscar: HTMLInputElement | null = null;
    if (conBusqueda) {
      const bc = document.createElement('div');
      bc.className = 'ui-buscar-caja';
      buscar = document.createElement('input');
      buscar.type = 'search';
      buscar.className = 'ui-buscar';
      buscar.placeholder = 'Buscar…';
      buscar.setAttribute('role', 'searchbox');
      buscar.setAttribute('aria-label', 'Buscar opción');
      buscar.autocomplete = 'off';
      bc.append(buscar);
      caja.append(bc);
    }
    const lista = document.createElement('ul');
    lista.className = 'ui-lista';
    lista.id = idLista;
    lista.setAttribute('role', 'listbox');
    lista.tabIndex = -1;
    if (etiqueta) lista.setAttribute('aria-labelledby', etiqueta.id);
    caja.append(lista);

    const nodos: { li: HTMLLIElement; item: Item; buscable: string }[] = [];
    let grupoActual = '';
    for (const item of items) {
      if (item.grupo && item.grupo !== grupoActual) {
        grupoActual = item.grupo;
        const g = document.createElement('li');
        g.className = 'ui-grupo';
        g.setAttribute('role', 'presentation');
        g.textContent = item.grupo;
        lista.append(g);
      }
      const li = document.createElement('li');
      li.className = 'ui-opcion';
      li.id = idUnico('ui-op');
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', String(item.valor === sel.value));
      if (item.deshabilitada) li.setAttribute('aria-disabled', 'true');
      li.innerHTML = `<span class="ui-opcion__texto"></span>${ICONO_MARCA}`;
      li.querySelector('.ui-opcion__texto')!.textContent = item.texto;
      lista.append(li);
      nodos.push({ li, item, buscable: normalizar(item.texto) });
    }
    const vacio = document.createElement('p');
    vacio.className = 'ui-vacio';
    vacio.textContent = 'Sin resultados';
    vacio.hidden = true;
    caja.append(vacio);

    const visibles = () => nodos.filter((n) => !n.li.hidden && !n.item.deshabilitada);
    let activa: (typeof nodos)[number] | null = null;
    const foco = buscar ?? lista;
    const activar = (n: (typeof nodos)[number] | null, desplazar = true) => {
      activa?.li.classList.remove('activa');
      activa = n;
      if (!n) {
        foco.removeAttribute('aria-activedescendant');
        return;
      }
      n.li.classList.add('activa');
      foco.setAttribute('aria-activedescendant', n.li.id);
      if (desplazar) n.li.scrollIntoView({ block: 'nearest' });
    };
    const elegir = (n: (typeof nodos)[number]) => {
      if (n.item.deshabilitada) return;
      const cambio = sel.value !== n.item.valor;
      sel.value = n.item.valor;
      if (cambio) {
        sel.dispatchEvent(new Event('input', { bubbles: true }));
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      }
      pintar();
      pop?.cerrar(true);
    };
    const mover = (delta: number | 'inicio' | 'fin') => {
      const v = visibles();
      if (!v.length) return;
      let i = activa ? v.indexOf(activa) : -1;
      if (delta === 'inicio') i = 0;
      else if (delta === 'fin') i = v.length - 1;
      else i = Math.min(v.length - 1, Math.max(0, i + delta));
      activar(v[i] ?? null);
    };

    let escrito = '';
    let temporizador = 0;
    foco.addEventListener('keydown', (e) => {
      const ev = e as KeyboardEvent;
      switch (ev.key) {
        case 'ArrowDown': ev.preventDefault(); mover(1); break;
        case 'ArrowUp': ev.preventDefault(); mover(-1); break;
        case 'Home': if (!buscar) { ev.preventDefault(); mover('inicio'); } break;
        case 'End': if (!buscar) { ev.preventDefault(); mover('fin'); } break;
        case 'Enter': ev.preventDefault(); if (activa) elegir(activa); break;
        case ' ':
          if (!buscar) { ev.preventDefault(); if (activa) elegir(activa); }
          break;
        case 'Tab': pop?.cerrar(false); break;
        default:
          if (!buscar && ev.key.length === 1 && !ev.ctrlKey && !ev.metaKey) {
            escrito += normalizar(ev.key);
            clearTimeout(temporizador);
            temporizador = window.setTimeout(() => (escrito = ''), 600);
            const hit = visibles().find((n) => n.buscable.startsWith(escrito));
            if (hit) activar(hit);
          }
      }
    });
    if (buscar) {
      buscar.addEventListener('input', () => {
        const q = normalizar(buscar!.value.trim());
        for (const n of nodos) n.li.hidden = q !== '' && !n.buscable.includes(q);
        for (const g of lista.querySelectorAll<HTMLElement>('.ui-grupo')) {
          let sig = g.nextElementSibling as HTMLElement | null;
          let alguno = false;
          while (sig && !sig.classList.contains('ui-grupo')) {
            if (!sig.hidden) alguno = true;
            sig = sig.nextElementSibling as HTMLElement | null;
          }
          g.hidden = !alguno;
        }
        vacio.hidden = visibles().length > 0 || nodos.some((n) => !n.li.hidden);
        activar(visibles()[0] ?? null);
      });
    }

    lista.addEventListener('pointerdown', (e) => e.preventDefault()); // el foco no sale de la lista
    lista.addEventListener('click', (e) => {
      const li = (e.target as HTMLElement).closest<HTMLLIElement>('.ui-opcion');
      const n = nodos.find((x) => x.li === li);
      if (n) elegir(n);
    });
    lista.addEventListener('pointermove', (e) => {
      if ((e as PointerEvent).pointerType !== 'mouse') return;
      const li = (e.target as HTMLElement).closest<HTMLLIElement>('.ui-opcion');
      const n = nodos.find((x) => x.li === li);
      if (n && !n.item.deshabilitada && n !== activa) activar(n, false);
    });

    pop = abrirPop({
      ancla: trigger,
      contenido: caja,
      titulo: etiqueta?.textContent?.replace('*', '').trim() ?? undefined,
      igualarAncho: true,
      alCerrar: () => {
        trigger.setAttribute('aria-expanded', 'false');
        pop = null;
        cerradoEn = performance.now();
      },
    });
    if (!pop) return;
    trigger.setAttribute('aria-expanded', 'true');
    const actual = nodos.find((n) => n.item.valor === sel.value && !n.item.deshabilitada);
    activar(actual ?? visibles()[0] ?? null);
    foco.focus({ preventScroll: true });
  };

  // Espacio en la lista elige al bajar la tecla y devuelve el foco al botón: el «keyup»
  // llegaría como un clic y lo reabriría.
  trigger.addEventListener('click', (e) => {
    if (e.detail === 0 && performance.now() - cerradoEn < 300) return;
    pop ? pop.cerrar(true) : abrir();
  });
  trigger.addEventListener('keydown', (e) => {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
      e.preventDefault();
      abrir();
    }
  });
}
