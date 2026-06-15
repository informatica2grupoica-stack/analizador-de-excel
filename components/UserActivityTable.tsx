import { UserActivity } from "@/lib/types";
import { formatDateTime, formatNumber } from "@/lib/format";

interface UserActivityTableProps {
  data: UserActivity[];
}

export default function UserActivityTable({ data }: UserActivityTableProps) {
  if (data.length === 0) {
    return <p className="text-sm text-slate-400">No se detectaron registros de seguimiento.</p>;
  }

  return (
    <div className="thin-scrollbar overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400">
            <th className="py-2 pr-3 font-medium">Usuario</th>
            <th className="py-2 pr-3 font-medium text-right">Registros</th>
            <th className="py-2 pr-3 font-medium text-right">Oportunidades</th>
            <th className="py-2 pr-3 font-medium">Primera actividad</th>
            <th className="py-2 pr-3 font-medium">Última actividad</th>
            <th className="py-2 pl-3 font-medium">Etiquetas más usadas</th>
          </tr>
        </thead>
        <tbody>
          {data.map((row) => {
            const topEtiquetas = Object.entries(row.etiquetasAplicadas)
              .sort((a, b) => b[1] - a[1])
              .slice(0, 3)
              .map(([label, count]) => `${label} (${count})`)
              .join(", ");

            return (
              <tr key={row.usuario} className="border-b border-slate-100 last:border-0 align-top">
                <td className="py-2 pr-3 font-medium text-slate-700">{row.usuario}</td>
                <td className="py-2 pr-3 text-right">{formatNumber(row.totalComentarios)}</td>
                <td className="py-2 pr-3 text-right">{formatNumber(row.oportunidadesTocadas)}</td>
                <td className="py-2 pr-3 text-slate-500">{formatDateTime(row.primeraActividad)}</td>
                <td className="py-2 pr-3 text-slate-500">{formatDateTime(row.ultimaActividad)}</td>
                <td className="py-2 pl-3 text-xs text-slate-500">{topEtiquetas || "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
