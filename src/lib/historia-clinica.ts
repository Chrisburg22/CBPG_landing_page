/**
 * La historia clínica de ortodoncia, descrita como datos.
 *
 * Un solo esquema alimenta las tres cosas que necesitan conocer los campos: el
 * formulario de captura, la validación del POST y la hoja imprimible. Si cada
 * una tuviera su propia lista, añadir un campo obligaría a tocar tres sitios y
 * uno se olvidaría.
 *
 * Los textos y las opciones salen del formato en Word de la doctora. Donde el
 * Word solo mostraba UNA opción (tipo de sonrisa «Amplia», línea de sonrisa
 * «Regular», forma de dientes «Cuadrados») el catálogo completo no se conoce, y
 * inventarlo sería inventar datos clínicos: esos campos son de texto libre con
 * esa opción como sugerencia, a la espera de que la doctora dicte el catálogo.
 *
 * TODO LO QUE SE CAPTURA AQUÍ ES DATO DE SALUD: nunca a logs, URLs ni `set:html`.
 */
import type { DatosHistoria } from './supabase/tipos';

export const SI_NO = ['Sí', 'No'] as const;

interface Base {
  /** Clave dentro de `datos`. Estable: cambiarla deja huérfanas las respuestas guardadas. */
  id: string;
  etiqueta: string;
  /** Ocupa la fila entera en el formulario. */
  ancho?: boolean;
}

export type Campo =
  | (Base & { tipo: 'texto'; max?: number; sugerencias?: readonly string[] })
  | (Base & { tipo: 'fecha' })
  | (Base & { tipo: 'area' })
  | (Base & { tipo: 'opciones'; opciones: readonly string[] });

export interface Seccion {
  id: string;
  titulo: string;
  campos: readonly Campo[];
}

const LADOS_CLASE = ['I', 'II', 'III', 'No establecida'] as const;
const MORDIDA = ['Anterior', 'Posterior', 'Bilateral', 'Unilateral derecha', 'Unilateral izquierda'] as const;

const siNo = (id: string, etiqueta: string): Campo => ({
  id,
  etiqueta,
  tipo: 'opciones',
  opciones: SI_NO,
});

/** Máximos de largo. Mantienen `datos` muy por debajo del tope de 64 KB de la base. */
export const MAX_TEXTO = 200;
export const MAX_AREA = 4000;

