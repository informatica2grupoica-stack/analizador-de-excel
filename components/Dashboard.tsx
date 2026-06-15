"use client";

import { useRef, useState } from "react";
import { AnalysisResult, QuickFilter, QuickFilterType } from "@/lib/types";
import { formatCurrency, formatDate, formatNumber, formatPercentage } from "@/lib/format";
import { colorForResultado } from "@/lib/colors";
import { RESULTADO_LABELS } from "@/lib/analytics";
import KpiCard from "./KpiCard";
import SectionCard from "./SectionCard";
import DistributionBarChart from "./charts/DistributionBarChart";
import DistributionPieChart from "./charts/DistributionPieChart";
import PipelineBoard from "./PipelineBoard";
import EtiquetaComentariosBoard from "./EtiquetaComentariosBoard";
import AssigneeTable from "./AssigneeTable";
import UserActivityTable from "./UserActivityTable";
import OpportunitiesTable from "./OpportunitiesTable";

interface DashboardProps {
  result: AnalysisResult;
  onReset: () => void;
}

export default function Dashboard({ result, onReset }: DashboardProps) {
  const { workbook, kpis } = result;
  const [quickFilter, setQuickFilter] = useState<QuickFilter | null>(null);
  const detalleRef = useRef<HTMLDivElement | null>(null);

  const generadoEl = new Intl.DateTimeFormat("es-CL", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date());

  const scrollToDetalle = () => {
    detalleRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const applyFilter = (filter: QuickFilter | null) => {
    setQuickFilter((current) => {
      if (filter === null) return null;
      if (current && current.type === filter.type && current.value === filter.value) return null;
      return filter;
    });
    scrollToDetalle();
  };

  const toggleFilter = (type: QuickFilterType, value: string) => {
    applyFilter({ type, value, label: type });
  };

  const showAll = () => applyFilter(null);

  const activeLabel = (type: QuickFilterType) => (quickFilter?.type === type ? quickFilter.value : null);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Informe de Seguimiento de Oportunidades</h1>
          <p className="text-sm text-slate-500">
            Archivo: <span className="font-medium text-slate-700">{workbook.fileName}</span> · Hoja:{" "}
            <span className="font-medium text-slate-700">{workbook.sheetName}</span> ·{" "}
            {formatNumber(workbook.opportunities.length)} oportunidades
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onReset}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Cargar otro archivo
          </button>
          <button
            onClick={() => window.print()}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            Imprimir informe
          </button>
        </div>
      </header>

      <div className="print-only mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Informe de Seguimiento de Oportunidades</h1>
        <p className="text-sm text-slate-500">
          Archivo: {workbook.fileName} · Hoja: {workbook.sheetName} · Generado el {generadoEl}
        </p>
      </div>

      {workbook.missingHeaders.length > 0 && (
        <div className="no-print mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          No se encontraron algunas columnas esperadas en el archivo (
          {workbook.missingHeaders.join(", ")}). El análisis continúa con la información
          disponible.
        </div>
      )}

      <p className="no-print mb-3 text-xs text-slate-400">
        Haz clic en cualquier indicador, gráfico o etiqueta para ver el detalle de las oportunidades correspondientes
        más abajo.
      </p>

      {/* KPIs principales, basados en Resultado de seguimiento */}
      <div className="mb-2 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <KpiCard
          label="Oportunidades"
          value={formatNumber(kpis.totalOportunidades)}
          hint="Ver todas"
          active={quickFilter === null}
          onClick={showAll}
        />
        <KpiCard
          label="Ganadas / Adjudicadas"
          value={formatPercentage(kpis.tasaGanada)}
          tone="positive"
          active={activeLabel("resultado") === RESULTADO_LABELS.ganada}
          onClick={() => toggleFilter("resultado", RESULTADO_LABELS.ganada)}
        />
        <KpiCard
          label="Perdidas"
          value={formatPercentage(kpis.tasaPerdida)}
          tone="negative"
          active={activeLabel("resultado") === RESULTADO_LABELS.perdida}
          onClick={() => toggleFilter("resultado", RESULTADO_LABELS.perdida)}
        />
        <KpiCard
          label="Descartadas"
          value={formatPercentage(kpis.tasaDescartada)}
          active={activeLabel("resultado") === RESULTADO_LABELS.descartada}
          onClick={() => toggleFilter("resultado", RESULTADO_LABELS.descartada)}
        />
        <KpiCard
          label="Postuladas (en espera)"
          value={formatPercentage(kpis.tasaPostulada)}
          tone="warning"
          active={activeLabel("resultado") === RESULTADO_LABELS.postulada}
          onClick={() => toggleFilter("resultado", RESULTADO_LABELS.postulada)}
        />
        <KpiCard
          label="En proceso"
          value={formatPercentage(kpis.tasaEnProceso)}
          active={activeLabel("resultado") === RESULTADO_LABELS.en_proceso}
          onClick={() => toggleFilter("resultado", RESULTADO_LABELS.en_proceso)}
        />
        <KpiCard
          label="% éxito (resueltas)"
          value={formatPercentage(kpis.tasaExitoResueltas)}
          tone="positive"
          hint="Ganadas sobre ganadas + perdidas + descartadas"
        />
        <KpiCard label="Monto total" value={formatCurrency(kpis.montoTotal)} />
        <KpiCard label="Monto ofertado" value={formatCurrency(kpis.montoOfertadoTotal)} />
        <KpiCard
          label="Sin seguimiento"
          value={formatNumber(kpis.oportunidadesSinSeguimiento)}
          tone={kpis.oportunidadesSinSeguimiento > 0 ? "warning" : "default"}
          hint="Oportunidades sin comentarios registrados"
          active={quickFilter?.type === "sinSeguimiento"}
          onClick={() => toggleFilter("sinSeguimiento", "Sin comentarios de seguimiento")}
        />
      </div>

      {kpis.rangoFechas.desde && kpis.rangoFechas.hasta && (
        <p className="mb-6 text-xs text-slate-400">
          Período de actividad registrado: {formatDate(kpis.rangoFechas.desde)} —{" "}
          {formatDate(kpis.rangoFechas.hasta)}
        </p>
      )}

      {/* Resultado de seguimiento: el indicador principal de desempeño */}
      <div className="mb-6">
        <SectionCard
          title="Resultado de seguimiento"
          subtitle="Clasificación del estado real de cada oportunidad según la columna 'Etiqueta' y 'Estado de seguimiento'. Haz clic en una porción para ver el detalle."
        >
          <DistributionPieChart
            data={result.resultadoSeguimiento}
            maxItems={6}
            height={280}
            colorFn={colorForResultado}
            activeLabel={activeLabel("resultado")}
            onItemClick={(label) => toggleFilter("resultado", label)}
          />
        </SectionCard>
      </div>

      {/* Etapa actual y estado de seguimiento */}
      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <SectionCard
          title="Etapa actual detallada"
          subtitle="Columna 'Etiqueta' del archivo original. Haz clic en una barra para ver el detalle."
        >
          <DistributionBarChart
            data={result.etiquetaActual}
            maxItems={10}
            activeLabel={activeLabel("etiqueta")}
            onItemClick={(label) => toggleFilter("etiqueta", label)}
          />
        </SectionCard>
        <SectionCard
          title="Estado de seguimiento"
          subtitle="Valores registrados en la columna 'Estado de seguimiento'. Haz clic en una barra para ver el detalle."
        >
          <DistributionBarChart
            data={result.estadoSeguimiento}
            maxItems={10}
            activeLabel={activeLabel("estadoSeguimiento")}
            onItemClick={(label) => toggleFilter("estadoSeguimiento", label)}
          />
        </SectionCard>
      </div>

      {/* Pipeline */}
      <div className="mb-6">
        <SectionCard
          title="Pipeline de etiquetas (última etapa por comentario)"
          subtitle="Etapa más reciente detectada en el historial de seguimiento de cada oportunidad"
        >
          <PipelineBoard stages={result.pipeline} />
        </SectionCard>
      </div>

      {/* Etiquetas y comentarios del historial completo */}
      <div className="mb-6">
        <SectionCard
          title="Etiquetas y comentarios"
          subtitle="Todas las etiquetas detectadas en el historial de comentarios, con el motivo, usuario y fecha de cada registro. Haz clic en 'Filtrar' para ver las oportunidades correspondientes."
        >
          <EtiquetaComentariosBoard
            stages={result.etiquetasComentarios}
            activeLabel={activeLabel("etiquetaComentario")}
            onItemClick={(etiqueta) => toggleFilter("etiquetaComentario", etiqueta)}
          />
        </SectionCard>
      </div>

      {/* Líneas de negocio y organismos */}
      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <SectionCard title="Líneas de negocio" subtitle="Oportunidades por línea (una oportunidad puede tener varias). Haz clic para ver el detalle.">
          <DistributionBarChart
            data={result.lineasNegocio}
            maxItems={10}
            activeLabel={activeLabel("lineaNegocio")}
            onItemClick={(label) => toggleFilter("lineaNegocio", label)}
          />
        </SectionCard>
        <SectionCard title="Principales organismos / clientes" subtitle="Top organismos por cantidad de oportunidades. Haz clic para ver el detalle.">
          <DistributionBarChart
            data={result.organismos}
            maxItems={10}
            activeLabel={activeLabel("organismo")}
            onItemClick={(label) => toggleFilter("organismo", label)}
          />
        </SectionCard>
      </div>

      {/* Rendimiento por asignado */}
      <div className="mb-6">
        <SectionCard
          title="Rendimiento por asignado"
          subtitle="Resultados agrupados por responsable, según 'Resultado de seguimiento' (no según 'Estado Oportunidad')"
        >
          <AssigneeTable data={result.rendimientoAsignados} />
        </SectionCard>
      </div>

      {/* Actividad de usuarios */}
      <div className="mb-6 print-page-break">
        <SectionCard
          title="Actividad de seguimiento por usuario"
          subtitle="Basado en los registros del historial de comentarios"
        >
          <UserActivityTable data={result.actividadUsuarios} />
        </SectionCard>
      </div>

      {/* Detalle de oportunidades */}
      <div ref={detalleRef} className="mb-6 print-page-break">
        <SectionCard
          title="Detalle de oportunidades"
          subtitle="Haz clic en una fila para ver el historial completo de seguimiento (etiqueta, motivo y usuario por comentario)"
        >
          <OpportunitiesTable
            opportunities={workbook.opportunities}
            quickFilter={quickFilter}
            onClearFilter={() => setQuickFilter(null)}
          />
        </SectionCard>
      </div>

      <footer className="mt-10 border-t border-slate-200 pt-4 text-center text-xs text-slate-400">
        Informe generado automáticamente · {generadoEl}
      </footer>
    </div>
  );
}
