// Modelo de datos del analizador de oportunidades.
//
// El Excel de entrada se espera con (al menos) las siguientes columnas en la
// hoja de seguimiento:
//   ID, Nombre, Descripción, Organismo, Tipo, Monto, Monto ofertado, Cierre,
//   Estado Oportunidad, Asignado, Etiqueta, Estado de seguimiento, Comentario,
//   Líneas de negocio
//
// El campo "Comentario" contiene un historial concatenado con " | " donde
// cada entrada tiene el formato:
//   DD/MM/YYYY HH:MM - <Usuario que registra> - [(<CODIGO>)] <ETIQUETA> <motivo>

export interface CommentEntry {
  /** Texto completo original de la entrada, sin procesar. */
  raw: string;
  /** Fecha/hora del registro, si se pudo interpretar. */
  fecha: Date | null;
  /** Texto de fecha original (por si no se pudo parsear). */
  fechaTexto: string | null;
  /** Persona/usuario que registró la entrada (antes del segundo guion). */
  usuarioRegistro: string | null;
  /** Código corto entre paréntesis al inicio del texto, ej: "AS", "C4", "AG". */
  codigoUsuario: string | null;
  /** Etiqueta/estado detectado al inicio del comentario, ej: "2CARPETA OK". */
  etiqueta: string | null;
  /** Motivo / detalle de la etiqueta (resto del texto). */
  motivo: string;
}

export interface Opportunity {
  id: string;
  nombre: string;
  descripcion: string;
  organismo: string;
  tipo: string;
  monto: number;
  montoOfertado: number;
  cierre: Date | null;
  estadoOportunidad: string;
  asignado: string;
  etiqueta: string;
  estadoSeguimiento: string;
  comentarioRaw: string;
  comentarios: CommentEntry[];
  lineasNegocio: string[];
  /** Última etiqueta detectada en el historial de comentarios (orden cronológico). */
  ultimaEtiquetaComentario: string | null;
  /** Fecha del último comentario registrado. */
  ultimaActividad: Date | null;
}

export interface ParsedWorkbook {
  sheetName: string;
  opportunities: Opportunity[];
  /** Encabezados originales detectados en la hoja. */
  headers: string[];
  /** Encabezados esperados que no se encontraron (advertencias). */
  missingHeaders: string[];
  fileName: string;
}

export interface DistributionItem {
  label: string;
  count: number;
  percentage: number;
  totalMonto: number;
  totalMontoOfertado: number;
}

/**
 * Resultado real de seguimiento de una oportunidad, derivado de la columna
 * "Etiqueta" (con respaldo en la última etiqueta del historial de
 * comentarios) y de "Estado de seguimiento". Es la clasificación que se usa
 * para medir el rendimiento del trabajador, a diferencia de
 * "Estado Oportunidad" que refleja el estado global/externo de la licitación.
 */
export type ResultadoKey =
  | "ganada"
  | "perdida"
  | "descartada"
  | "postulada"
  | "en_proceso"
  | "sin_clasificar";

export interface AssigneePerformance {
  asignado: string;
  total: number;
  ganadas: number;
  perdidas: number;
  descartadas: number;
  postuladas: number;
  enProceso: number;
  sinClasificar: number;
  tasaGanada: number;
  tasaDescarte: number;
  montoTotal: number;
  montoOfertadoTotal: number;
}

export interface UserActivity {
  usuario: string;
  totalComentarios: number;
  oportunidadesTocadas: number;
  primeraActividad: Date | null;
  ultimaActividad: Date | null;
  etiquetasAplicadas: Record<string, number>;
}

export interface PipelineStage {
  etiqueta: string;
  count: number;
  percentage: number;
  oportunidades: { id: string; nombre: string }[];
}

/** Referencia a un comentario individual, con el contexto de su oportunidad. */
export interface ComentarioRef {
  oportunidadId: string;
  oportunidadNombre: string;
  fecha: Date | null;
  usuarioRegistro: string | null;
  codigoUsuario: string | null;
  motivo: string;
}

/**
 * Agrupación de todos los comentarios del historial (de todas las
 * oportunidades) que comparten la misma etiqueta detectada, con su motivo,
 * usuario y fecha. A diferencia de `PipelineStage` (que solo considera la
 * última etiqueta de cada oportunidad), aquí se incluye cada registro del
 * historial completo.
 */
export interface EtiquetaStage {
  etiqueta: string;
  count: number;
  percentage: number;
  comentarios: ComentarioRef[];
}

export interface KpiSummary {
  totalOportunidades: number;
  montoTotal: number;
  montoOfertadoTotal: number;
  totalComentarios: number;
  promedioComentariosPorOportunidad: number;
  tasaGanada: number;
  tasaPerdida: number;
  tasaDescartada: number;
  tasaPostulada: number;
  tasaEnProceso: number;
  /** % de ganadas sobre las oportunidades ya resueltas (ganadas + perdidas + descartadas). */
  tasaExitoResueltas: number;
  oportunidadesSinSeguimiento: number;
  rangoFechas: { desde: Date | null; hasta: Date | null };
}

/**
 * Filtro rápido compartido entre los gráficos y la tabla de oportunidades,
 * para permitir hacer clic en un gráfico/KPI y filtrar el detalle.
 */
export type QuickFilterType =
  | "resultado"
  | "estadoSeguimiento"
  | "etiqueta"
  | "etiquetaComentario"
  | "asignado"
  | "organismo"
  | "lineaNegocio"
  | "sinSeguimiento"
  | "todas";

export interface QuickFilter {
  type: QuickFilterType;
  value: string;
  label: string;
}

export interface AnalysisResult {
  workbook: ParsedWorkbook;
  kpis: KpiSummary;
  resultadoSeguimiento: DistributionItem[];
  estadoSeguimiento: DistributionItem[];
  etiquetaActual: DistributionItem[];
  lineasNegocio: DistributionItem[];
  organismos: DistributionItem[];
  pipeline: PipelineStage[];
  etiquetasComentarios: EtiquetaStage[];
  rendimientoAsignados: AssigneePerformance[];
  actividadUsuarios: UserActivity[];
}
