import {
  AnalysisResult,
  AssigneePerformance,
  ComentarioRef,
  DistributionItem,
  EtiquetaStage,
  KpiSummary,
  Opportunity,
  ParsedWorkbook,
  PipelineStage,
  ResultadoKey,
  UserActivity,
} from "./types";

const RX_PERDIDA = /perdid/i;
const RX_GANADA = /adjudicad|ganad/i;
const RX_DESCARTADA = /descartad|revocad/i;
const RX_POSTULADA = /postulad|posible\s*adj/i;
const RX_SEGUIMIENTO = /seguimiento/i;

export const RESULTADO_LABELS: Record<ResultadoKey, string> = {
  ganada: "Ganada / Adjudicada",
  perdida: "Perdida",
  descartada: "Descartada",
  postulada: "Postulada (en espera)",
  en_proceso: "En proceso",
  sin_clasificar: "Sin clasificar",
};

/**
 * Clasifica el resultado real de seguimiento de una oportunidad.
 *
 * A diferencia de "Estado Oportunidad" (que refleja el estado global/externo
 * de la licitación), esta clasificación se basa en la columna "Etiqueta"
 * (con respaldo en la última etiqueta detectada en el historial de
 * comentarios) y en "Estado de seguimiento", que es lo que efectivamente
 * representa el trabajo realizado por el responsable de esta planilla.
 */
export function classifyResultado(opp: Opportunity): ResultadoKey {
  const etiqueta = (opp.etiqueta || opp.ultimaEtiquetaComentario || "").trim();
  const seguimiento = (opp.estadoSeguimiento || "").trim();

  if (RX_PERDIDA.test(seguimiento) || RX_PERDIDA.test(etiqueta)) return "perdida";
  if (RX_GANADA.test(etiqueta)) return "ganada";
  if (RX_DESCARTADA.test(etiqueta)) return "descartada";
  if (RX_POSTULADA.test(etiqueta)) return "postulada";
  if (RX_SEGUIMIENTO.test(seguimiento) || etiqueta) return "en_proceso";
  return "sin_clasificar";
}

export function resultadoLabel(opp: Opportunity): string {
  return RESULTADO_LABELS[classifyResultado(opp)];
}

function buildDistribution(
  opportunities: Opportunity[],
  keyFn: (opp: Opportunity) => string[] | string | null | undefined,
  emptyLabel = "Sin dato"
): DistributionItem[] {
  const buckets = new Map<string, { count: number; monto: number; ofertado: number }>();
  let totalAssignments = 0;

  for (const opp of opportunities) {
    const raw = keyFn(opp);
    const labels = Array.isArray(raw) ? raw : [raw];
    const cleanLabels = labels.map((l) => (l && l.trim() ? l.trim() : emptyLabel));

    for (const label of cleanLabels.length ? cleanLabels : [emptyLabel]) {
      const bucket = buckets.get(label) ?? { count: 0, monto: 0, ofertado: 0 };
      bucket.count += 1;
      bucket.monto += opp.monto;
      bucket.ofertado += opp.montoOfertado;
      buckets.set(label, bucket);
      totalAssignments += 1;
    }
  }

  return Array.from(buckets.entries())
    .map(([label, b]) => ({
      label,
      count: b.count,
      percentage: totalAssignments ? (b.count / totalAssignments) * 100 : 0,
      totalMonto: b.monto,
      totalMontoOfertado: b.ofertado,
    }))
    .sort((a, b) => b.count - a.count);
}

function pipelineSortKey(label: string): [number, string] {
  const match = label.match(/^(\d+)/);
  const num = match ? parseInt(match[1], 10) : Number.POSITIVE_INFINITY;
  return [num, label];
}

