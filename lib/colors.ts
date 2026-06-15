export const CHART_COLORS = [
  "#3a63f5",
  "#22c55e",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#06b6d4",
  "#ec4899",
  "#84cc16",
  "#64748b",
  "#0ea5e9",
  "#f97316",
  "#14b8a6",
];

export function colorForIndex(index: number): string {
  return CHART_COLORS[index % CHART_COLORS.length];
}

/** Colores fijos por resultado de seguimiento, para mantener consistencia entre gráficos. */
export const RESULTADO_COLORS: Record<string, string> = {
  "Ganada / Adjudicada": "#22c55e",
  Perdida: "#ef4444",
  Descartada: "#94a3b8",
  "Postulada (en espera)": "#f59e0b",
  "En proceso": "#3a63f5",
  "Sin clasificar": "#cbd5e1",
};

export function colorForResultado(label: string, fallbackIndex: number): string {
  return RESULTADO_COLORS[label] ?? colorForIndex(fallbackIndex);
}
