"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { DistributionItem } from "@/lib/types";
import { formatNumber, formatPercentage } from "@/lib/format";
import { colorForIndex } from "@/lib/colors";
import { EmptyState } from "./DistributionBarChart";

interface DistributionPieChartProps {
  data: DistributionItem[];
  maxItems?: number;
  height?: number;
  onItemClick?: (label: string) => void;
  activeLabel?: string | null;
  colorFn?: (label: string, index: number) => string;
}

export default function DistributionPieChart({
  data,
  maxItems = 6,
  height = 240,
  onItemClick,
  activeLabel,
  colorFn,
}: DistributionPieChartProps) {
  const sorted = [...data].sort((a, b) => b.count - a.count);
  const top = sorted.slice(0, maxItems);
  const rest = sorted.slice(maxItems);

  const items =
    rest.length > 0
      ? [
          ...top,
          {
            label: "Otros",
            count: rest.reduce((acc, i) => acc + i.count, 0),
            percentage: rest.reduce((acc, i) => acc + i.percentage, 0),
            totalMonto: rest.reduce((acc, i) => acc + i.totalMonto, 0),
            totalMontoOfertado: rest.reduce((acc, i) => acc + i.totalMontoOfertado, 0),
          },
        ]
      : top;

  if (items.length === 0) {
    return <EmptyState />;
  }

  const getColor = (label: string, idx: number) => (colorFn ? colorFn(label, idx) : colorForIndex(idx));
  const hasOtros = rest.length > 0;

  const handleClick = (label: string) => {
    if (!onItemClick) return;
    if (hasOtros && label === "Otros") return;
    onItemClick(label);
  };

  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row">
      <ResponsiveContainer width="100%" height={height} className="sm:!w-1/2">
        <PieChart>
          <Pie
            data={items}
            dataKey="count"
            nameKey="label"
            innerRadius="45%"
            outerRadius="80%"
            paddingAngle={1}
            onClick={onItemClick ? (entry: { label: string }) => handleClick(entry.label) : undefined}
            cursor={onItemClick ? "pointer" : undefined}
          >
            {items.map((item, idx) => {
              const isActive = activeLabel === item.label;
              const isDimmed = Boolean(activeLabel) && !isActive;
              return (
                <Cell
                  key={idx}
                  fill={getColor(item.label, idx)}
                  opacity={isDimmed ? 0.35 : 1}
                  stroke={isActive ? "#1e293b" : undefined}
                  strokeWidth={isActive ? 2 : undefined}
                />
              );
            })}
          </Pie>
          <Tooltip
            formatter={(value: number, _name, ctx) => {
              const item = ctx?.payload as DistributionItem;
              return [`${formatNumber(value)} (${formatPercentage(item.percentage)})`, item.label];
            }}
          />
        </PieChart>
      </ResponsiveContainer>
      <ul className="grid w-full gap-1.5 text-sm sm:w-1/2">
        {items.map((item, idx) => {
          const isActive = activeLabel === item.label;
          const isDimmed = Boolean(activeLabel) && !isActive;
          return (
            <li
              key={item.label}
              onClick={onItemClick ? () => handleClick(item.label) : undefined}
              className={`flex items-center justify-between gap-2 rounded px-1 -mx-1 ${
                onItemClick && !(hasOtros && item.label === "Otros") ? "cursor-pointer hover:bg-slate-50" : ""
              } ${isActive ? "bg-slate-100 font-semibold" : ""} ${isDimmed ? "opacity-50" : ""}`}
            >
              <span className="flex items-center gap-2 truncate">
                <span
                  className="inline-block h-2.5 w-2.5 flex-shrink-0 rounded-full"
                  style={{ backgroundColor: getColor(item.label, idx) }}
                />
                <span className="truncate text-slate-600">{item.label}</span>
              </span>
              <span className="flex-shrink-0 font-medium text-slate-800">
                {formatNumber(item.count)}{" "}
                <span className="text-slate-400">({formatPercentage(item.percentage)})</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
