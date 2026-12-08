/**
 * PDF del recibo de pago, escrito a mano y sin dependencias.
 *
 * Un recibo es una sola hoja con texto y líneas: no justifica meter una
 * librería de PDF al servidor. Se usa Helvetica, una de las 14 fuentes que todo
 * visor trae, con codificación WinAnsi, que cubre acentos, ñ, «—» y «·».
 *
 * Todo lo que se pinta llega ya formateado (`dinero`, `fechaLarga`): este
 * archivo no decide cómo se escribe una fecha ni un importe.
 */

export interface DatosRecibo {
  consulta: string;
  especialidad: string;
  telefono: string;
  horario: string;
  folio: string;
  fecha: string;
  paciente: string;
  tratamiento: string | null;
  concepto: string;
  tipo: string;
  metodo: string;
  importe: string;
  nota: string;
}

const ANCHO = 595.28; // A4 en puntos
const ALTO = 841.89;
const MARGEN = 56;

/** Caracteres de WinAnsi fuera de Latin-1 que sí usamos. */
const WIN_ANSI_EXTRA: Record<string, number> = { '—': 0x97, '–': 0x96, '·': 0xb7, '•': 0x95 };

/** Bytes WinAnsi de una cadena; lo que no existe en la fuente se cambia por «?». */
function winAnsi(texto: string): number[] {
  const bytes: number[] = [];
  for (const car of texto.normalize('NFC')) {
    const code = car.codePointAt(0) ?? 63;
    if (car === '\n' || car === '\r' || car === '\t') bytes.push(32);
    else if (WIN_ANSI_EXTRA[car] !== undefined) bytes.push(WIN_ANSI_EXTRA[car]!);
    else if (code >= 32 && code <= 126) bytes.push(code);
    else if (code >= 160 && code <= 255) bytes.push(code);
    else bytes.push(63);
  }
  return bytes;
}

/** Cadena PDF literal con escapes para \, ( y ). */
function literal(texto: string): string {
  return winAnsi(texto)
    .map((b) => {
      if (b === 0x5c || b === 0x28 || b === 0x29) return '\\' + String.fromCharCode(b);
      if (b < 32 || b > 126) return '\\' + b.toString(8).padStart(3, '0');
      return String.fromCharCode(b);
    })
    .join('');
}

/**
 * Anchos de Helvetica (milésimas de em) para medir y alinear a la derecha o
 * partir líneas. Solo se necesitan aproximaciones buenas, no tipografía fina.
 */
const ANCHO_HELV: Record<string, number> = {
  ' ': 278, '!': 278, '"': 355, '#': 556, $: 556, '%': 889, '&': 667, "'": 191, '(': 333,
  ')': 333, '*': 389, '+': 584, ',': 278, '-': 333, '.': 278, '/': 278, ':': 278, ';': 278,
  '<': 584, '=': 584, '>': 584, '?': 556, '@': 1015, A: 667, B: 667, C: 722, D: 722, E: 667,
  F: 611, G: 778, H: 722, I: 278, J: 500, K: 667, L: 556, M: 833, N: 722, O: 778, P: 667,
  Q: 778, R: 722, S: 667, T: 611, U: 722, V: 667, W: 944, X: 667, Y: 667, Z: 611, '[': 278,
  ']': 278, _: 556, a: 556, b: 556, c: 500, d: 556, e: 556, f: 278, g: 556, h: 556, i: 222,
  j: 222, k: 500, l: 222, m: 833, n: 556, o: 556, p: 556, q: 556, r: 333, s: 500, t: 278,
  u: 556, v: 500, w: 722, x: 500, y: 500, z: 500,
};
const ANCHO_HELV_NEGRITA: Record<string, number> = {
  ...ANCHO_HELV,
  A: 722, B: 722, C: 722, D: 722, E: 667, F: 611, G: 778, H: 722, J: 556, K: 722, L: 611,
  M: 833, N: 722, O: 778, P: 667, R: 722, S: 667, T: 611, U: 722, V: 667, W: 944, a: 556,
  b: 611, c: 556, d: 611, e: 556, g: 611, h: 611, k: 556, n: 611, o: 611, p: 611, q: 611,
  s: 556, u: 611, v: 556, y: 556, z: 500, i: 278, j: 278, l: 278, m: 889, t: 333, r: 389,
  f: 333,
};

