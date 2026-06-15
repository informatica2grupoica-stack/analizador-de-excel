"use client";

import { useState } from "react";
import { PipelineStage } from "@/lib/types";
import { formatNumber, formatPercentage } from "@/lib/format";
import { colorForIndex } from "@/lib/colors";

interface PipelineBoardProps {
  stages: PipelineStage[];
}

export default function PipelineBoard({ stages }: PipelineBoardProps) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const maxCount = Math.max(...stages.map((s) => s.count), 1);

  return (
    <div className="space-y-2">
      {stages.map((stage, idx) => {
        const isOpen = expanded === stage.etiqueta;
        return (
          <div key={stage.etiqueta} className="rounded-lg border border-slate-100">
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
                <ul className="thin-scrollbar max-h-48 space-y-1 overflow-y-auto text-sm">
                  {stage.oportunidades.map((o) => (
                    <li key={o.id} className="flex gap-2 text-slate-600">
                      <span className="flex-shrink-0 font-mono text-xs text-slate-400">{o.id}</span>
                      <span className="truncate">{o.nombre}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
