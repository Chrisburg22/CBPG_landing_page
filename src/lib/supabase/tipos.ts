/**
 * Tipos de la base de datos. Espejo de la migración `crear_solicitudes_y_admins`.
 *
 * Cotejado contra `generate_typescript_types` del proyecto wffqduqgnknopjrwyjpe
 * el 2026-09-03, y revisado el 2026-09-04 al retirar `email`, `notificada` y
 * `notificacion_id`. Se mantiene escrito a mano por dos divergencias deliberadas,
 * las dos en la dirección de ser más estricto que lo generado:
 *
 *   1. `estado` se declara como unión y no como `string`. En la base es un CHECK
 *      sobre texto, no un enum de Postgres, así que el generador no puede
 *      estrecharlo — pero nosotros sí sabemos los cuatro valores.
 *   2. `Update` solo admite las columnas que la doctora puede tocar. El generador
 *      no ve los GRANT por columna; sin esto, un update ilegal compilaría y
 *      fallaría en producción en vez de en `astro check`.
 *
 * Al cambiar el esquema: regenerar, comparar, y reflejar aquí lo que cambie
 * conservando esas dos divergencias.
 */

export type EstadoSolicitud =
  | 'nueva'
  | 'contactada'
  | 'agendada'
  | 'descartada'
  | 'terminado';

export const ESTADOS = [
  'nueva',
  'contactada',
  'agendada',
  'descartada',
  'terminado',
] as const;

/** Etiquetas para la interfaz. El valor en base de datos es la clave. */
export const ETIQUETA_ESTADO: Record<EstadoSolicitud, string> = {
  nueva: 'Nueva',
  contactada: 'Contactada',
  agendada: 'Agendada',
  descartada: 'Descartada',
  terminado: 'Terminado',
};

/**
 * `terminado` no se ofrece a mano en ningún selector: lo pone la conversión a
 * paciente y nada más. Dejarlo elegible permitiría marcar como terminado un
 * prospecto sin ficha de paciente detrás, que es justo la incoherencia que la
 * conversión existe para evitar. Sí aparece como filtro y como etiqueta.
 */
export const ESTADOS_MANUALES = ESTADOS.filter((valor) => valor !== 'terminado');

export type EstadoCuota = 'pendiente' | 'parcial' | 'pagada' | 'vencida';

export const ETIQUETA_ESTADO_CUOTA: Record<EstadoCuota, string> = {
  pendiente: 'Pendiente',
  parcial: 'Parcial',
  pagada: 'Pagada',
  vencida: 'Vencida',
};

export type TipoPago = 'mensualidad' | 'enganche' | 'cargo_suelto';

export const TIPOS_PAGO = ['mensualidad', 'enganche', 'cargo_suelto'] as const;

export const ETIQUETA_TIPO_PAGO: Record<TipoPago, string> = {
  mensualidad: 'Mensualidad',
  enganche: 'Consulta',
  cargo_suelto: 'Cargo suelto',
};

export type MetodoPago = 'efectivo' | 'transferencia' | 'tarjeta';

export const METODOS_PAGO = ['efectivo', 'transferencia', 'tarjeta'] as const;

export const ETIQUETA_METODO_PAGO: Record<MetodoPago, string> = {
  efectivo: 'Efectivo',
  transferencia: 'Transferencia',
  tarjeta: 'Tarjeta',
};

/**
 * Rol de la cuenta. La doctora ve el panel entero; la recepcionista, solo
 * prospectos, seguimiento y agenda. Lo impone RLS (migración 0006), no la
 * interfaz: esto es el espejo en TypeScript de esa decisión.
 */
export type Rol = 'doctora' | 'recepcionista';

export const ETIQUETA_ROL: Record<Rol, string> = {
  doctora: 'Doctora',
  recepcionista: 'Recepción',
};

export type OrigenProspecto = 'sitio' | 'instagram' | 'recomendacion' | 'otro';

export const ORIGENES = ['sitio', 'instagram', 'recomendacion', 'otro'] as const;

