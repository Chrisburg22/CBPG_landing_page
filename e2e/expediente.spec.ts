import { expect, test } from '@playwright/test';
import { clienteAdmin, entrarAlPanel, limpiar, nombreDePrueba, sembrarPaciente } from './apoyo';

/**
 * Expediente clínico: historia, consentimiento con firma en pantalla, notas de
 * evolución y vistas imprimibles. Las tablas cuelgan de `pacientes` con ON DELETE
 * CASCADE, así que `limpiar(nombre)` las barre también.
 *
 * Requiere la migración 0010 aplicada en el Supabase real.
 */
test.describe('Expediente clínico', () => {
  let nombre: string;
  let pacienteId: string;

  test.beforeEach(async () => {
    nombre = nombreDePrueba('expediente');
    pacienteId = await sembrarPaciente({ nombre });
  });

  test.afterEach(async () => {
    await limpiar(nombre);
  });

  test('la historia se guarda y se vuelve a leer', async ({ page }) => {
    await entrarAlPanel(page, `/admin/pacientes/${pacienteId}/historia`);

    await page.getByLabel('No. de expediente').fill('E2E-001');
    await page.getByLabel('Ocupación').fill('Estudiante');
    await page.getByRole('textbox', { name: 'Motivo de la consulta' }).fill('Dientes chuecos');
    await page.locator('#h_nariz').selectOption('Mediana');

    // Catálogos: lista con «Otro», selección múltiple, número con unidad y edad calculada.
    await page.locator('#h_perfil').selectOption('Otro');
    await page.getByLabel('Tipo de perfil: otro').fill('Recto con mentón retraído');
    await page.getByLabel('Penicilina').check();
    await page.getByLabel('Mencionarla: otro').fill('Sulfas');
    await page.getByLabel('Overjet (mm)').fill('3.5');
    await page.locator('#h_fecha_nacimiento').fill('2000-01-15');
    await expect(page.locator('#h_edad')).not.toHaveText('—');
    await page.getByLabel('ANB').fill('6');
    await expect(page.locator('#ayuda-anb')).toContainText('clase esquelética II');

    await page.getByRole('button', { name: 'Guardar historia' }).click();

    await expect(page.getByText('Historia clínica guardada.')).toBeVisible();
    await expect(page.getByLabel('Ocupación')).toHaveValue('Estudiante');
    await expect(page.locator('#h_nariz')).toHaveValue('Mediana');

    const { data } = await clienteAdmin()
      .from('historias_clinicas')
      .select('no_expediente, datos')
      .eq('paciente_id', pacienteId)
      .single();
    expect(data?.no_expediente).toBe('E2E-001');
    expect(data?.datos.nariz).toBe('Mediana');
    expect(data?.datos.perfil).toBe('Otro: Recto con mentón retraído');
    expect(data?.datos.alergia_cual).toBe('Penicilina; Otro: Sulfas');
    expect(data?.datos.overjet_mm).toBe('3.5');
    // La edad se calcula: no se guarda.
    expect(data?.datos.edad).toBeUndefined();

    // Y al releer, el «Otro» y las casillas vuelven como se dejaron.
    await expect(page.locator('#h_perfil')).toHaveValue('Otro');
    await expect(page.getByLabel('Tipo de perfil: otro')).toHaveValue('Recto con mentón retraído');
    await expect(page.getByLabel('Penicilina')).toBeChecked();
    await expect(page.getByLabel('Overjet (mm)')).toHaveValue('3.5');
  });

  test('el consentimiento no se firma sin firma y luego queda guardado', async ({ page }) => {
    await entrarAlPanel(page, `/admin/pacientes/${pacienteId}/consentimiento`);

    await page.getByLabel('Nombre de quien firma').fill('E2E Tutor');
    await page.getByRole('button', { name: 'Firmar y guardar' }).click();
    // Lienzo vacío: el formulario no se envía.
    await expect(page.getByText('Falta la firma.')).toBeVisible();

    const lienzo = page.locator('canvas.firma__lienzo');
    const caja = await lienzo.boundingBox();
    if (!caja) throw new Error('El lienzo no tiene caja');
    await page.mouse.move(caja.x + 30, caja.y + 40);
    await page.mouse.down();
    await page.mouse.move(caja.x + 160, caja.y + 80, { steps: 8 });
    await page.mouse.move(caja.x + 260, caja.y + 30, { steps: 8 });
    await page.mouse.up();

    await page.getByLabel(/autorizo el uso/i).check();
    await page.getByRole('button', { name: 'Firmar y guardar' }).click();
    await expect(page.getByText('Consentimiento firmado y guardado.')).toBeVisible();

    const { data } = await clienteAdmin()
      .from('consentimientos')
      .select('firmante_nombre, autoriza_imagen, firma')
      .eq('paciente_id', pacienteId);
    expect(data).toHaveLength(1);
    expect(data?.[0]?.autoriza_imagen).toBe(true);
    expect(data?.[0]?.firma.startsWith('data:image/png;base64,')).toBe(true);
  });

  test('las notas de evolución se crean, editan y borran', async ({ page }) => {
    await entrarAlPanel(page, `/admin/pacientes/${pacienteId}/evolucion`);

    await page.getByRole('button', { name: 'Cambio de arco' }).click();
    await expect(page.getByLabel('Procedimientos realizados').first()).toHaveValue('Cambio de arco');
    await page.getByLabel('Procedimientos realizados').first().fill('Colocación de brackets superiores');
    await page.getByLabel('Plan próxima cita').first().fill('Alambre .014');
    await page.getByRole('button', { name: 'Guardar nota' }).click();
    await expect(page.locator('dd', { hasText: 'Colocación de brackets superiores' })).toBeVisible();

    await page.getByText('Editar o eliminar').click();
    await page.getByRole('button', { name: 'Eliminar' }).click();
    await page.getByRole('button', { name: 'Sí, eliminar' }).click();
    await expect(page.getByText('Todavía no hay notas')).toBeVisible();
  });

  test('las cuatro hojas imprimibles abren', async ({ page }) => {
    await entrarAlPanel(page, '/admin');
    for (const [doc, titulo] of [
      ['historia', 'Historia clínica de ortodoncia'],
      ['consentimiento', 'Consentimiento informado'],
      ['indicaciones', 'Indicaciones'],
      ['evolucion', 'Notas de evolución'],
    ] as const) {
      await page.goto(`/admin/pacientes/${pacienteId}/imprimir/${doc}`);
      await expect(page.getByRole('heading', { name: titulo, level: 1 })).toBeVisible();
    }
    const respuesta = await page.goto(`/admin/pacientes/${pacienteId}/imprimir/otra`);
    expect(respuesta?.status()).toBe(404);
  });
});
