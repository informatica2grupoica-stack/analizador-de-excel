"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DistributionItem } from "@/lib/types";
import { formatNumber, formatPercentage } from "@/lib/format";
import { colorForIndex } from "@/lib/colors";

interface DistributionBarChartProps {
  data: DistributionItem[];
  maxItems?: number;
  height?: number;
  onItemClick?: (label: string) => void;
  activeLabel?: string | null;
  colorFn?: (label: string, index: number) => string;
}

export default function DistributionBarChart({
  data,
  maxItems = 8,
  height = 280,
  onItemClick,
  activeLabel,
  colorFn,
}: DistributionBarChartProps) {
  const items = data.slice(0, maxItems);

  if (items.length === 0) {
    return <EmptyState />;
  }

  const getColor = (label: string, idx: number) => (colorFn ? colorFn(label, idx) : colorForIndex(idx));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={items} layout="vertical" margin={{ left: 16, right: 24, top: 4, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
        <YAxis
          type="category"
          dataKey="label"
          width={150}
          tick={{ fontSize: 12 }}
          interval={0}
        />
        <Tooltip
          formatter={(value: number, _name, ctx) => {
            const item = ctx?.payload as DistributionItem;
            return [`${formatNumber(value)} (${formatPercentage(item.percentage)})`, "Cantidad"];
          }}
        />
        <Bar
          dataKey="count"
          radius={[0, 4, 4, 0]}
          onClick={onItemClick ? (entry: { label: string }) => onItemClick(entry.label) : undefined}
          cursor={onItemClick ? "pointer" : undefined}
        >
          {items.map((item, idx) => {
            const isActive = activeLabel === item.label;
            const isDimmed = Boolean(activeLabel) && !isActive;
            return <Cell key={idx} fill={getColor(item.label, idx)} opacity={isDimmed ? 0.35 : 1} />;
          })}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function EmptyState() {
  return (
    <div className="flex h-40 items-center justify-center text-sm text-slate-400">
      Sin datos suficientes para mostrar este gráfico.
    </div>
  );
}