function buildPipeline(opportunities: Opportunity[]): PipelineStage[] {
  const buckets = new Map<string, { count: number; items: { id: string; nombre: string }[] }>();

  for (const opp of opportunities) {
    const label = opp.ultimaEtiquetaComentario ?? "Sin etiqueta registrada";
    const bucket = buckets.get(label) ?? { count: 0, items: [] };
    bucket.count += 1;
    bucket.items.push({ id: opp.id, nombre: opp.nombre });
    buckets.set(label, bucket);
  }

  const total = opportunities.length;

  return Array.from(buckets.entries())
    .map(([etiqueta, b]) => ({
      etiqueta,
      count: b.count,
      percentage: total ? (b.count / total) * 100 : 0,
      oportunidades: b.items,
    }))
    .sort((a, b) => {
      const [na, la] = pipelineSortKey(a.etiqueta);
      const [nb, lb] = pipelineSortKey(b.etiqueta);
      if (na !== nb) return na - nb;
      return la.localeCompare(lb);
    });
}

/**
 * Agrupa TODOS los comentarios del historial (de todas las oportunidades)
 * por la etiqueta detectada en cada uno, incluyendo su motivo, usuario y
 * fecha. Permite ver qué se dijo cada vez que una oportunidad pasó por una
 * etapa/etiqueta determinada, no solo la última.
 */
function buildEtiquetasComentarios(opportunities: Opportunity[]): EtiquetaStage[] {
  const buckets = new Map<string, ComentarioRef[]>();
  let total = 0;

  for (const opp of opportunities) {
    for (const c of opp.comentarios) {
      const etiqueta = c.etiqueta?.trim();
      if (!etiqueta) continue;

      const list = buckets.get(etiqueta) ?? [];
      list.push({
        oportunidadId: opp.id,
        oportunidadNombre: opp.nombre,
        fecha: c.fecha,
        usuarioRegistro: c.usuarioRegistro,
        codigoUsuario: c.codigoUsuario,
        motivo: c.motivo,
      });
      buckets.set(etiqueta, list);
      total += 1;
    }
  }

  return Array.from(buckets.entries())
    .map(([etiqueta, comentarios]) => ({
      etiqueta,
      count: comentarios.length,
      percentage: total ? (comentarios.length / total) * 100 : 0,
      comentarios: [...comentarios].sort((a, b) => {
        if (!a.fecha || !b.fecha) return 0;
        return b.fecha.getTime() - a.fecha.getTime();
      }),
    }))
    .sort((a, b) => b.count - a.count);
}

