import { doctor } from '@/config/site';
import { TRATAMIENTO_SIN_DECIDIR } from './validate';

/**
 * Enlaces para escribirle al prospecto desde el panel con un toque, sin copiar
 * y pegar números a mano.
 *
 * Solo teléfono: el formulario ya no pide correo.
 */

/**
 * Normaliza a E.164 sin el `+`, que es lo que espera wa.me.
 * Diez dígitos se asumen mexicanos y se les antepone 52; el resto se deja como
 * viene, ya limpio de separadores. No valida el país: adivinar de más haría más
 * daño que bien.
 */
export function aE164(telefono: string): string {
  const digitos = telefono.replace(/\D/g, '');
  if (digitos.length === 10) return `52${digitos}`;
  // 1 + 10 dígitos es un número de EE.UU./Canadá; se deja tal cual.
  return digitos;
}

/**
 * Mensaje de primer contacto, armado con lo que la persona llenó en el
 * formulario. Que llegue con contexto ahorra el primer intercambio entero.
 *
 * Deliberadamente NO incluye el texto libre que escribió: puede contener
 * información de salud, y aquí viajaría dentro de una URL — historial del
 * navegador, registros intermedios, servidores de Meta. El tratamiento es el
 * mínimo necesario para que la conversación arranque con sentido.
 */
export function mensajeWhatsapp(nombre: string, tratamiento: string): string {
  const primerNombre = nombre.trim().split(/\s+/)[0] ?? '';
  const saludo = primerNombre ? `Hola ${primerNombre}` : 'Hola';

  // Sin tratamiento decidido no se nombra ninguno: "su solicitud de valoración
  // para aún no estoy seguro/a" no es una frase que nadie quiera recibir.
  const porQue =
    tratamiento && tratamiento !== TRATAMIENTO_SIN_DECIDIR
      ? ` por su solicitud de valoración para ${tratamiento.toLocaleLowerCase('es-MX')}`
      : ' por su solicitud de valoración';

  return (
    `${saludo}, le escribo del consultorio de la Dra. ${doctor.name}` +
    `${porQue}. ¿Cuándo le viene bien que agendemos su cita?`
  );
}

export function aWhatsapp(telefono: string, nombre: string, tratamiento: string): string {
  return `https://wa.me/${aE164(telefono)}?text=${encodeURIComponent(mensajeWhatsapp(nombre, tratamiento))}`;
}

/**
 * Confirmación de una cita ya agendada.
 *
 * Aparte del mensaje de primer contacto porque dicen cosas distintas: aquel
 * pregunta cuándo puede, este recuerda cuándo quedó. Tampoco nombra el
 * tratamiento — una cita de control no necesita explicarse, y el texto viaja
 * dentro de una URL.
 */
export function mensajeCita(nombre: string, cuando: string): string {
  const primerNombre = nombre.trim().split(/\s+/)[0] ?? '';
  const saludo = primerNombre ? `Hola ${primerNombre}` : 'Hola';
  return (
    `${saludo}, le escribo del consultorio de la Dra. ${doctor.name} ` +
    `para confirmar su cita del ${cuando}. ¿Nos vemos ahí?`
  );
}

export function aWhatsappCita(telefono: string, nombre: string, cuando: string): string {
  return `https://wa.me/${aE164(telefono)}?text=${encodeURIComponent(mensajeCita(nombre, cuando))}`;
}

export function aTelefono(telefono: string): string {
  return `tel:+${aE164(telefono)}`;
}

/**
 * Mensaje con el resumen de un recibo de pago.
 *
 * Lleva folio, importe, concepto y fecha: lo que el paciente necesita para
 * reconocer el pago. No nombra el tratamiento (viaja dentro de una URL).
 * El PDF no se adjunta: wa.me solo admite texto.
 */
export function mensajeRecibo(datos: {
  nombre: string;
  folio: string;
  monto: string;
  concepto: string;
  fecha: string;
}): string {
  const primerNombre = datos.nombre.trim().split(/\s+/)[0] ?? '';
  const saludo = primerNombre ? `Hola ${primerNombre}` : 'Hola';
  return (
    `${saludo}, le comparto su recibo de pago del consultorio de la Dra. ${doctor.name}.\n\n` +
    `Folio: ${datos.folio}\n` +
    `Fecha: ${datos.fecha}\n` +
    `Concepto: ${datos.concepto}\n` +
    `Importe: ${datos.monto}\n\n` +
    `¡Gracias!`
  );
}

/** Sin teléfono guardado, `wa.me/?text=` deja elegir el contacto en WhatsApp. */
export function aWhatsappRecibo(
  telefono: string,
  datos: Parameters<typeof mensajeRecibo>[0]
): string {
  const destino = telefono.replace(/\D/g, '') ? aE164(telefono) : '';
  return `https://wa.me/${destino}?text=${encodeURIComponent(mensajeRecibo(datos))}`;
}
