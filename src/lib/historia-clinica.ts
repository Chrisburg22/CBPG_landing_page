/**
 * La historia clínica de ortodoncia, descrita como datos.
 *
 * Un solo esquema alimenta las tres cosas que necesitan conocer los campos: el
 * formulario de captura, la validación del POST y la hoja imprimible. Si cada
 * una tuviera su propia lista, añadir un campo obligaría a tocar tres sitios y
 * uno se olvidaría.
 *
 * Los catálogos usan terminología estándar de ortodoncia (Angle, Steiner,
 * Downs). Los que no salen del formato en Word de la doctora son PROPUESTA hasta
 * que ella los valide: por eso casi todas las listas llevan «Otro», para que
 * nunca se quede sin poder anotar algo que falte. Los valores de referencia de
 * las cefalometrías son orientativos y tampoco son un dato clínico de la
 * doctora.
 *
 * Todo se guarda como TEXTO legible (no como códigos): si un catálogo cambia, lo
 * ya capturado sigue diciendo lo que dijo.
 *
 * TODO LO QUE SE CAPTURA AQUÍ ES DATO DE SALUD: nunca a logs, URLs ni `set:html`.
 */
import type { DatosHistoria } from './supabase/tipos';

export const SI_NO = ['Sí', 'No'] as const;

/** Prefijo con el que se guarda lo escrito en «Otro»: `Otro: texto`. */
export const PREFIJO_OTRO = 'Otro: ';
/** Separador de las opciones marcadas en un campo de selección múltiple. */
export const SEPARADOR_MULTI = '; ';

interface Base {
  /** Clave dentro de `datos`. Estable: cambiarla deja huérfanas las respuestas guardadas. */
  id: string;
  etiqueta: string;
  /** Ocupa la fila entera en el formulario. */
  ancho?: boolean;
  /** Texto de ayuda bajo el campo. */
  ayuda?: string;
}

/** Listas que se alimentan de lo ya capturado en otros pacientes. */
export type ClaveSugerencia = 'remite' | 'colonia' | 'municipio';

export type Campo =
  | (Base & {
      tipo: 'texto';
      max?: number;
      sugerir?: ClaveSugerencia;
    })
  | (Base & { tipo: 'fecha' })
  | (Base & { tipo: 'area' })
  | (Base & { tipo: 'opciones'; opciones: readonly string[]; otro?: boolean })
  | (Base & { tipo: 'multi'; opciones: readonly string[]; otro?: boolean })
  | (Base & { tipo: 'numero'; unidad: string; min: number; max: number; paso: number })
  /** Se calcula desde otro campo y no se guarda. */
  | (Base & { tipo: 'edad'; desde: string });

export interface Seccion {
  id: string;
  titulo: string;
  campos: readonly Campo[];
}

const LADOS_CLASE = ['I', 'II', 'III', 'No establecida'] as const;
const MORDIDA = ['Anterior', 'Posterior', 'Bilateral', 'Unilateral derecha', 'Unilateral izquierda'] as const;
const LADO = ['Derecha', 'Izquierda'] as const;

/** Municipios de la zona metropolitana de Guadalajara: base de las sugerencias. */
export const MUNICIPIOS_BASE = [
  'Guadalajara',
  'Zapopan',
  'San Pedro Tlaquepaque',
  'Tonalá',
  'Tlajomulco de Zúñiga',
  'El Salto',
] as const;

const siNo = (id: string, etiqueta: string): Campo => ({
  id,
  etiqueta,
  tipo: 'opciones',
  opciones: SI_NO,
});

const lista = (
  id: string,
  etiqueta: string,
  opciones: readonly string[],
  extra: { otro?: boolean; ancho?: boolean; ayuda?: string } = {}
): Campo => ({ id, etiqueta, tipo: 'opciones', opciones, otro: extra.otro ?? true, ...extra });

const multi = (
  id: string,
  etiqueta: string,
  opciones: readonly string[],
  extra: { ayuda?: string } = {}
): Campo => ({ id, etiqueta, tipo: 'multi', opciones, otro: true, ancho: true, ...extra });