function medir(texto: string, tamano: number, negrita = false): number {
  const tabla = negrita ? ANCHO_HELV_NEGRITA : ANCHO_HELV;
  let total = 0;
  for (const car of texto.normalize('NFD').replace(/[̀-ͯ]/g, '')) {
    total += tabla[car] ?? 556;
  }
  return (total * tamano) / 1000;
}

/** Parte un texto en líneas que quepan en `ancho`. */
function envolver(texto: string, tamano: number, ancho: number): string[] {
  const lineas: string[] = [];
  let actual = '';
  for (const palabra of texto.split(/\s+/).filter(Boolean)) {
    const prueba = actual ? `${actual} ${palabra}` : palabra;
    if (actual && medir(prueba, tamano) > ancho) {
      lineas.push(actual);
      actual = palabra;
    } else {
      actual = prueba;
    }
  }
  if (actual) lineas.push(actual);
  return lineas.length ? lineas : [''];
}

type Color = [number, number, number];
const TINTA: Color = [0.15, 0.13, 0.11];
const SUAVE: Color = [0.42, 0.4, 0.37];
const TEAL: Color = [0.07, 0.4, 0.4];
const LINEA: Color = [0.86, 0.84, 0.8];
const FONDO: Color = [0.96, 0.95, 0.93];

class Lienzo {
  private ops: string[] = [];

  texto(
    t: string,
    x: number,
    y: number,
    tamano: number,
    opciones: { negrita?: boolean; color?: Color; derecha?: boolean } = {}
  ): void {
    const { negrita = false, color = TINTA, derecha = false } = opciones;
    const px = derecha ? x - medir(t, tamano, negrita) : x;
    this.ops.push(
      `BT /${negrita ? 'F2' : 'F1'} ${tamano} Tf ${color.join(' ')} rg ${px.toFixed(2)} ${y.toFixed(2)} Td (${literal(t)}) Tj ET`
    );
  }

  linea(x1: number, y: number, x2: number, color: Color = LINEA, grosor = 0.8): void {
    this.ops.push(`${color.join(' ')} RG ${grosor} w ${x1} ${y} m ${x2} ${y} l S`);
  }

  rect(x: number, y: number, w: number, h: number, color: Color): void {
    this.ops.push(`${color.join(' ')} rg ${x} ${y} ${w} ${h} re f`);
  }

  circulo(cx: number, cy: number, r: number, color: Color): void {
    const k = 0.5523 * r;
    this.ops.push(
      `${color.join(' ')} rg ${cx + r} ${cy} m ` +
        `${cx + r} ${cy + k} ${cx + k} ${cy + r} ${cx} ${cy + r} c ` +
        `${cx - k} ${cy + r} ${cx - r} ${cy + k} ${cx - r} ${cy} c ` +
        `${cx - r} ${cy - k} ${cx - k} ${cy - r} ${cx} ${cy - r} c ` +
        `${cx + k} ${cy - r} ${cx + r} ${cy - k} ${cx + r} ${cy} c f`
    );
  }

  contenido(): string {
    return this.ops.join('\n');
  }
}

