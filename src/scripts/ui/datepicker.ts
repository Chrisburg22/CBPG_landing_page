/**
 * Calendario propio para `<input type="date">` y `<input type="datetime-local">`.
 *
 * Igual que el selector: el input nativo sigue en el formulario con su valor
 * ('AAAA-MM-DD' o 'AAAA-MM-DDTHH:MM', que es lo que el servidor ya espera) y
 * encima va un botón que abre el calendario. Las fechas se calculan con
 * aritmética de calendario (UTC solo como regla de cálculo, sin convertir
 * ninguna hora de pared); «hoy» sale de `diaEnMexico`.
 *
 * Teclado en el mes: flechas ±1 día / ±1 semana, RePág/AvPág cambian de mes,
 * Inicio/Fin van al lunes y al domingo. La hora (solo en fecha y hora) se
 * elige con botones de hora y de minutos de 5 en 5.
 */
import { diaEnMexico } from '@/lib/tiempo';
import { abrirPop, idUnico, ICONO_CALENDARIO, ICONO_DER, ICONO_IZQ, type Pop } from './popover';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const DIAS_CORTOS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const CABECERA = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

const dos = (n: number) => String(n).padStart(2, '0');
const clave = (a: number, m: number, d: number) => `${a}-${dos(m)}-${dos(d)}`;
const diasDelMes = (a: number, m: number) => new Date(Date.UTC(a, m, 0)).getUTCDate();
const diaSemana = (a: number, m: number, d: number) => new Date(Date.UTC(a, m - 1, d)).getUTCDay();