export const ETIQUETA_ORIGEN: Record<OrigenProspecto, string> = {
  sitio: 'Sitio web',
  instagram: 'Instagram',
  recomendacion: 'Recomendación',
  otro: 'Otro',
};

export type TipoAccionPendiente = 'whatsapp' | 'llamada' | 'cita' | 'otro';

export const TIPOS_ACCION_PENDIENTE = ['whatsapp', 'llamada', 'cita', 'otro'] as const;

export const ETIQUETA_ACCION_PENDIENTE: Record<TipoAccionPendiente, string> = {
  whatsapp: 'Escribir por WhatsApp',
  llamada: 'Llamar',
  cita: 'Agendar cita',
  otro: 'Otro',
};

export type TipoAccion =
  | 'whatsapp'
  | 'llamada'
  | 'cita_creada'
  | 'cita_reprogramada'
  | 'cita_cancelada'
  | 'conversion'
  | 'nota';

export const ETIQUETA_ACCION: Record<TipoAccion, string> = {
  whatsapp: 'WhatsApp',
  llamada: 'Llamada',
  cita_creada: 'Cita creada',
  cita_reprogramada: 'Cita reprogramada',
  cita_cancelada: 'Cita cancelada',
  conversion: 'Convertido en paciente',
  nota: 'Nota',
};

export type TipoCita = 'valoracion' | 'control' | 'extraoficial';

export const TIPOS_CITA = ['valoracion', 'control', 'extraoficial'] as const;

export const ETIQUETA_TIPO_CITA: Record<TipoCita, string> = {
  valoracion: 'Valoración',
  control: 'Control',
  extraoficial: 'Extraoficial',
};

export type EstadoCita = 'programada' | 'confirmada' | 'atendida' | 'cancelada' | 'no_asistio';

export const ESTADOS_CITA = [
  'programada',
  'confirmada',
  'atendida',
  'cancelada',
  'no_asistio',
] as const;

export const ETIQUETA_ESTADO_CITA: Record<EstadoCita, string> = {
  programada: 'Programada',
  confirmada: 'Confirmada',
  atendida: 'Atendida',
  cancelada: 'Cancelada',
  no_asistio: 'No asistió',
};

/**
 * Estado del espejo en Google Calendar.
 *
 * `desactivada` no es un fallo: es que no hay calendario conectado y por tanto
 * no hay nada que sincronizar. Distinguirlo de `error` evita que el panel
 * enseñe para siempre un aviso de «pendiente de sincronizar» a un consultorio
 * que decidió no usar Google.
 */
export type EstadoSync = 'pendiente' | 'sincronizada' | 'error' | 'desactivada';

export type TipoRecordatorio = 'whatsapp' | 'llamada';

export type EstadoPaciente = 'activo' | 'retencion' | 'alta' | 'pausado';

export const ESTADOS_PACIENTE = ['activo', 'retencion', 'alta', 'pausado'] as const;

export const ETIQUETA_ESTADO_PACIENTE: Record<EstadoPaciente, string> = {
  activo: 'Activo',
  retencion: 'En retención',
  alta: 'Alta',
  pausado: 'Pausado',
};

/**
 * Alias de tipo y no `interface` a propósito: postgrest-js exige que cada Row
 * satisfaga `Record<string, unknown>`, y solo los alias de objeto reciben índice
 * implícito. Con una interface aquí, la resolución del esquema entero colapsa y
 * hasta un `.select()` devuelve `never`.
 */
type PacienteFila = {
  id: string;
  creado_en: string;
  actualizado_en: string;
  /** Solicitud de la que salió. `null` si llegó por recomendación, sin formulario. */
  solicitud_id: string | null;
  nombre: string;
  telefono: string;
  tratamiento: string;
  estado: EstadoPaciente;
  /** `date` de Postgres, no `timestamptz`: llega como 'AAAA-MM-DD'. */
  inicio: string;
  /** PUEDE CONTENER DATOS DE SALUD, igual que `solicitudes.mensaje`. */
  notas: string;
};