/** Arma el PDF (una página A4) y devuelve sus bytes. */
export function generarReciboPdf(d: DatosRecibo): Uint8Array<ArrayBuffer> {
  const c = new Lienzo();
  const izq = MARGEN;
  const der = ANCHO - MARGEN;
  let y = ALTO - MARGEN;

  // Cabecera: monograma + consulta, contacto a la derecha.
  c.circulo(izq + 24, y - 22, 24, [0.85, 0.93, 0.92]);
  const iniciales = d.consulta
    .replace(/^Dra?\.\s*/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  c.texto(iniciales, izq + 24 - medir(iniciales, 18, true) / 2, y - 28, 18, {
    negrita: true,
    color: TEAL,
  });
  c.texto(d.consulta, izq + 62, y - 20, 17, { negrita: true });
  c.texto(d.especialidad.toUpperCase(), izq + 62, y - 36, 8, { color: SUAVE });
  c.texto(d.telefono, der, y - 18, 9, { derecha: true, color: SUAVE });
  envolver(d.horario, 8, 220).forEach((l, i) =>
    c.texto(l, der, y - 32 - i * 11, 8, { derecha: true, color: SUAVE })
  );
  y -= 66;
  c.linea(izq, y, der);

  // Título y metadatos.
  y -= 52;
  c.texto('Recibo de pago', izq, y, 28, { negrita: true });
  y -= 34;
  c.texto('FOLIO', izq, y, 8, { color: SUAVE });
  c.texto('FECHA DEL PAGO', izq + 250, y, 8, { color: SUAVE });
  y -= 15;
  c.texto(d.folio, izq, y, 12, { negrita: true });
  c.texto(d.fecha, izq + 250, y, 12, { negrita: true });

  // Paciente.
  y -= 22;
  const altoPaciente = d.tratamiento ? 56 : 56;
  c.rect(izq, y - altoPaciente, der - izq, altoPaciente, FONDO);
  c.texto('PACIENTE', izq + 14, y - 18, 8, { color: SUAVE });
  envolver(d.paciente, 13, 230)
    .slice(0, 1)
    .forEach((l) => c.texto(l, izq + 14, y - 38, 13, { negrita: true }));
  if (d.tratamiento) {
    c.texto('TRATAMIENTO', izq + 264, y - 18, 8, { color: SUAVE });
    envolver(d.tratamiento, 12, der - izq - 278)
      .slice(0, 1)
      .forEach((l) => c.texto(l, izq + 264, y - 38, 12, { negrita: true }));
  }
  y -= altoPaciente + 30;

  // Tabla de un renglón.
  const colTipo = izq + 230;
  const colMetodo = izq + 320;
  c.texto('CONCEPTO', izq, y, 8, { color: SUAVE });
  c.texto('TIPO', colTipo, y, 8, { color: SUAVE });
  c.texto('MÉTODO', colMetodo, y, 8, { color: SUAVE });
  c.texto('IMPORTE', der, y, 8, { color: SUAVE, derecha: true });
  y -= 8;
  c.linea(izq, y, der, TINTA, 1);
  y -= 22;
  const concepto = envolver(d.concepto, 11, colTipo - izq - 14);
  concepto.slice(0, 3).forEach((l, i) => c.texto(l, izq, y - i * 14, 11));
  c.texto(d.tipo, colTipo, y, 11);
  c.texto(d.metodo, colMetodo, y, 11);
  c.texto(d.importe, der, y, 11, { derecha: true, negrita: true });
  y -= Math.max(0, Math.min(concepto.length, 3) - 1) * 14 + 14;
  c.linea(izq, y, der);

  // Total.
  y -= 44;
  c.texto('Total recibido', izq, y, 12, { color: SUAVE });
  c.texto(d.importe, der, y - 2, 24, { negrita: true, color: TEAL, derecha: true });
  y -= 18;
  c.linea(izq, y, der, TINTA, 1);

  // Nota opcional.
  if (d.nota.trim()) {
    y -= 28;
    const lineas = envolver(`Nota: ${d.nota.trim()}`, 10, der - izq);
    lineas.slice(0, 6).forEach((l, i) => c.texto(l, izq, y - i * 14, 10, { color: SUAVE }));
    y -= Math.min(lineas.length, 6) * 14;
  }

  // Firma y aviso, siempre al pie de la hoja.
  const yFirma = MARGEN + 70;
  c.linea(izq, yFirma, izq + 200, TINTA, 0.8);
  c.texto(d.consulta, izq, yFirma - 14, 10, { negrita: true });
  c.texto(d.especialidad, izq, yFirma - 27, 9, { color: SUAVE });
  c.texto('Documento interno de control de pagos. No sustituye un comprobante fiscal.', izq, MARGEN, 8, {
    color: SUAVE,
  });

  return ensamblar(c.contenido(), `Recibo ${d.folio}`);
}

/** Serializa los objetos del PDF con su tabla de referencias cruzadas. */
function ensamblar(contenido: string, titulo: string): Uint8Array<ArrayBuffer> {
  const flujo = contenido;
  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ANCHO} ${ALTO}] ` +
      '/Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    `<< /Length ${flujo.length} >>\nstream\n${flujo}\nendstream`,
    `<< /Title (${literal(titulo)}) /Producer (CBPG) >>`,
  ];

  let salida = '%PDF-1.4\n';
  const posiciones: number[] = [];
  objetos.forEach((o, i) => {
    posiciones.push(salida.length);
    salida += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const inicioXref = salida.length;
  salida += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
  for (const p of posiciones) salida += `${String(p).padStart(10, '0')} 00000 n \n`;
  salida += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R /Info 7 0 R >>\nstartxref\n${inicioXref}\n%%EOF`;

  // El contenido es ASCII salvo escapes octales (ya escritos como texto): un
  // byte por carácter.
  const bytes = new Uint8Array(salida.length);
  for (let i = 0; i < salida.length; i++) bytes[i] = salida.charCodeAt(i) & 0xff;
  return bytes;
}
