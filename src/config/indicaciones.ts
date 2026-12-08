/**
 * Indicaciones al paciente de ortodoncia, del formato de Word de la doctora.
 * Texto fijo del consultorio: no se guarda nada por paciente, solo se imprime.
 */
export interface BloqueIndicaciones {
  titulo: string;
  intro?: string;
  items?: readonly string[];
  /** Listas con encabezado propio (la sección de alimentación tiene dos). */
  listas?: readonly { titulo: string; items: readonly string[] }[];
  nota?: string;
}

export const INDICACIONES = {
  titulo: 'Indicaciones',
  saludo: 'Estimado(a) paciente:',
  intro:
    'A partir de hoy comienzas tu tratamiento de ortodoncia y/o ortopedia maxilar. Es muy importante que sigas cuidadosamente las siguientes indicaciones para obtener los mejores resultados y evitar daños en tu aparatología.',
  bloques: [
    {
      titulo: '1. Higiene bucal',
      items: [
        'Cepilla tus dientes después de cada comida (mínimo 3 veces al día).',
        'Utiliza un cepillo dental ortodóntico o de cerdas suaves, así como cepillos interdentales para limpiar entre brackets y alambres.',
        'Usa hilo dental o pasadores especiales para ortodoncia una vez al día.',
        'Puedes complementar con enjuague bucal sin alcohol (preferentemente con flúor).',
        'Revisa diariamente tu boca frente al espejo para asegurarte de que no haya restos de comida.',
      ],
    },
    {
      titulo: '2. Alimentación',
      intro:
        'Evita alimentos duros, pegajosos o que puedan despegar los brackets o deformar los aparatos:',
      listas: [
        {
          titulo: 'No comer',
          items: [
            'Dulces duros, chicles, paletas, caramelos, gomitas.',
            'Frutas o verduras duras sin cortar (manzana, zanahoria, elote entero).',
            'Panes o galletas muy duros, hielo o nueces.',
          ],
        },
        {
          titulo: 'Sí comer',
          items: [
            'Frutas cortadas en trozos pequeños.',
            'Verduras cocidas.',
            'Alimentos suaves (puré, arroz, pollo desmenuzado, pescado, pasta, etc.).',
          ],
        },
      ],
    },
    {
      titulo: '3. Cuidados del aparato',
      items: [
        'No manipules, jales o muerdas los aparatos.',
        'Si usas aparatos removibles, colócalos y retíralos con cuidado, nunca mordiéndolos para ajustarlos.',
        'Guarda los aparatos removibles siempre en su caja cuando no los uses (nunca en servilletas o bolsillos).',
        'Limpia los aparatos con cepillo suave y agua; evita pastas abrasivas o agua caliente.',
      ],
    },
    {
      titulo: '4. Asistencia a citas',
      items: [
        'Acude puntualmente a todas tus citas de control.',
        'No faltar a las citas evita que el tratamiento se retrase o cause molestias.',
        'En caso de algún despegado, fractura o molestia inusual, comunícate de inmediato con el consultorio.',
      ],
    },
    {
      titulo: '5. En caso de molestias',
      items: [
        'Es normal sentir presión o sensibilidad los primeros días.',
        'Puedes tomar el analgésico que normalmente utilizas, si tu médico lo permite.',
        'Usa cera ortodóntica en los brackets o alambres que causen rozaduras.',
      ],
    },
  ] satisfies readonly BloqueIndicaciones[],
  recuerda: {
    titulo: 'Recuerda',
    texto:
      'El éxito de tu tratamiento depende 50% del ortodoncista y 50% de tus cuidados. Sigue estas recomendaciones y lograrás una sonrisa saludable y alineada.',
  },
} as const;