const medida = (
  id: string,
  etiqueta: string,
  unidad: string,
  min: number,
  max: number,
  paso: number,
  ayuda?: string
): Campo => ({ id, etiqueta, tipo: 'numero', unidad, min, max, paso, ...(ayuda ? { ayuda } : {}) });

/** Máximos de largo. Mantienen `datos` muy por debajo del tope de 64 KB de la base. */
export const MAX_TEXTO = 200;
export const MAX_AREA = 4000;
const MAX_OTRO = 100;

export const SECCIONES_HISTORIA: readonly Seccion[] = [
  {
    id: 'generales',
    titulo: 'Datos generales',
    campos: [
      { id: 'fecha_nacimiento', etiqueta: 'Fecha de nacimiento', tipo: 'fecha' },
      { id: 'edad', etiqueta: 'Edad', tipo: 'edad', desde: 'fecha_nacimiento', ayuda: 'Se calcula con la fecha de nacimiento.' },
      { id: 'sexo', etiqueta: 'Sexo', tipo: 'opciones', opciones: ['Femenino', 'Masculino'] },
      { id: 'direccion', etiqueta: 'Dirección', tipo: 'texto', ancho: true },
      { id: 'colonia', etiqueta: 'Colonia', tipo: 'texto', sugerir: 'colonia' },
      { id: 'municipio', etiqueta: 'Municipio', tipo: 'texto', sugerir: 'municipio' },
      lista(
        'grado_escolar',
        'Grado escolar',
        ['Preescolar', 'Primaria', 'Secundaria', 'Preparatoria', 'Licenciatura', 'Posgrado', 'Ninguno']
      ),
      { id: 'ocupacion', etiqueta: 'Ocupación', tipo: 'texto' },
      { id: 'tutor', etiqueta: 'Nombre del padre o tutor', tipo: 'texto', ancho: true },
      { id: 'remite', etiqueta: 'Dr. que lo remite', tipo: 'texto', sugerir: 'remite' },
      { id: 'remite_telefono', etiqueta: 'Teléfono del Dr. que lo remite', tipo: 'texto', max: 30 },
    ],
  },
  {
    id: 'motivo',
    titulo: 'Motivo de la consulta',
    campos: [
      { id: 'motivo', etiqueta: 'Motivo de la consulta', tipo: 'area', ancho: true },
      { id: 'desagrada', etiqueta: '¿Qué te desagrada de tus dientes?', tipo: 'area', ancho: true },
      siNo('afecta_personalidad', '¿Afecta en tu personalidad el mal acomodo de tus dientes?'),
      { id: 'afecta_cuanto', etiqueta: '¿Cuánto?', tipo: 'texto' },
    ],
  },
  {
    id: 'salud',
    titulo: 'Evaluación del estado de salud',
    campos: [
      siNo('enfermedad_actual', '¿Presenta alguna enfermedad actualmente?'),
      multi('enfermedad_cual', '¿Cuál?', [
        'Diabetes',
        'Asma',
        'Hipertensión',
        'Cardiopatía',
        'Epilepsia',
        'Alteraciones de tiroides',
      ]),
      lista('estado_salud', 'Estado de salud', ['Bueno', 'Regular', 'Delicado']),
      lista('alimentacion', 'Alimentación', ['Balanceada', 'Alta en azúcares', 'Irregular']),
      siNo('cirugia', '¿Ha sido intervenido quirúrgicamente en los últimos 5 años?'),
      { id: 'cirugia_de_que', etiqueta: '¿De qué?', tipo: 'texto' },
      siNo('alergia', '¿Presenta algún tipo de alergia?'),
      multi(
        'alergia_cual',
        'Mencionarla',
        ['Penicilina', 'Látex', 'Anestésicos', 'Antiinflamatorios', 'Níquel'],
        { ayuda: 'El látex y el níquel importan en ortodoncia.' }
      ),
      siNo('tratamiento_medico', '¿Está bajo algún tratamiento médico actualmente?'),
      { id: 'tratamiento_medico_de_que', etiqueta: '¿De qué?', tipo: 'texto' },
      { id: 'farmacos', etiqueta: '¿Actualmente toma algún fármaco?', tipo: 'texto', ancho: true },
      { id: 'medico_familiar', etiqueta: 'Nombre y número de su médico familiar', tipo: 'texto', ancho: true },
    ],
  },
  {
    id: 'odontologicos',
    titulo: 'Antecedentes odontológicos',
    campos: [
      lista(
        'dentista_ultima',
        'Última vez que acudió al dentista',
        ['Menos de 6 meses', '6 a 12 meses', 'Más de 1 año', 'Nunca'],
        { otro: false }
      ),
      { id: 'dentista_tratamiento', etiqueta: 'Tratamiento realizado', tipo: 'texto' },
      { id: 'dentista_nombre', etiqueta: 'Nombre de su odontólogo', tipo: 'texto', ancho: true },
    ],
  },
  {
    id: 'facial',
    titulo: 'Examen ortodóntico · Facial',
    campos: [
      lista('perfil', 'Tipo de perfil', ['Recto', 'Convexo', 'Cóncavo']),
      lista('nariz', 'Nariz', ['Pequeña', 'Mediana', 'Grande'], { otro: false }),
      lista('menton', 'Mentón', ['Plano', 'Normal', 'Pronunciado'], { otro: false }),
      siNo('asimetrias', 'Asimetrías'),
      lista('patron_facial', 'Patrón facial', ['Dólico', 'Meso', 'Braqui'], { otro: false }),
    ],
  },
  {
    id: 'blandos',
    titulo: 'Tejidos blandos',
    campos: [
      lista('labios', 'Labios', ['Delgados', 'Medianos', 'Gruesos'], { otro: false }),
      siNo('protrusion_labial', 'Protrusión labial'),
      siNo('habito_mentalis', 'Hábito mentalis'),
      lista('labios_reposo', 'Labios en reposo', ['Competentes', 'Incompetentes'], { otro: false }),
      siNo('eversion_labial', 'Eversión labial'),
    ],
  },
  {
    id: 'habitos',
    titulo: 'Evaluación fisiológica y hábitos',
    campos: [
      siNo('deglucion_atipica', 'Deglución atípica'),
      siNo('onicofagia', 'Onicofagia'),
      siNo('respirador_oral', 'Respirador oral'),
      siNo('succion_labial', 'Succión labial'),
      siNo('succion_digital', 'Succión digital'),
      lista('fonacion', 'Fonación', ['Normal', 'Sigmatismo (seseo)', 'Rotacismo']),
      lista('tono_muscular', 'Tono muscular', ['Normal', 'Hipertónico', 'Hipotónico']),
    ],
  },
  {
    id: 'sonrisa',
    titulo: 'Evaluación de la sonrisa',
    campos: [
      lista('tipo_sonrisa', 'Tipo de sonrisa', ['Amplia', 'Media', 'Estrecha']),
      lista('linea_sonrisa', 'Línea de sonrisa', ['Baja', 'Regular', 'Alta (gingival)']),
      medida('exposicion_superior', 'Exposición de dientes · superior', '%', 0, 100, 1),
      medida('exposicion_inferior', 'Exposición de dientes · inferior', '%', 0, 100, 1),
      siNo('corredores_bucales', 'Corredores bucales'),
      siNo('habito_lengua', 'Hábito de lengua'),
    ],
  },
  {
    id: 'dental',
    titulo: 'Dental',
    campos: [
      lista('forma_dientes', 'Forma de dientes', ['Cuadrados', 'Ovoides', 'Triangulares']),
      lista('tamano_dientes', 'Tamaño de dientes', ['Chicos', 'Medianos', 'Grandes'], { otro: false }),
      siNo('bruxismo', 'Bruxismo'),
      lista('salud_periodontal', 'Salud periodontal (encía)', [
        'Sana',
        'Gingivitis',
        'Recesión gingival',
        'Periodontitis',
      ]),
      lista('linea_media', 'Línea media dental', ['Norma', 'Desviada'], { otro: false }),
      lista('media_sup_lado', 'Desviada · superior hacia', LADO, { otro: false }),
      medida('media_sup_mm', 'Desviada · superior (mm)', 'mm', 0, 20, 0.5),
      lista('media_inf_lado', 'Desviada · inferior hacia', LADO, { otro: false }),
      medida('media_inf_mm', 'Desviada · inferior (mm)', 'mm', 0, 20, 0.5),
      lista('molar_derecha', 'Clase molar · derecha', LADOS_CLASE, { otro: false }),
      lista('molar_izquierda', 'Clase molar · izquierda', LADOS_CLASE, { otro: false }),
      lista('canina_derecha', 'Clase canina · derecha', LADOS_CLASE, { otro: false }),
      lista('canina_izquierda', 'Clase canina · izquierda', LADOS_CLASE, { otro: false }),
      medida('overjet_mm', 'Overjet (mm)', 'mm', -15, 25, 0.5),
      lista('overjet_clase', 'Overjet · clasificación', ['Normal', 'Aumentado', 'Borde a borde', 'Invertido'], {
        otro: false,
      }),
      medida('overbite_mm', 'Overbite (mm)', 'mm', -15, 25, 0.5),
      lista(
        'overbite_clase',
        'Overbite · clasificación',
        ['Normal', 'Aumentado', 'Disminuido', 'Borde a borde', 'Mordida abierta'],
        { otro: false }
      ),
      lista('arco_maxilar', 'Forma del arco · maxilar', ['Ovoide', 'Cuadrado', 'Triangular', 'Asimétrico']),
      lista('arco_mandibular', 'Forma del arco · mandibular', ['Ovoide', 'Cuadrado', 'Triangular', 'Asimétrico']),
      lista('apinamiento_arcada', 'Apiñamiento · arcada', ['Superior', 'Inferior', 'Ambas'], { otro: false }),
      lista('apinamiento_grado', 'Apiñamiento · grado', ['Sin apiñamiento', 'Leve', 'Moderado', 'Severo'], {
        otro: false,
      }),
      medida('apinamiento_mm', 'Apiñamiento (mm)', 'mm', 0, 30, 0.5),
      lista('paladar', 'Paladar', ['Profundo', 'Plano', 'Proporcional'], { otro: false }),
      lista('curva_spee', 'Curva de Spee', ['Plana', 'Normal', 'Acentuada', 'Invertida'], { otro: false }),
      medida('curva_spee_mm', 'Curva de Spee (mm)', 'mm', 0, 15, 0.5),
      lista('mordida_abierta', 'Mordida abierta', MORDIDA, { otro: false }),
      medida('mordida_abierta_mm', 'Mordida abierta (mm)', 'mm', 0, 20, 0.5),
      lista('mordida_cruzada', 'Mordida cruzada', MORDIDA, { otro: false }),
      medida('mordida_cruzada_mm', 'Mordida cruzada (mm)', 'mm', 0, 20, 0.5),
    ],
  },
  {
    id: 'cefalometria',
    titulo: 'Cefalometrías',
    campos: [
      medida('sna', 'SNA', '°', 40, 120, 0.1, 'Referencia orientativa (Steiner): 82°.'),
      medida('snb', 'SNB', '°', 40, 120, 0.1, 'Referencia orientativa (Steiner): 80°.'),
      medida('anb', 'ANB', '°', -20, 30, 0.1, 'Referencia orientativa (Steiner): 2°.'),
      medida('impa', 'IMPA', '°', 40, 140, 0.1, 'Referencia orientativa: 90°.'),
      medida('interincisal', 'Interincisal', '°', 60, 180, 0.1, 'Referencia orientativa (Downs): 131°.'),
      // Sin unidad confirmada por la doctora: se quedan como texto en vez de inventarla.
      { id: 'convexidad', etiqueta: 'Convexidad', tipo: 'texto', max: 30 },
      { id: 'profundidad_facial', etiqueta: 'Profundidad facial', tipo: 'texto', max: 30 },
      { id: 'profundidad_maxilar', etiqueta: 'Profundidad maxilar', tipo: 'texto', max: 30 },
      { id: 'is_enp_ena', etiqueta: 'IS ENP-ENA', tipo: 'texto', max: 30 },
    ],
  },
  {
    id: 'plan',
    titulo: 'Estudios, diagnóstico y plan',
    campos: [
      multi('estudios', 'Estudios y radiografías solicitadas', [
        'Panorámica',
        'Lateral de cráneo',
        'Posteroanterior',
        'Periapicales',
        'Fotografías intra y extraorales',
        'Modelos de estudio',
        'Escaneo intraoral',
        'Tomografía',
        'Análisis cefalométrico',
      ]),
      lista('clase_esqueletica', 'Clase esquelética', ['Clase I', 'Clase II', 'Clase III'], { otro: false }),
      multi('aparatologia', 'Aparatología propuesta', [
        'Brackets metálicos',
        'Brackets estéticos',
        'Autoligado',
        'Alineadores',
        'Aparatología removible / ortopedia',
        'Expansor',
        'Retenedores',
      ]),
      { id: 'diagnostico', etiqueta: 'Diagnóstico y plan de tratamiento', tipo: 'area', ancho: true },
    ],
  },
];

