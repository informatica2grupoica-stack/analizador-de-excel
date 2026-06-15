"use client";

import { Fragment, useMemo, useState } from "react";
import { Opportunity, QuickFilter, ResultadoKey } from "@/lib/types";
import { formatCurrency, formatDate, formatDateTime, formatNumber } from "@/lib/format";
import { classifyResultado, RESULTADO_LABELS } from "@/lib/analytics";

interface OpportunitiesTableProps {
  opportunities: Opportunity[];
  quickFilter?: QuickFilter | null;
  onClearFilter?: () => void;
}

const QUICK_FILTER_TYPE_LABELS: Record<QuickFilter["type"], string> = {
  resultado: "Resultado de seguimiento",
  estadoSeguimiento: "Estado de seguimiento",
  etiqueta: "Etapa actual",
  estadoOportunidad: "Estado de la oportunidad",
  asignado: "Asignado",
  organismo: "Organismo",
  lineaNegocio: "Línea de negocio",
};

function uniqueSorted(values: (string | null | undefined)[]): string[] {
  const set = new Set(values.map((v) => (v && v.trim() ? v.trim() : "")).filter(Boolean));
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

function matchesQuickFilter(o: Opportunity, filter: QuickFilter): boolean {
  switch (filter.type) {
    case "resultado":
      return RESULTADO_LABELS[classifyResultado(o)] === filter.value;
    case "estadoSeguimiento":
      return (o.estadoSeguimiento || "Sin dato") === filter.value;
    case "estadoOportunidad":
      return (o.estadoOportunidad || "Sin dato") === filter.value;
    case "etiqueta":
      return (o.etiqueta || "Sin dato") === filter.value;
    case "asignado":
      return (o.asignado || "Sin dato") === filter.value;
    case "organismo":
      return (o.organismo || "Sin dato") === filter.value;
    case "lineaNegocio":
      return o.lineasNegocio.includes(filter.value);
    default:
      return true;
  }
}

export default function OpportunitiesTable({ opportunities, quickFilter, onClearFilter }: OpportunitiesTableProps) {
  const [search, setSearch] = useState("");
  const [estadoFilter, setEstadoFilter] = useState("");
  const [asignadoFilter, setAsignadoFilter] = useState("");
  const [etiquetaFilter, setEtiquetaFilter] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const estados = useMemo(() => uniqueSorted(opportunities.map((o) => o.estadoOportunidad)), [opportunities]);
  const asignados = useMemo(() => uniqueSorted(opportunities.map((o) => o.asignado)), [opportunities]);
  const etiquetas = useMemo(
    () => uniqueSorted(opportunities.map((o) => o.ultimaEtiquetaComentario)),
    [opportunities]
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return opportunities.filter((o) => {
      if (estadoFilter && o.estadoOportunidad !== estadoFilter) return false;
      if (asignadoFilter && o.asignado !== asignadoFilter) return false;
      if (etiquetaFilter && (o.ultimaEtiquetaComentario ?? "") !== etiquetaFilter) return false;
      if (quickFilter && !matchesQuickFilter(o, quickFilter)) return false;
      if (term) {
        const haystack = `${o.id} ${o.nombre} ${o.organismo}`.toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });
  }, [opportunities, search, estadoFilter, asignadoFilter, etiquetaFilter, quickFilter]);

  return (
    <div>
      {quickFilter && (
        <div className="no-print mb-3 flex items-center gap-2 rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-sm text-brand-700">
          <span>
            Filtro activo ({QUICK_FILTER_TYPE_LABELS[quickFilter.type]}):{" "}
            <span className="font-semibold">{quickFilter.value}</span>
          </span>
          {onClearFilter && (
            <button
              onClick={onClearFilter}
              className="ml-auto rounded-full border border-brand-200 bg-white px-2 py-0.5 text-xs font-medium text-brand-600 hover:bg-brand-100"
            >
              Quitar filtro ✕
            </button>
          )}
        </div>
      )}
      <div className="no-print mb-4 flex flex-wrap gap-2">
        <input
          type="text"
          placeholder="Buscar por ID, nombre u organismo…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="min-w-[220px] flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-brand-400 focus:outline-none"
        />
        <select
          value={estadoFilter}
          onChange={(e) => setEstadoFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-brand-400 focus:outline-none"
        >
          <option value="">Estado oportunidad: todos</option>
          {estados.map((e) => (
            <option key={e} value={e}>
              {e}
            </option>
          ))}
        </select>
        <select
          value={asignadoFilter}
          onChange={(e) => setAsignadoFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-brand-400 focus:outline-none"
        >
          <option value="">Asignado: todos</option>
          {asignados.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
        <select
          value={etiquetaFilter}
          onChange={(e) => setEtiquetaFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-brand-400 focus:outline-none"
        >
          <option value="">Etapa pipeline: todas</option>
          {etiquetas.map((e) => (
            <option key={e} value={e}>
              {e}
            </option>
          ))}
        </select>
      </div>

      <p className="no-print mb-2 text-xs text-slate-400">
        Mostrando {formatNumber(filtered.length)} de {formatNumber(opportunities.length)} oportunidades
      </p>

      <div className="thin-scrollbar overflow-x-auto">
        <table className="w-full min-w-[920px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400">
              <th className="py-2 pr-3 font-medium">ID</th>
              <th className="py-2 pr-3 font-medium">Nombre</th>
              <th className="py-2 pr-3 font-medium">Organismo</th>
              <th className="py-2 pr-3 font-medium">Resultado</th>
              <th className="py-2 pr-3 font-medium">Estado oportunidad</th>
              <th className="py-2 pr-3 font-medium">Asignado</th>
              <th className="py-2 pr-3 font-medium">Etapa actual</th>
              <th className="py-2 pr-3 font-medium text-right">Monto</th>
              <th className="py-2 pr-3 font-medium text-right">M. Ofertado</th>
              <th className="py-2 pr-3 font-medium">Cierre</th>
              <th className="py-2 pl-3 font-medium text-right">Seguimientos</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((o) => {
              const isOpen = expandedId === o.id;
              return (
                <Fragment key={o.id}>
                  <tr
                    onClick={() => setExpandedId(isOpen ? null : o.id)}
                    className="cursor-pointer border-b border-slate-100 hover:bg-slate-50"
                  >
                    <td className="py-2 pr-3 font-mono text-xs text-slate-500">{o.id}</td>
                    <td className="py-2 pr-3 max-w-[260px] truncate font-medium text-slate-700" title={o.nombre}>
                      {o.nombre}
                    </td>
                    <td className="py-2 pr-3 max-w-[180px] truncate text-slate-500" title={o.organismo}>
                      {o.organismo}
                    </td>
                    <td className="py-2 pr-3">
                      <ResultadoBadge opportunity={o} />
                    </td>
                    <td className="py-2 pr-3 text-slate-500">
                      <span className="inline-block rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                        {o.estadoOportunidad || "Sin estado"}
                      </span>
                    </td>
                    <td className="py-2 pr-3 text-slate-500">{o.asignado || "—"}</td>
                    <td className="py-2 pr-3 text-slate-500">{o.ultimaEtiquetaComentario || "—"}</td>
                    <td className="py-2 pr-3 text-right">{formatCurrency(o.monto)}</td>
                    <td className="py-2 pr-3 text-right">{formatCurrency(o.montoOfertado)}</td>
                    <td className="py-2 pr-3 text-slate-500">{formatDate(o.cierre)}</td>
                    <td className="py-2 pl-3 text-right">{formatNumber(o.comentarios.length)}</td>
                  </tr>
                  {isOpen && (
                    <tr className="border-b border-slate-100 bg-slate-50">
                      <td colSpan={11} className="px-3 py-3">
                        <CommentTimeline opportunity={o} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const RESULTADO_BADGE_TONE: Record<ResultadoKey, string> = {
  ganada: "bg-emerald-100 text-emerald-700",
  perdida: "bg-red-100 text-red-700",
  descartada: "bg-slate-200 text-slate-600",
  postulada: "bg-amber-100 text-amber-700",
  en_proceso: "bg-brand-100 text-brand-700",
  sin_clasificar: "bg-slate-100 text-slate-500",
};

function ResultadoBadge({ opportunity }: { opportunity: Opportunity }) {
  const resultado = classifyResultado(opportunity);
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${RESULTADO_BADGE_TONE[resultado]}`}>
      {RESULTADO_LABELS[resultado]}
    </span>
  );
}

function CommentTimeline({ opportunity }: { opportunity: Opportunity }) {
  if (opportunity.comentarios.length === 0) {
    return <p className="text-sm text-slate-400">Esta oportunidad no tiene comentarios de seguimiento.</p>;
  }

  return (
    <div className="thin-scrollbar max-h-72 overflow-y-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="text-slate-400">
            <th className="py-1 pr-3 font-medium">Fecha</th>
            <th className="py-1 pr-3 font-medium">Usuario</th>
            <th className="py-1 pr-3 font-medium">Código</th>
            <th className="py-1 pr-3 font-medium">Etiqueta</th>
            <th className="py-1 pl-3 font-medium">Motivo</th>
          </tr>
        </thead>
        <tbody>
          {opportunity.comentarios.map((c, idx) => (
            <tr key={idx} className="border-t border-slate-200/70 align-top">
              <td className="py-1.5 pr-3 whitespace-nowrap text-slate-500">{formatDateTime(c.fecha)}</td>
              <td className="py-1.5 pr-3 whitespace-nowrap text-slate-600">{c.usuarioRegistro || "—"}</td>
              <td className="py-1.5 pr-3 whitespace-nowrap">
                {c.codigoUsuario ? (
                  <span className="rounded bg-brand-100 px-1.5 py-0.5 font-mono text-[10px] text-brand-700">
                    {c.codigoUsuario}
                  </span>
                ) : (
                  "—"
                )}
              </td>
              <td className="py-1.5 pr-3 whitespace-nowrap font-medium text-slate-700">
                {c.etiqueta || "—"}
              </td>
              <td className="py-1.5 pl-3 text-slate-600">{c.motivo || "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
