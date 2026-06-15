import clsx from "clsx";

interface KpiCardProps {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "positive" | "negative" | "warning";
  onClick?: () => void;
  active?: boolean;
}

const toneStyles: Record<NonNullable<KpiCardProps["tone"]>, string> = {
  default: "text-slate-900",
  positive: "text-emerald-600",
  negative: "text-red-600",
  warning: "text-amber-600",
};

export default function KpiCard({ label, value, hint, tone = "default", onClick, active }: KpiCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={clsx(
        "print-section rounded-xl border bg-white p-4 text-left shadow-sm transition-colors",
        onClick && "cursor-pointer hover:border-brand-300 hover:shadow-md",
        !onClick && "cursor-default",
        active ? "border-brand-400 ring-2 ring-brand-200" : "border-slate-200"
      )}
    >
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p className={clsx("mt-1 text-2xl font-bold", toneStyles[tone])}>{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </button>
  );
}
