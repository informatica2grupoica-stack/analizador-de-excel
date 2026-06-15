"use client";

import { useState } from "react";
import { EtiquetaStage } from "@/lib/types";
import { formatDateTime, formatNumber, formatPercentage } from "@/lib/format";
import { colorForIndex } from "@/lib/colors";

interface EtiquetaComentariosBoardProps {
  stages: EtiquetaStage[];
  onItemClick?: (etiqueta: string) => void;
  activeLabel?: string | null;
}

export default function EtiquetaComentariosBoard({
  stages,
  onItemClick,
  activeLabel,
}: EtiquetaComentariosBoardProps) {
  const [expanded, setExpanded] = useState<string | null>(null);

  if (stages.length === 0) {
    return <p className="text-sm text-slate-400">No se detectaron etiquetas en el historial de comentarios.</p>;
  }

  const totalComentarios = stages.reduce((acc, s) => acc + s.count, 0);
  const maxCount = Math.max(...stages.map((s) => s.count), 1);
  const masFrecuente = stages[0];

  return (
    <div>
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-100 px-3 py-2">
          <p className="text-xs uppercase tracking-wide text-slate-400">Etiquetas distintas</p>
          <p className="mt-1 text-xl font-bold text-slate-900">{formatNumber(stages.length)}</p>
        </div>
        <div className="rounded-lg border border-slate-100 px-3 py-2">
          <p className="text-xs uppercase tracking-wide text-slate-400">Comentarios clasificados</p>
          <p className="mt-1 text-xl font-bold text-slate-900">{formatNumber(totalComentarios)}</p>
        </div>
        <div className="rounded-lg border border-slate-100 px-3 py-2">
          <p className="text-xs uppercase tracking-wide text-slate-400">Etiqueta más frecuente</p>
          <p className="mt-1 truncate text-xl font-bold text-slate-900" title={masFrecuente.etiqueta}>
            {masFrecuente.etiqueta}
          </p>
          <p className="text-xs text-slate-400">
            {formatNumber(masFrecuente.count)} ({formatPercentage(masFrecuente.percentage)})
          </p>
        </div>
      </div>

      <div className="space-y-2">
        {stages.map((stage, idx) => {
          const isOpen = expanded === stage.etiqueta;
          const isActive = activeLabel === stage.etiqueta;
          return (
            <div
              key={stage.etiqueta}
              className={`rounded-lg border ${isActive ? "border-brand-300 ring-1 ring-brand-200" : "border-slate-100"}`}
            >
              <button
                onClick={() => setExpanded(isOpen ? null : stage.etiqueta)}
                className="flex w-full items-center gap-3 px-3 py-2 text-left"
              >
                <span
                  className="h-2.5 w-2.5 flex-shrink-0 rounded-full"
                  style={{ backgroundColor: colorForIndex(idx) }}
                />
                <span className="w-48 flex-shrink-0 truncate text-sm font-medium text-slate-700">
                  {stage.etiqueta}
                </span>
                <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="absolute inset-y-0 left-0 rounded-full"
                    style={{
                      width: `${(stage.count / maxCount) * 100}%`,
                      backgroundColor: colorForIndex(idx),
                    }}
                  />
                </div>
                <span className="w-24 flex-shrink-0 text-right text-sm font-semibold text-slate-800">
                  {formatNumber(stage.count)}{" "}
                  <span className="text-xs font-normal text-slate-400">
                    ({formatPercentage(stage.percentage)})
                  </span>
                </span>
                {onItemClick && (
                  <span
                    role="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onItemClick(stage.etiqueta);
                    }}
                    className={`flex-shrink-0 rounded-full border px-2 py-0.5 text-xs font-medium ${
                      isActive
                        ? "border-brand-300 bg-brand-50 text-brand-700"
                        : "border-slate-200 text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    {isActive ? "Filtrando" : "Filtrar"}
                  </span>
                )}
                <svg
                  className={`h-4 w-4 flex-shrink-0 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              {isOpen && (
                <div className="border-t border-slate-100 px-3 py-2">
                  <div className="thin-scrollbar max-h-72 overflow-y-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="text-slate-400">
                          <th className="py-1 pr-3 font-medium">Fecha</th>
                          <th className="py-1 pr-3 font-medium">Usuario</th>
                          <th className="py-1 pr-3 font-medium">Oportunidad</th>
                          <th className="py-1 pl-3 font-medium">Motivo</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stage.comentarios.map((c, i) => (
                          <tr key={i} className="border-t border-slate-100 align-top">
                            <td className="py-1.5 pr-3 whitespace-nowrap text-slate-500">
                              {formatDateTime(c.fecha)}
                            </td>
                            <td className="py-1.5 pr-3 whitespace-nowrap text-slate-600">
                              {c.codigoUsuario ? (
                                <span className="rounded bg-brand-100 px-1.5 py-0.5 font-mono text-[10px] text-brand-700">
                                  {c.codigoUsuario}
                                </span>
                              ) : (
                                c.usuarioRegistro || "—"
                              )}
                            </td>
                            <td className="py-1.5 pr-3 max-w-[220px] truncate text-slate-600" title={c.oportunidadNombre}>
                              <span className="font-mono text-[10px] text-slate-400">{c.oportunidadId}</span>{" "}
                              {c.oportunidadNombre}
                            </td>
                            <td className="py-1.5 pl-3 text-slate-600">{c.motivo || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