export const SECCIONES_HISTORIA: readonly Seccion[] = [
  {
    id: 'generales',
    titulo: 'Datos generales',
    campos: [
      { id: 'fecha_nacimiento', etiqueta: 'Fecha de nacimiento', tipo: 'fecha' },
      { id: 'edad', etiqueta: 'Edad', tipo: 'texto', max: 20 },
      { id: 'sexo', etiqueta: 'Sexo', tipo: 'opciones', opciones: ['Femenino', 'Masculino'] },
      { id: 'direccion', etiqueta: 'Dirección', tipo: 'texto', ancho: true },
      { id: 'colonia', etiqueta: 'Colonia', tipo: 'texto' },
      { id: 'municipio', etiqueta: 'Municipio', tipo: 'texto' },
      { id: 'grado_escolar', etiqueta: 'Grado escolar', tipo: 'texto' },
      { id: 'ocupacion', etiqueta: 'Ocupación', tipo: 'texto' },
      { id: 'tutor', etiqueta: 'Nombre del padre o tutor', tipo: 'texto', ancho: true },
      { id: 'remite', etiqueta: 'Dr. que lo remite', tipo: 'texto' },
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
      { id: 'enfermedad_cual', etiqueta: '¿Cuál?', tipo: 'texto' },
      { id: 'estado_salud', etiqueta: 'Estado de salud', tipo: 'texto' },
      { id: 'alimentacion', etiqueta: 'Alimentación', tipo: 'texto' },
      siNo('cirugia', '¿Ha sido intervenido quirúrgicamente en los últimos 5 años?'),
      { id: 'cirugia_de_que', etiqueta: '¿De qué?', tipo: 'texto' },
      siNo('alergia', '¿Presenta algún tipo de alergia?'),
      { id: 'alergia_cual', etiqueta: 'Mencionarla', tipo: 'texto' },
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
      { id: 'dentista_ultima', etiqueta: 'Última vez que acudió al dentista', tipo: 'texto' },
      { id: 'dentista_tratamiento', etiqueta: 'Tratamiento realizado', tipo: 'texto' },
      { id: 'dentista_nombre', etiqueta: 'Nombre de su odontólogo', tipo: 'texto', ancho: true },
    ],
  },
  {
    id: 'facial',
    titulo: 'Examen ortodóntico · Facial',
    campos: [
      { id: 'perfil', etiqueta: 'Tipo de perfil', tipo: 'texto' },
      { id: 'nariz', etiqueta: 'Nariz', tipo: 'opciones', opciones: ['Pequeña', 'Mediana', 'Grande'] },
      { id: 'menton', etiqueta: 'Mentón', tipo: 'opciones', opciones: ['Plano', 'Normal', 'Pronunciado'] },
      siNo('asimetrias', 'Asimetrías'),
      { id: 'patron_facial', etiqueta: 'Patrón facial', tipo: 'opciones', opciones: ['Dólico', 'Meso', 'Braqui'] },
    ],
  },
  {
    id: 'blandos',
    titulo: 'Tejidos blandos',
    campos: [
      { id: 'labios', etiqueta: 'Labios', tipo: 'opciones', opciones: ['Delgados', 'Medianos', 'Gruesos'] },
      siNo('protrusion_labial', 'Protrusión labial'),
      siNo('habito_mentalis', 'Hábito mentalis'),
      {
        id: 'labios_reposo',
        etiqueta: 'Labios en reposo',
        tipo: 'opciones',
        opciones: ['Competentes', 'Incompetentes'],
      },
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
      { id: 'fonacion', etiqueta: 'Fonación', tipo: 'texto' },
      { id: 'tono_muscular', etiqueta: 'Tono muscular', tipo: 'texto' },
    ],
  },
  {
    id: 'sonrisa',
    titulo: 'Evaluación de la sonrisa',
    campos: [
      { id: 'tipo_sonrisa', etiqueta: 'Tipo de sonrisa', tipo: 'texto', sugerencias: ['Amplia'] },
      { id: 'linea_sonrisa', etiqueta: 'Línea de sonrisa', tipo: 'texto', sugerencias: ['Regular'] },
      { id: 'exposicion_superior', etiqueta: 'Exposición de dientes · superior (%)', tipo: 'texto', max: 10 },
      { id: 'exposicion_inferior', etiqueta: 'Exposición de dientes · inferior (%)', tipo: 'texto', max: 10 },
      siNo('corredores_bucales', 'Corredores bucales'),
      siNo('habito_lengua', 'Hábito de lengua'),
    ],
  },
  {
    id: 'dental',
    titulo: 'Dental',
    campos: [
      { id: 'forma_dientes', etiqueta: 'Forma de dientes', tipo: 'texto', sugerencias: ['Cuadrados'] },
      { id: 'tamano_dientes', etiqueta: 'Tamaño de dientes', tipo: 'opciones', opciones: ['Chicos', 'Medianos', 'Grandes'] },
      siNo('bruxismo', 'Bruxismo'),
      { id: 'salud_periodontal', etiqueta: 'Salud periodontal (encía)', tipo: 'texto' },
      { id: 'linea_media', etiqueta: 'Línea media dental', tipo: 'opciones', opciones: ['Norma', 'Desviada'] },
      { id: 'linea_media_desviada', etiqueta: 'Desviada: detalle', tipo: 'texto' },
      { id: 'molar_derecha', etiqueta: 'Clase molar · derecha', tipo: 'opciones', opciones: LADOS_CLASE },
      { id: 'molar_izquierda', etiqueta: 'Clase molar · izquierda', tipo: 'opciones', opciones: LADOS_CLASE },
      { id: 'canina_derecha', etiqueta: 'Clase canina · derecha', tipo: 'opciones', opciones: LADOS_CLASE },
      { id: 'canina_izquierda', etiqueta: 'Clase canina · izquierda', tipo: 'opciones', opciones: LADOS_CLASE },
      { id: 'overjet', etiqueta: 'Overjet', tipo: 'texto', max: 40 },
      { id: 'overbite', etiqueta: 'Overbite', tipo: 'texto', max: 40 },
      { id: 'arco_maxilar', etiqueta: 'Forma del arco · maxilar', tipo: 'texto' },
      { id: 'arco_mandibular', etiqueta: 'Forma del arco · mandibular', tipo: 'texto' },
      { id: 'apinamiento', etiqueta: 'Apiñamiento', tipo: 'texto' },
      { id: 'paladar', etiqueta: 'Paladar', tipo: 'opciones', opciones: ['Profundo', 'Plano', 'Proporcional'] },
      { id: 'curva_spee', etiqueta: 'Curva de Spee', tipo: 'texto', max: 40 },
      { id: 'mordida_abierta', etiqueta: 'Mordida abierta', tipo: 'opciones', opciones: MORDIDA },
      { id: 'mordida_abierta_mm', etiqueta: 'Mordida abierta (mm)', tipo: 'texto', max: 20 },
      { id: 'mordida_cruzada', etiqueta: 'Mordida cruzada', tipo: 'opciones', opciones: MORDIDA },
      { id: 'mordida_cruzada_mm', etiqueta: 'Mordida cruzada (mm)', tipo: 'texto', max: 20 },
    ],
  },
  {
    id: 'cefalometria',
    titulo: 'Cefalometrías',
    campos: [
      { id: 'sna', etiqueta: 'SNA', tipo: 'texto', max: 30 },
      { id: 'snb', etiqueta: 'SNB', tipo: 'texto', max: 30 },
      { id: 'anb', etiqueta: 'ANB', tipo: 'texto', max: 30 },
      { id: 'impa', etiqueta: 'IMPA', tipo: 'texto', max: 30 },
      { id: 'interincisal', etiqueta: 'Interincisal', tipo: 'texto', max: 30 },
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
      { id: 'estudios', etiqueta: 'Estudios y radiografías solicitadas', tipo: 'area', ancho: true },
      { id: 'diagnostico', etiqueta: 'Diagnóstico y plan de tratamiento', tipo: 'area', ancho: true },
    ],
  },
];