const TODOS: readonly Campo[] = SECCIONES_HISTORIA.flatMap((s) => s.campos);

/** Nombre del `<input>` de un campo en el formulario. */
export const nombreDeCampo = (id: string): string => `h_${id}`;
/** Nombre del cuadro donde se escribe el «Otro» de un campo. */
export const nombreDeOtro = (id: string): string => `h_${id}__otro`;

/** Fecha 'AAAA-MM-DD' real, no solo con la forma correcta. */
export function esFecha(valor: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const d = new Date(`${valor}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(valor);
}

/** El texto de «Otro» no puede traer el separador: rompería la lista al releerla. */
const limpiarOtro = (t: string): string =>
  t.replace(/;/g, ',').trim().slice(0, MAX_OTRO);

/**
 * Lee del formulario solo los campos del esquema.
 *
 * Todo lo demás se ignora: lo que llegue con otro nombre no entra a `datos`.
 * Las opciones se comprueban contra el catálogo, los números contra su rango y
 * las respuestas vacías no se guardan, así el JSON solo lleva lo que la doctora
 * sí llenó.
 */
export function leerDatosHistoria(form: FormData): DatosHistoria {
  const datos: DatosHistoria = {};
  for (const campo of TODOS) {
    const nombre = nombreDeCampo(campo.id);
    switch (campo.tipo) {
      case 'edad':
        break; // derivado: no se guarda
      case 'opciones': {
        const bruto = String(form.get(nombre) ?? '').trim();
        if (!bruto) break;
        if (campo.otro && bruto === 'Otro') {
          const otro = limpiarOtro(String(form.get(nombreDeOtro(campo.id)) ?? ''));
          datos[campo.id] = otro ? `${PREFIJO_OTRO}${otro}` : 'Otro';
        } else if ((campo.opciones as readonly string[]).includes(bruto)) {
          datos[campo.id] = bruto;
        }
        break;
      }
      case 'multi': {
        const marcadas = form
          .getAll(nombre)
          .map((v) => String(v).trim())
          .filter((v) => (campo.opciones as readonly string[]).includes(v));
        const otro = campo.otro ? limpiarOtro(String(form.get(nombreDeOtro(campo.id)) ?? '')) : '';
        const todas = [...new Set(marcadas)];
        if (otro) todas.push(`${PREFIJO_OTRO}${otro}`);
        if (todas.length) datos[campo.id] = todas.join(SEPARADOR_MULTI).slice(0, MAX_AREA);
        break;
      }
      case 'numero': {
        const bruto = String(form.get(nombre) ?? '').trim().replace(',', '.');
        if (!bruto) break;
        const n = Number(bruto);
        if (Number.isFinite(n) && n >= campo.min && n <= campo.max) datos[campo.id] = String(n);
        break;
      }
      case 'fecha': {
        const bruto = String(form.get(nombre) ?? '').trim();
        if (bruto && esFecha(bruto)) datos[campo.id] = bruto;
        break;
      }
      case 'area': {
        const bruto = String(form.get(nombre) ?? '').trim();
        if (bruto) datos[campo.id] = bruto.slice(0, MAX_AREA);
        break;
      }
      case 'texto': {
        const bruto = String(form.get(nombre) ?? '').trim();
        if (bruto) datos[campo.id] = bruto.slice(0, campo.max ?? MAX_TEXTO);
        break;
      }
    }
  }
  return datos;
}

/** Separa lo guardado de un `opciones` en «qué opción» y «qué se escribió en Otro». */
export function separarOpcion(valor: string): { seleccion: string; otro: string } {
  if (valor.startsWith(PREFIJO_OTRO)) return { seleccion: 'Otro', otro: valor.slice(PREFIJO_OTRO.length) };
  return { seleccion: valor, otro: '' };
}

/** Separa lo guardado de un `multi` en opciones marcadas y el texto de «Otro». */
export function separarMulti(valor: string): { marcadas: string[]; otro: string } {
  const marcadas: string[] = [];
  let otro = '';
  for (const parte of valor ? valor.split(SEPARADOR_MULTI) : []) {
    if (parte.startsWith(PREFIJO_OTRO)) otro = parte.slice(PREFIJO_OTRO.length);
    else if (parte) marcadas.push(parte);
  }
  return { marcadas, otro };
}

/** Edad en años (o meses si es menor de un año) a una fecha dada, 'AAAA-MM-DD'. */
export function calcularEdad(nacimiento: string, hoy: string): string {
  if (!esFecha(nacimiento) || !esFecha(hoy) || nacimiento > hoy) return '';
  const [a1, m1, d1] = nacimiento.split('-').map(Number) as [number, number, number];
  const [a2, m2, d2] = hoy.split('-').map(Number) as [number, number, number];
  let meses = (a2 - a1) * 12 + (m2 - m1);
  if (d2 < d1) meses -= 1;
  if (meses < 12) return `${meses} ${meses === 1 ? 'mes' : 'meses'}`;
  const anios = Math.floor(meses / 12);
  return `${anios} ${anios === 1 ? 'año' : 'años'}`;
}

/** Cómo se ve la respuesta de un campo en la hoja impresa. `''` si no hay. */
export function textoDeCampo(campo: Campo, datos: DatosHistoria, hoy: string): string {
  if (campo.tipo === 'edad') {
    const nac = datos[campo.desde];
    return typeof nac === 'string' ? calcularEdad(nac, hoy) : '';
  }
  const v = datos[campo.id];
  if (typeof v !== 'string' || !v) return '';
  if (campo.tipo === 'numero') return `${v} ${campo.unidad}`;
  return v;
}

/** Cuántos campos del esquema tienen respuesta. Para el resumen de la ficha. */
export function contarRespondidos(datos: DatosHistoria): number {
  return TODOS.filter((c) => {
    if (c.tipo === 'edad') return false;
    const v = datos[c.id];
    return typeof v === 'string' && v !== '';
  }).length;
}

export const TOTAL_CAMPOS = TODOS.filter((c) => c.tipo !== 'edad').length;

/**
 * Sugerencias para los campos abiertos: lo ya capturado en otros pacientes, de
 * más a menos usado, sobre una base fija (los municipios de la zona).
 */
export function armarSugerencias(historias: readonly DatosHistoria[]): Record<ClaveSugerencia, string[]> {
  const claves: ClaveSugerencia[] = ['remite', 'colonia', 'municipio'];
  const salida = { remite: [], colonia: [], municipio: [] } as Record<ClaveSugerencia, string[]>;
  for (const clave of claves) {
    const cuenta = new Map<string, number>();
    for (const d of historias) {
      const v = d[clave];
      if (typeof v === 'string' && v.trim()) cuenta.set(v.trim(), (cuenta.get(v.trim()) ?? 0) + 1);
    }
    const usados = [...cuenta.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t);
    const base = clave === 'municipio' ? MUNICIPIOS_BASE : [];
    salida[clave] = [...new Set([...usados, ...base])].slice(0, 40);
  }
  return salida;
}