type ConsultorioFila = {
  id: string;
  creado_en: string;
  nombre: string;
  /** Desactivado = ya no se ofrece, pero el historial sigue apuntando a él. */
  activo: boolean;
};

type PacienteConsultorioFila = {
  paciente_id: string;
  consultorio_id: string;
  creado_en: string;
};

/** Lo que la doctora puede escribir. Espejo del GRANT por columna de 0002. */
type PacienteEscribible = Pick<
  PacienteFila,
  'solicitud_id' | 'nombre' | 'telefono' | 'tratamiento' | 'estado' | 'inicio' | 'notas'
>;

/** Respuestas del cuestionario de la historia. La forma la fija `historia-clinica.ts`. */
export type DatosHistoria = Record<string, string | boolean | null | undefined>;

/** TODO el expediente es dato de salud: nunca a logs, URLs ni `set:html`. */
type HistoriaClinicaFila = {
  id: string;
  creado_en: string;
  actualizado_en: string;
  paciente_id: string;
  no_expediente: string;
  /** `date`: llega como 'AAAA-MM-DD'. */
  fecha: string;
  datos: DatosHistoria;
  /** PNG en data-URL. Nunca se loguea. */
  firma_tutor: string | null;
  firmada_en: string | null;
};

type HistoriaClinicaEscribible = Pick<
  HistoriaClinicaFila,
  'no_expediente' | 'fecha' | 'datos' | 'firma_tutor' | 'firmada_en'
>;

export type Parentesco = 'paciente' | 'madre' | 'padre' | 'tutor';
export const PARENTESCOS = ['paciente', 'madre', 'padre', 'tutor'] as const;
export const ETIQUETA_PARENTESCO: Record<Parentesco, string> = {
  paciente: 'El propio paciente',
  madre: 'Madre',
  padre: 'Padre',
  tutor: 'Tutor',
};

type ConsentimientoFila = {
  id: string;
  creado_en: string;
  paciente_id: string;
  version_texto: string;
  firmante_nombre: string;
  parentesco: Parentesco;
  autoriza_imagen: boolean;
  firma: string;
  firmado_en: string;
};

type NotaEvolucionFila = {
  id: string;
  creado_en: string;
  actualizado_en: string;
  paciente_id: string;
  fecha: string;
  procedimientos: string;
  plan_proxima_cita: string;
  indicaciones: string;
};

type NotaEvolucionEscribible = Pick<
  NotaEvolucionFila,
  'fecha' | 'procedimientos' | 'plan_proxima_cita' | 'indicaciones'
>;

/**
 * Los importes llegan como `string`, no como `number`.
 *
 * `numeric` de Postgres tiene más precisión que un `number` de JavaScript, así
 * que supabase-js lo entrega sin convertir para no perder centavos por el
 * camino. Convertir es responsabilidad de quien lo muestra: ver `dinero()` en
 * `src/lib/formato.ts`.
 */
type Importe = string;

type PlanFila = {
  id: string;
  creado_en: string;
  actualizado_en: string;
  paciente_id: string;
  tratamiento: string;
  costo_total: Importe;
  enganche: Importe;
  num_cuotas: number;
  dia_corte: number;
  inicio: string;
};

type PlanEscribible = Pick<
  PlanFila,
  'paciente_id' | 'tratamiento' | 'costo_total' | 'enganche' | 'num_cuotas' | 'dia_corte' | 'inicio'
>;

type CuotaFila = {
  id: string;
  creado_en: string;
  plan_id: string;
  numero: number;
  monto: Importe;
  vence_el: string;
};

type PagoFila = {
  id: string;
  creado_en: string;
  actualizado_en: string;
  paciente_id: string;
  /** Nulo = no corresponde a una mensualidad: enganche o cargo suelto. */
  cuota_id: string | null;
  tipo: TipoPago;
  concepto: string;
  monto: Importe;
  metodo: MetodoPago;
  pagado_el: string;
  nota: string;
  /** Consultorio donde se cobró. Nulo en lo anterior a 0009. */
  consultorio_id: string | null;
};

