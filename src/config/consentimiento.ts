/**
 * Texto del consentimiento informado de ortodoncia, tal como lo redactó la
 * doctora en su formato de Word.
 *
 * NO se reescribe por estilo: es un documento legal. Si la doctora cambia la
 * redacción, sube `VERSION_CONSENTIMIENTO` en el mismo commit: cada
 * consentimiento firmado guarda la versión que se firmó (tabla `consentimientos`).
 */
export const VERSION_CONSENTIMIENTO = '2026-1';

export const CONSENTIMIENTO = {
  titulo: 'Consentimiento informado',
  objetivo: {
    titulo: 'Objetivo del tratamiento',
    texto:
      'El tratamiento de ortodoncia tiene como finalidad la corrección de las posiciones dentales, mejorando la función masticatoria, estética facial y salud bucal en general, mediante el uso de aparatos fijos (brackets) o removibles.',
  },
  riesgos: {
    titulo: 'Riesgos y complicaciones posibles',
    intro:
      'El tratamiento ortodóncico conlleva ciertos riesgos y posibles efectos secundarios, entre los cuales se encuentran:',
    items: [
      'Dolor o molestias temporales después de la colocación de la aparatología y los ajustes.',
      'Lesiones o irritación en labios, mejillas o lengua por el contacto con los aparatos.',
      'Reabsorción radicular (acortamiento de las raíces dentales) y remodelación ósea, la cual puede variar según la respuesta biológica individual.',
      'Descalcificación del esmalte dental y caries, especialmente si no se mantiene una adecuada higiene bucal.',
      'Enfermedad periodontal (encías), como inflamación o pérdida ósea, si no se cuida adecuadamente la salud gingival.',
      'Alteraciones en la articulación temporomandibular (ruidos o molestias en la mandíbula) pueden desarrollarse durante o después del tratamiento de ortodoncia.',
      'Fractura o desprendimiento de brackets o alambres, lo que puede requerir visitas adicionales.',
    ],
  },
  factores: {
    titulo: 'Factores que pueden alterar el tratamiento',
    intro:
      'Los siguientes factores pueden influir negativamente en la evolución del tratamiento, aumentar el tiempo y los riesgos o dificultar su éxito:',
    items: [
      'Higiene oral deficiente.',
      'Dieta rica en azúcares o alimentos duros/pegajosos.',
      'No asistir a las citas programadas.',
      'Mal uso de los aparatos ortodóncicos removibles (en caso de utilizarlos).',
      'Hábitos musculares: como morder objetos, bruxismo, respiración oral o hábito de lengua, succión del pulgar, mordisqueo del labio, entre otros hábitos pueden producir regresión a la mal posición dentaria original cuando se retiren aparatos.',
      'Enfermedades sistémicas no controladas (como diabetes).',
      'Tabaquismo.',
      'Posible falta de cooperación del paciente o cuidador en el uso de elásticos, retenedores u otros dispositivos auxiliares.',
      'Causas inusuales: Aparatos tragados, Desajustes de restauraciones, etc.',
    ],
    introBiologicos:
      'También existen factores biológicos y de respuesta individual que no pueden preverse con certeza, tales como:',
    biologicos: [
      'La velocidad de movimiento dental varía entre personas por lo tanto el tiempo puede variar.',
      'Dientes impactados: En un intento por mover dientes impactados (dientes imposibilitados para erupcionar normalmente), especialmente caninos y terceros molares (muelas del juicio), varios problemas son encontrados frecuentemente que pueden conducir a problemas periodontales, recidiva o pérdida del diente.',
      'La respuesta del hueso y tejidos de soporte, que puede modificar el tiempo del tratamiento.',
      'Cambios hormonales o de crecimiento (en pacientes en desarrollo) que pueden alterar el resultado.',
      'Recidiva (regreso parcial de los dientes a su posición inicial) tras la finalización del tratamiento, incluso con uso adecuado de retenedores.',
    ],
  },
  declaracion: [
    'Declaro que he leído y comprendido toda la información anterior, y a su vez, se me han resuelto mis dudas de manera clara y suficiente.',
    'Me comprometo a colaborar activamente y asistir a mis citas puntualmente para asegurar los mejores resultados posibles.',
  ],
  /** La casilla del formulario: es lo único que el firmante podría no aceptar. */
  autorizacionImagen:
    'Asimismo, autorizo el uso de mis (o de mi hijo[a]) fotografías, radiografías y modelos únicamente con fines académicos, científicos de documentación clínica, manteniendo la confidencialidad de los datos personales, conforme a lo establecido en la Ley Federal de Protección de Datos Personales en Posesión de los Particulares.',
  cierre: 'Otorgo mi consentimiento voluntario para recibir tratamiento de ortodoncia.',
  firma: 'Nombre y firma del paciente, padre o tutor',
} as const;
