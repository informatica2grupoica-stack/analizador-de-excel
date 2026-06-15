import clsx from "clsx";

interface KpiCardProps {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "positive" | "negative" | "warning";
}

const toneStyles: Record<NonNullable<KpiCardProps["tone"]>, string> = {
  default: "text-slate-900",
  positive: "text-emerald-600",
  negative: "text-red-600",
  warning: "text-amber-600",
};

export default function KpiCard({ label, value, hint, tone = "default" }: KpiCardProps) {
  return (
    <div className="print-section rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p className={clsx("mt-1 text-2xl font-bold", toneStyles[tone])}>{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}