type PagoEscribible = Pick<
  PagoFila,
  | 'paciente_id'
  | 'cuota_id'
  | 'tipo'
  | 'concepto'
  | 'monto'
  | 'metodo'
  | 'pagado_el'
  | 'nota'
  | 'consultorio_id'
>;

/** Cuota con lo pagado y su estado, ya derivados. Vista, no tabla: solo lectura. */
type VistaCuotaFila = {
  id: string;
  plan_id: string;
  paciente_id: string;
  numero: number;
  monto: Importe;
  vence_el: string;
  pagado: Importe;
  restante: Importe;
  estado: EstadoCuota;
};

/** Un renglón por paciente CON plan. Los que no tienen plan no aparecen. */
type VistaSaldoFila = {
  paciente_id: string;
  plan_id: string;
  costo_total: Importe;
  num_cuotas: number;
  pagado: Importe;
  saldo: Importe;
  cuotas_vencidas: number;
  monto_vencido: Importe;
  proxima_vence_el: string | null;
  cuotas_pagadas: number;
};

type SolicitudFila = {
  id: string;
  creado_en: string;
  actualizado_en: string;
  nombre: string;
  telefono: string;
  tratamiento: string;
  /** PUEDE CONTENER DATOS DE SALUD. Nunca a logs, nunca a una URL, nunca `set:html`. */
  mensaje: string;
  consentimiento_en: string;
  aviso_version: string;
  estado: EstadoSolicitud;
  notas: string;
  origen: OrigenProspecto;
  /** Nulo = nada pendiente. Es el único sitio del esquema donde el nulo dice algo. */
  proxima_accion_en: string | null;
  proxima_accion_tipo: TipoAccionPendiente | null;
  proxima_accion_nota: string;
};

/** Lo que el panel puede escribir en una solicitud. Espejo del GRANT de 0007. */
type SolicitudEscribible = Pick<
  SolicitudFila,
  'estado' | 'notas' | 'origen' | 'proxima_accion_en' | 'proxima_accion_tipo' | 'proxima_accion_nota'
>;

type CitaFila = {
  id: string;
  creado_en: string;
  actualizado_en: string;
  solicitud_id: string | null;
  paciente_id: string | null;
  /** Copiados, no resueltos por join: la recepcionista no puede leer `pacientes`. */
  nombre_contacto: string;
  telefono_contacto: string;
  /** `timestamptz`: se guarda en UTC y se pinta en America/Mexico_City. */
  inicia_en: string;
  duracion_min: number;
  tipo: TipoCita;
  estado: EstadoCita;
  /** Operativa, NO clínica. */
  nota: string;
  responsable: string | null;
  google_evento_id: string;
  google_sync: EstadoSync;
  google_error: string;
  /** Consultorio donde es la cita. Nulo en lo anterior a 0009. */
  consultorio_id: string | null;
};

type CitaEscribible = Pick<
  CitaFila,
  | 'nombre_contacto'
  | 'telefono_contacto'
  | 'inicia_en'
  | 'duracion_min'
  | 'tipo'
  | 'estado'
  | 'nota'
  | 'consultorio_id'
  | 'google_evento_id'
  | 'google_sync'
  | 'google_error'
>;

type AccionProspectoFila = {
  id: string;
  creado_en: string;
  solicitud_id: string;
  cita_id: string | null;
  tipo: TipoAccion;
  nota: string;
  actor: string | null;
};

type RecordatorioCobroFila = {
  id: string;
  creado_en: string;
  cuota_id: string;
  paciente_id: string;
  tipo: TipoRecordatorio;
  enviado_por: string | null;
  nota: string;
};

/**
 * Configuración de Google Calendar. **No la puede leer el cliente del panel**:
 * la tabla tiene RLS sin políticas y sin GRANT, así que solo llega con la clave
 * secreta desde el servidor. Aparece aquí porque ese código también tipa.
 */