interface Dia { a: number; m: number; d: number }
function partir(v: string): Dia | null {
  const r = /^(\d{4})-(\d{2})-(\d{2})/.exec(v);
  return r ? { a: Number(r[1]), m: Number(r[2]), d: Number(r[3]) } : null;
}
function desplazar(f: Dia, dias: number): Dia {
  const t = new Date(Date.UTC(f.a, f.m - 1, f.d + dias));
  return { a: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}
function mesMas(f: Dia, meses: number): Dia {
  const total = f.a * 12 + (f.m - 1) + meses;
  const a = Math.floor(total / 12);
  const m = (total % 12) + 1;
  return { a, m, d: Math.min(f.d, diasDelMes(a, m)) };
}
const hora12 = (h: number, min: number) => `${h % 12 || 12}:${dos(min)} ${h < 12 ? 'a. m.' : 'p. m.'}`;

function textoDia(f: Dia): string {
  return `${DIAS_CORTOS[diaSemana(f.a, f.m, f.d)]} ${f.d} ${MESES_CORTOS[f.m - 1]} ${f.a}`;
}

export function mejorarFecha(input: HTMLInputElement) {
  if (input.dataset.uiListo || input.dataset.ui === 'nativo') return;
  const conHora = input.type === 'datetime-local';
  if (!conHora && input.type !== 'date') return;
  input.dataset.uiListo = '1';

  const envoltura = document.createElement('div');
  envoltura.className = 'ui-picker';
  input.before(envoltura);
  envoltura.append(input);

  const etiqueta = input.labels?.[0];
  if (etiqueta && !etiqueta.id) etiqueta.id = idUnico('ui-etq');
  const idValor = idUnico('ui-val');
  const placeholder = input.dataset.placeholder || (conHora ? 'Elige fecha y hora' : 'Elige una fecha');

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'ui-trigger';
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.setAttribute('aria-expanded', 'false');
  if (etiqueta) trigger.setAttribute('aria-labelledby', `${etiqueta.id} ${idValor}`);
  trigger.innerHTML = `<span class="ui-trigger__valor" id="${idValor}"></span>${ICONO_CALENDARIO}`;
  const valorEl = trigger.querySelector<HTMLElement>('.ui-trigger__valor')!;
  envoltura.append(trigger);

  input.classList.add('ui-native');
  input.tabIndex = -1;
  input.setAttribute('aria-hidden', 'true');

  const leer = () => {
    const f = partir(input.value);
    let h: number | null = null;
    let min = 0;
    if (conHora) {
      const r = /T(\d{2}):(\d{2})/.exec(input.value);
      if (r) { h = Number(r[1]); min = Number(r[2]); }
    }
    return { f, h, min };
  };

  const pintar = () => {
    const { f, h, min } = leer();
    if (!f) valorEl.textContent = placeholder;
    else valorEl.textContent = conHora && h !== null ? `${textoDia(f)}, ${hora12(h, min)}` : textoDia(f);
    trigger.classList.toggle('es-vacio', !f);
    trigger.disabled = input.disabled;
  };
  pintar();

  input.addEventListener('focus', () => trigger.focus());
  input.addEventListener('invalid', () => {
    trigger.setAttribute('aria-invalid', 'true');
    trigger.focus();
  });
  input.addEventListener('change', () => {
    trigger.removeAttribute('aria-invalid');
    pintar();
  });
  input.form?.addEventListener('reset', () => setTimeout(pintar));
  new MutationObserver(pintar).observe(input, { attributes: true, attributeFilter: ['disabled', 'value'] });

  let pop: Pop | null = null;
  let cerradoEn = 0;

  const abrir = () => {
    if (trigger.disabled || pop) return;
    const hoy = partir(diaEnMexico(new Date()))!;
    const minD = input.min ? input.min.slice(0, 10) : '';
    const maxD = input.max ? input.max.slice(0, 10) : '';
    const fueraDeRango = (k: string) => (minD !== '' && k < minD) || (maxD !== '' && k > maxD);

    const actual = leer();
    let elegida: Dia | null = actual.f;
    let h = actual.h;
    let min = actual.min;
    let foco: Dia = elegida ?? hoy;
    let vista: 'dias' | 'meses' = 'dias';
    let anioMeses = foco.a;

    const horaMin = Number(input.dataset.horaMin ?? 7);
    const horaMax = Number(input.dataset.horaMax ?? 21);

    const raiz = document.createElement('div');
    raiz.className = conHora ? 'ui-cal ui-cal--hora' : 'ui-cal';
    raiz.innerHTML = `
      <div class="ui-cal__cabeza">
        <button type="button" class="ui-cal__mes" aria-live="polite"></button>
        <button type="button" class="ui-cal__nav" data-nav="-1">${ICONO_IZQ}</button>
        <button type="button" class="ui-cal__nav" data-nav="1">${ICONO_DER}</button>
      </div>
      <div class="ui-cal__cuerpo"></div>
      ${conHora ? '<div class="ui-hora"></div>' : ''}
      <div class="ui-cal__pie"></div>`;
    const btnMes = raiz.querySelector<HTMLButtonElement>('.ui-cal__mes')!;
    const btnAnt = raiz.querySelector<HTMLButtonElement>('[data-nav="-1"]')!;
    const btnSig = raiz.querySelector<HTMLButtonElement>('[data-nav="1"]')!;
    const cuerpo = raiz.querySelector<HTMLElement>('.ui-cal__cuerpo')!;
    const horaEl = raiz.querySelector<HTMLElement>('.ui-hora');
    const pie = raiz.querySelector<HTMLElement>('.ui-cal__pie')!;

    const aplicar = () => {
      if (!elegida) return;
      const base = clave(elegida.a, elegida.m, elegida.d);
      const valor = conHora ? `${base}T${dos(h ?? 9)}:${dos(min)}` : base;
      if (input.value !== valor) {
        input.value = valor;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
      pintar();
    };

    const pintarHora = () => {
      if (!horaEl) return;
      const horas: number[] = [];
      for (let x = horaMin; x <= horaMax; x++) horas.push(x);
      if (h !== null && !horas.includes(h)) horas.push(h), horas.sort((p, q) => p - q);
      const minutos = Array.from({ length: 12 }, (_, i) => i * 5);
      if (!minutos.includes(min)) minutos.push(min), minutos.sort((p, q) => p - q);
      horaEl.innerHTML = `
        <p class="ui-hora__titulo">Hora</p>
        <div class="ui-hora__horas" role="group" aria-label="Hora">
          ${horas.map((x) => `<button type="button" class="ui-h" data-h="${x}" aria-pressed="${x === h}">${x % 12 || 12} ${x < 12 ? 'a. m.' : 'p. m.'}</button>`).join('')}
        </div>
        <p class="ui-hora__titulo">Minutos</p>
        <div class="ui-hora__mins" role="group" aria-label="Minutos">
          ${minutos.map((x) => `<button type="button" class="ui-h" data-min="${x}" aria-pressed="${x === min && h !== null}">${dos(x)}</button>`).join('')}
        </div>`;
    };

    const pintarPie = () => {
      const requerido = input.required;
      pie.innerHTML = `
        ${!requerido && input.value ? '<button type="button" class="btn btn--enlace" data-acc="borrar">Borrar</button>' : '<span></span>'}
        <span style="display:inline-flex;gap:8px">
          <button type="button" class="btn btn--ghost btn--chico" data-acc="hoy">Hoy</button>
          ${conHora ? '<button type="button" class="btn btn--primary btn--chico" data-acc="listo">Listo</button>' : ''}
        </span>`;
    };

    const pintarCuerpo = (enfocar: boolean) => {
      if (vista === 'meses') {
        btnMes.textContent = String(anioMeses);
        btnMes.setAttribute('aria-label', 'Volver a los días');
        btnAnt.setAttribute('aria-label', 'Año anterior');
        btnSig.setAttribute('aria-label', 'Año siguiente');
        btnAnt.disabled = minD !== '' && `${anioMeses - 1}-12-31` < minD;
        btnSig.disabled = maxD !== '' && `${anioMeses + 1}-01-01` > maxD;
        cuerpo.innerHTML = `<div class="ui-cal__meses">${MESES.map((nombre, i) => {
          const m = i + 1;
          const k1 = clave(anioMeses, m, 1);
          const k2 = clave(anioMeses, m, diasDelMes(anioMeses, m));
          const bloqueado = (minD !== '' && k2 < minD) || (maxD !== '' && k1 > maxD);
          const esElegido = elegida?.a === anioMeses && elegida.m === m;
          return `<button type="button" class="ui-mes" data-m="${m}" aria-pressed="${esElegido}" ${bloqueado ? 'disabled' : ''}>${nombre.slice(0, 3)}</button>`;
        }).join('')}</div>`;
        if (enfocar) cuerpo.querySelector<HTMLElement>('.ui-mes:not([disabled])')?.focus();
        return;
      }

      btnMes.textContent = `${MESES[foco.m - 1]} ${foco.a}`;
      btnMes.setAttribute('aria-label', `${MESES[foco.m - 1]} ${foco.a}, cambiar mes o año`);
      btnAnt.setAttribute('aria-label', 'Mes anterior');
      btnSig.setAttribute('aria-label', 'Mes siguiente');
      const primero = clave(foco.a, foco.m, 1);
      const ultimo = clave(foco.a, foco.m, diasDelMes(foco.a, foco.m));
      btnAnt.disabled = minD !== '' && primero <= minD;
      btnSig.disabled = maxD !== '' && ultimo >= maxD;

      const desfase = (diaSemana(foco.a, foco.m, 1) + 6) % 7; // semana desde el lunes
      const inicio = desplazar({ a: foco.a, m: foco.m, d: 1 }, -desfase);
      const kHoy = clave(hoy.a, hoy.m, hoy.d);
      const kEleg = elegida ? clave(elegida.a, elegida.m, elegida.d) : '';
      const kFoco = clave(foco.a, foco.m, foco.d);
      let celdas = '';
      for (let i = 0; i < 42; i++) {
        const f = desplazar(inicio, i);
        const k = clave(f.a, f.m, f.d);
        const clases = ['ui-dia', f.m !== foco.m ? 'fuera' : '', k === kHoy ? 'hoy' : ''].filter(Boolean).join(' ');
        celdas += `<button type="button" class="${clases}" data-d="${k}" tabindex="${k === kFoco ? 0 : -1}" aria-pressed="${k === kEleg}" ${k === kHoy ? 'aria-current="date"' : ''} ${fueraDeRango(k) ? 'disabled' : ''} aria-label="${DIAS[diaSemana(f.a, f.m, f.d)]} ${f.d} de ${MESES[f.m - 1]} de ${f.a}">${f.d}</button>`;
      }
      cuerpo.innerHTML = `
        <div class="ui-cal__dias" aria-hidden="true">${CABECERA.map((c) => `<span class="ui-cal__dia-nombre">${c}</span>`).join('')}</div>
        <div class="ui-cal__rejilla">${celdas}</div>`;
      if (enfocar) cuerpo.querySelector<HTMLElement>(`[data-d="${kFoco}"]`)?.focus({ preventScroll: true });
    };

    const pintarTodo = (enfocar = false) => {
      pintarCuerpo(enfocar);
      pintarHora();
      pintarPie();
    };

    btnMes.addEventListener('click', () => {
      vista = vista === 'dias' ? 'meses' : 'dias';
      anioMeses = foco.a;
      pintarCuerpo(true);
    });
    raiz.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      const nav = t.closest<HTMLElement>('[data-nav]');
      if (nav) {
        const paso = Number(nav.dataset.nav);
        if (vista === 'meses') anioMeses += paso;
        else foco = mesMas(foco, paso);
        pintarCuerpo(false);
        return;
      }
      const mes = t.closest<HTMLElement>('[data-m]');
      if (mes) {
        foco = { a: anioMeses, m: Number(mes.dataset.m), d: Math.min(foco.d, diasDelMes(anioMeses, Number(mes.dataset.m))) };
        vista = 'dias';
        pintarCuerpo(true);
        return;
      }
      const dia = t.closest<HTMLElement>('[data-d]');
      if (dia && !(dia as HTMLButtonElement).disabled) {
        elegida = partir(dia.dataset.d!)!;
        foco = elegida;
        if (conHora && h === null) h = Math.min(Math.max(9, horaMin), horaMax);
        aplicar();
        if (conHora) pintarTodo(true);
        else pop?.cerrar(true);
        return;
      }
      const hh = t.closest<HTMLElement>('[data-h]');
      if (hh) {
        h = Number(hh.dataset.h);
        if (!elegida) { elegida = foco; }
        aplicar();
        pintarTodo();
        return;
      }
      const mm = t.closest<HTMLElement>('[data-min]');
      if (mm) {
        min = Number(mm.dataset.min);
        if (!elegida) { elegida = foco; }
        if (h === null) h = Math.min(Math.max(9, horaMin), horaMax);
        aplicar();
        pintarTodo();
        return;
      }
      const acc = t.closest<HTMLElement>('[data-acc]')?.dataset.acc;
      if (acc === 'borrar') {
        input.value = '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        pintar();
        pop?.cerrar(true);
      } else if (acc === 'hoy') {
        const k = clave(hoy.a, hoy.m, hoy.d);
        if (fueraDeRango(k)) return;
        elegida = hoy;
        foco = hoy;
        vista = 'dias';
        if (conHora && h === null) h = Math.min(Math.max(9, horaMin), horaMax);
        aplicar();
        if (conHora) pintarTodo(true);
        else pop?.cerrar(true);
      } else if (acc === 'listo') {
        pop?.cerrar(true);
      }
    });

    raiz.addEventListener('keydown', (e) => {
      if (vista !== 'dias' || !(e.target as HTMLElement).matches('.ui-dia')) return;
      const paso: Record<string, () => Dia> = {
        ArrowLeft: () => desplazar(foco, -1),
        ArrowRight: () => desplazar(foco, 1),
        ArrowUp: () => desplazar(foco, -7),
        ArrowDown: () => desplazar(foco, 7),
        PageUp: () => mesMas(foco, e.shiftKey ? -12 : -1),
        PageDown: () => mesMas(foco, e.shiftKey ? 12 : 1),
        Home: () => desplazar(foco, -((diaSemana(foco.a, foco.m, foco.d) + 6) % 7)),
        End: () => desplazar(foco, 6 - ((diaSemana(foco.a, foco.m, foco.d) + 6) % 7)),
      };
      const fn = paso[e.key];
      if (!fn) return;
      e.preventDefault();
      foco = fn();
      pintarCuerpo(true);
    });

    pintarTodo();
    pop = abrirPop({
      ancla: trigger,
      contenido: raiz,
      rol: 'dialog',
      etiqueta: etiqueta?.textContent?.replace('*', '').trim() || (conHora ? 'Elegir fecha y hora' : 'Elegir fecha'),
      titulo: etiqueta?.textContent?.replace('*', '').trim() || undefined,
      alCerrar: () => {
        trigger.setAttribute('aria-expanded', 'false');
        pop = null;
        cerradoEn = performance.now();
      },
    });
    if (!pop) return;
    trigger.setAttribute('aria-expanded', 'true');
    pintarCuerpo(true);
  };

  // Un clic fantasma (Espacio al elegir devuelve el foco al botón) no debe reabrirlo.
  trigger.addEventListener('click', (e) => {
    if (e.detail === 0 && performance.now() - cerradoEn < 300) return;
    pop ? pop.cerrar(true) : abrir();
  });
}