function buildAssigneePerformance(opportunities: Opportunity[]): AssigneePerformance[] {
  const buckets = new Map<string, AssigneePerformance>();

  for (const opp of opportunities) {
    const key = opp.asignado || "Sin asignar";
    const bucket: AssigneePerformance =
      buckets.get(key) ??
      {
        asignado: key,
        total: 0,
        ganadas: 0,
        perdidas: 0,
        descartadas: 0,
        postuladas: 0,
        enProceso: 0,
        sinClasificar: 0,
        tasaGanada: 0,
        tasaDescarte: 0,
        montoTotal: 0,
        montoOfertadoTotal: 0,
      };

    bucket.total += 1;
    bucket.montoTotal += opp.monto;
    bucket.montoOfertadoTotal += opp.montoOfertado;

    switch (classifyResultado(opp)) {
      case "ganada":
        bucket.ganadas += 1;
        break;
      case "perdida":
        bucket.perdidas += 1;
        break;
      case "descartada":
        bucket.descartadas += 1;
        break;
      case "postulada":
        bucket.postuladas += 1;
        break;
      case "en_proceso":
        bucket.enProceso += 1;
        break;
      default:
        bucket.sinClasificar += 1;
    }

    buckets.set(key, bucket);
  }

  return Array.from(buckets.values())
    .map((b) => ({
      ...b,
      tasaGanada: b.total ? (b.ganadas / b.total) * 100 : 0,
      tasaDescarte: b.total ? (b.descartadas / b.total) * 100 : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

function buildUserActivity(opportunities: Opportunity[]): UserActivity[] {
  const buckets = new Map<string, UserActivity>();

  for (const opp of opportunities) {
    const seenInThisOpp = new Set<string>();

    for (const comentario of opp.comentarios) {
      const usuario = comentario.usuarioRegistro || "Sin identificar";
      const bucket: UserActivity =
        buckets.get(usuario) ??
        {
          usuario,
          totalComentarios: 0,
          oportunidadesTocadas: 0,
          primeraActividad: null,
          ultimaActividad: null,
          etiquetasAplicadas: {},
        };

      bucket.totalComentarios += 1;

      if (comentario.fecha) {
        if (!bucket.primeraActividad || comentario.fecha < bucket.primeraActividad) {
          bucket.primeraActividad = comentario.fecha;
        }
        if (!bucket.ultimaActividad || comentario.fecha > bucket.ultimaActividad) {
          bucket.ultimaActividad = comentario.fecha;
        }
      }

      if (comentario.etiqueta) {
        bucket.etiquetasAplicadas[comentario.etiqueta] =
          (bucket.etiquetasAplicadas[comentario.etiqueta] ?? 0) + 1;
      }

      if (!seenInThisOpp.has(usuario)) {
        bucket.oportunidadesTocadas += 1;
        seenInThisOpp.add(usuario);
      }

      buckets.set(usuario, bucket);
    }
  }

  return Array.from(buckets.values()).sort((a, b) => b.totalComentarios - a.totalComentarios);
}

function buildKpis(opportunities: Opportunity[]): KpiSummary {
  const total = opportunities.length;
  let montoTotal = 0;
  let montoOfertadoTotal = 0;
  let totalComentarios = 0;
  let ganadas = 0;
  let perdidas = 0;
  let descartadas = 0;
  let postuladas = 0;
  let enProceso = 0;
  let sinSeguimiento = 0;
  let desde: Date | null = null;
  let hasta: Date | null = null;

  for (const opp of opportunities) {
    montoTotal += opp.monto;
    montoOfertadoTotal += opp.montoOfertado;
    totalComentarios += opp.comentarios.length;

    if (opp.comentarios.length === 0) sinSeguimiento += 1;

    switch (classifyResultado(opp)) {
      case "ganada":
        ganadas += 1;
        break;
      case "perdida":
        perdidas += 1;
        break;
      case "descartada":
        descartadas += 1;
        break;
      case "postulada":
        postuladas += 1;
        break;
      case "en_proceso":
        enProceso += 1;
        break;
      default:
        break;
    }

    for (const c of opp.comentarios) {
      if (!c.fecha) continue;
      if (!desde || c.fecha < desde) desde = c.fecha;
      if (!hasta || c.fecha > hasta) hasta = c.fecha;
    }
  }

  const resueltas = ganadas + perdidas + descartadas;

  return {
    totalOportunidades: total,
    montoTotal,
    montoOfertadoTotal,
    totalComentarios,
    promedioComentariosPorOportunidad: total ? totalComentarios / total : 0,
    tasaGanada: total ? (ganadas / total) * 100 : 0,
    tasaPerdida: total ? (perdidas / total) * 100 : 0,
    tasaDescartada: total ? (descartadas / total) * 100 : 0,
    tasaPostulada: total ? (postuladas / total) * 100 : 0,
    tasaEnProceso: total ? (enProceso / total) * 100 : 0,
    tasaExitoResueltas: resueltas ? (ganadas / resueltas) * 100 : 0,
    oportunidadesSinSeguimiento: sinSeguimiento,
    rangoFechas: { desde, hasta },
  };
}

export function analyzeWorkbook(workbook: ParsedWorkbook): AnalysisResult {
  const { opportunities } = workbook;

  return {
    workbook,
    kpis: buildKpis(opportunities),
    resultadoSeguimiento: buildDistribution(opportunities, (o) => resultadoLabel(o)),
    estadoSeguimiento: buildDistribution(opportunities, (o) => o.estadoSeguimiento),
    etiquetaActual: buildDistribution(opportunities, (o) => o.etiqueta),
    lineasNegocio: buildDistribution(opportunities, (o) => o.lineasNegocio, "Sin clasificar"),
    organismos: buildDistribution(opportunities, (o) => o.organismo),
    pipeline: buildPipeline(opportunities),
    etiquetasComentarios: buildEtiquetasComentarios(opportunities),
    rendimientoAsignados: buildAssigneePerformance(opportunities),
    actividadUsuarios: buildUserActivity(opportunities),
  };
}