type IntegracionGoogleFila = {
  id: number;
  creado_en: string;
  actualizado_en: string;
  cuenta: string;
  calendario_id: string;
  calendario_nombre: string;
  refresh_token_cifrado: string;
  access_token_cifrado: string;
  access_expira_en: string | null;
  conectado_en: string | null;
  ultimo_error: string;
};

export type Database = {
  // supabase-js resuelve con esto los tipos de escritura; sin él, `.update()`
  // colapsa a `never` y no compila nada. Copiado de la salida del generador.
  __InternalSupabase: {
    PostgrestVersion: '14.5';
  };
  public: {
    Tables: {
      solicitudes: {
        Row: SolicitudFila;
        Insert: Partial<Omit<SolicitudFila, 'id'>> &
          Pick<SolicitudFila, 'nombre' | 'telefono' | 'tratamiento'>;
        // El panel solo puede tocar estas columnas: el GRANT por columna lo
        // impone en la base de datos, esto lo refleja en el tipo. `origen` y la
        // próxima acción entraron en 0007; el formulario público (rol `anon`)
        // sigue sin poder escribir ninguna de las dos.
        Update: Partial<SolicitudEscribible>;
        Relationships: [];
      };
      pacientes: {
        Row: PacienteFila;
        // `nombre` es lo único imprescindible: el resto tiene default en la base.
        Insert: Partial<PacienteEscribible> & Pick<PacienteFila, 'nombre'>;
        Update: Partial<PacienteEscribible>;
        Relationships: [];
      };
      consultorios: {
        Row: ConsultorioFila;
        Insert: Pick<ConsultorioFila, 'nombre'>;
        Update: Partial<Pick<ConsultorioFila, 'nombre' | 'activo'>>;
        Relationships: [];
      };
      paciente_consultorios: {
        Row: PacienteConsultorioFila;
        Insert: Pick<PacienteConsultorioFila, 'paciente_id' | 'consultorio_id'>;
        // Se asigna y se quita; no se edita.
        Update: Record<string, never>;
        Relationships: [];
      };
      historias_clinicas: {
        Row: HistoriaClinicaFila;
        Insert: Partial<HistoriaClinicaEscribible> & Pick<HistoriaClinicaFila, 'paciente_id'>;
        Update: Partial<HistoriaClinicaEscribible>;
        Relationships: [];
      };
      consentimientos: {
        Row: ConsentimientoFila;
        Insert: Pick<
          ConsentimientoFila,
          | 'paciente_id'
          | 'version_texto'
          | 'firmante_nombre'
          | 'parentesco'
          | 'autoriza_imagen'
          | 'firma'
        >;
        // Evidencia: no se edita ni se borra (sin GRANT de UPDATE/DELETE en 0010).
        Update: Record<string, never>;
        Relationships: [];
      };
      notas_evolucion: {
        Row: NotaEvolucionFila;
        Insert: Partial<NotaEvolucionEscribible> & Pick<NotaEvolucionFila, 'paciente_id'>;
        Update: Partial<NotaEvolucionEscribible>;
        Relationships: [];
      };
      planes_tratamiento: {
        Row: PlanFila;
        Insert: Partial<PlanEscribible> & Pick<PlanFila, 'paciente_id'>;
        Update: Partial<Omit<PlanEscribible, 'paciente_id'>>;
        Relationships: [];
      };
      cuotas: {
        Row: CuotaFila;
        Insert: Pick<CuotaFila, 'plan_id' | 'numero' | 'monto' | 'vence_el'>;
        // Sin columnas actualizables: el GRANT de 0004 no da UPDATE sobre
        // cuotas. Se rehacen borrando el plan y volviéndolo a crear.
        Update: Record<string, never>;
        Relationships: [];
      };
      pagos: {
        Row: PagoFila;
        Insert: Partial<PagoEscribible> & Pick<PagoFila, 'paciente_id' | 'monto'>;
        Update: Partial<Omit<PagoEscribible, 'paciente_id'>>;
        Relationships: [];
      };
      citas: {
        Row: CitaFila;
        // `inicia_en` y `nombre_contacto` son lo mínimo: sin hora no hay cita, y
        // sin nombre la agenda no dice a quién se atiende.
        Insert: Partial<CitaEscribible> &
          Pick<CitaFila, 'inicia_en' | 'nombre_contacto'> & {
            solicitud_id?: string | null;
            paciente_id?: string | null;
            responsable?: string | null;
          };
        // Sin `solicitud_id` ni `paciente_id`: mover una cita de persona es
        // crear otra cita. El GRANT de 0007 lo impone igual.
        Update: Partial<CitaEscribible>;
        Relationships: [];
      };
      acciones_prospecto: {
        Row: AccionProspectoFila;
        Insert: Pick<AccionProspectoFila, 'solicitud_id' | 'tipo'> &
          Partial<Pick<AccionProspectoFila, 'cita_id' | 'nota' | 'actor'>>;
        // Registro de hechos: no se corrige, no se borra. Sin columnas
        // actualizables el update deja de compilar, que es la idea.
        Update: Record<string, never>;
        Relationships: [];
      };
      recordatorios_cobro: {
        Row: RecordatorioCobroFila;
        Insert: Pick<RecordatorioCobroFila, 'cuota_id' | 'paciente_id'> &
          Partial<Pick<RecordatorioCobroFila, 'tipo' | 'enviado_por' | 'nota'>>;
        Update: Record<string, never>;
        Relationships: [];
      };
      integracion_google: {
        Row: IntegracionGoogleFila;
        Insert: Partial<Omit<IntegracionGoogleFila, 'creado_en' | 'actualizado_en'>>;
        Update: Partial<Omit<IntegracionGoogleFila, 'id' | 'creado_en' | 'actualizado_en'>>;
        Relationships: [];
      };
      admins: {
        Row: { user_id: string; email: string; creado_en: string; rol: Rol };
        Insert: { user_id: string; email: string; creado_en?: string; rol?: Rol };
        Update: Partial<{ email: string; rol: Rol }>;
        Relationships: [];
      };
    };
    // Una vista se declara igual que una tabla pero SOLO con `Row`: sin `Insert`
    // ni `Update`, escribir en ella deja de compilar, que es exactamente lo que
    // queremos. Las dos llevan `security_invoker`, así que RLS sigue aplicando.
    Views: {
      vista_cuotas: {
        Row: VistaCuotaFila;
        Relationships: [];
      };
      vista_saldo_paciente: {
        Row: VistaSaldoFila;
        Relationships: [];
      };
    };
    // `es_admin` no aparece: vive en el esquema `privado`, fuera de PostgREST.
    Functions: {
      crear_plan_con_cuotas: {
        Args: {
          p_paciente_id: string;
          p_tratamiento: string;
          p_costo_total: number;
          p_enganche: number;
          p_num_cuotas: number;
          p_dia_corte: number;
          p_inicio: string;
        };
        // Devuelve el id del plan creado.
        Returns: string;
      };
    };
    // Vacíos con la forma que exige postgrest-js (mapeados, no Record<never,…>:
    // ese último no satisface `Record<string, …>` y colapsa `.update()` a never).
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
}

export type Solicitud = SolicitudFila;
export type Paciente = PacienteFila;
export type Consultorio = ConsultorioFila;
export type HistoriaClinica = HistoriaClinicaFila;
export type Consentimiento = ConsentimientoFila;
export type NotaEvolucion = NotaEvolucionFila;
export type Plan = PlanFila;
export type Cuota = CuotaFila;
export type Pago = PagoFila;
export type CuotaConEstado = VistaCuotaFila;
export type SaldoPaciente = VistaSaldoFila;
export type Cita = CitaFila;
export type AccionProspecto = AccionProspectoFila;
export type RecordatorioCobro = RecordatorioCobroFila;
export type IntegracionGoogle = IntegracionGoogleFila;