const TODOS: readonly Campo[] = SECCIONES_HISTORIA.flatMap((s) => s.campos);

/** Nombre del `<input>` de un campo en el formulario. */
export const nombreDeCampo = (id: string): string => `h_${id}`;

/** Fecha 'AAAA-MM-DD' real, no solo con la forma correcta. */
function esFecha(valor: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const d = new Date(`${valor}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(valor);
}

/**
 * Lee del formulario solo los campos del esquema.
 *
 * Todo lo demás se ignora: lo que llegue con otro nombre no entra a `datos`.
 * Las opciones se comprueban contra el catálogo y las respuestas vacías no se
 * guardan, así el JSON solo lleva lo que la doctora sí llenó.
 */
export function leerDatosHistoria(form: FormData): DatosHistoria {
  const datos: DatosHistoria = {};
  for (const campo of TODOS) {
    const bruto = String(form.get(nombreDeCampo(campo.id)) ?? '').trim();
    if (!bruto) continue;
    switch (campo.tipo) {
      case 'opciones':
        if ((campo.opciones as readonly string[]).includes(bruto)) datos[campo.id] = bruto;
        break;
      case 'fecha':
        if (esFecha(bruto)) datos[campo.id] = bruto;
        break;
      case 'area':
        datos[campo.id] = bruto.slice(0, MAX_AREA);
        break;
      case 'texto':
        datos[campo.id] = bruto.slice(0, campo.max ?? MAX_TEXTO);
        break;
    }
  }
  return datos;
}

/** Cuántos campos del esquema tienen respuesta. Para el resumen de la ficha. */
export function contarRespondidos(datos: DatosHistoria): number {
  return TODOS.filter((c) => {
    const v = datos[c.id];
    return typeof v === 'string' && v !== '';
  }).length;
}

export const TOTAL_CAMPOS = TODOS.length;

export { esFecha };
