import { AssigneePerformance } from "@/lib/types";
import { formatCurrency, formatNumber, formatPercentage } from "@/lib/format";

interface AssigneeTableProps {
  data: AssigneePerformance[];
}

export default function AssigneeTable({ data }: AssigneeTableProps) {
  if (data.length === 0) {
    return <p className="text-sm text-slate-400">Sin datos de asignación.</p>;
  }

  return (
    <div className="thin-scrollbar overflow-x-auto">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-400">
            <th className="py-2 pr-3 font-medium">Asignado</th>
            <th className="py-2 pr-3 font-medium text-right">Total</th>
            <th className="py-2 pr-3 font-medium text-right">Ganadas</th>
            <th className="py-2 pr-3 font-medium text-right">Perdidas</th>
            <th className="py-2 pr-3 font-medium text-right">Descartadas</th>
            <th className="py-2 pr-3 font-medium text-right">Postuladas</th>
            <th className="py-2 pr-3 font-medium text-right">En proceso</th>
            <th className="py-2 pr-3 font-medium text-right">% Ganadas</th>
            <th className="py-2 pr-3 font-medium text-right">% Descarte</th>
            <th className="py-2 pr-3 font-medium text-right">Monto total</th>
            <th className="py-2 pl-3 font-medium text-right">Monto ofertado</th>
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={row.asignado} className="border-b border-slate-100 last:border-0">
              <td className="py-2 pr-3 font-medium text-slate-700">{row.asignado}</td>
              <td className="py-2 pr-3 text-right">{formatNumber(row.total)}</td>
              <td className="py-2 pr-3 text-right text-emerald-600">{formatNumber(row.ganadas)}</td>
              <td className="py-2 pr-3 text-right text-red-600">{formatNumber(row.perdidas)}</td>
              <td className="py-2 pr-3 text-right text-slate-500">{formatNumber(row.descartadas)}</td>
              <td className="py-2 pr-3 text-right text-amber-600">{formatNumber(row.postuladas)}</td>
              <td className="py-2 pr-3 text-right text-brand-600">{formatNumber(row.enProceso)}</td>
              <td className="py-2 pr-3 text-right">{formatPercentage(row.tasaGanada)}</td>
              <td className="py-2 pr-3 text-right">{formatPercentage(row.tasaDescarte)}</td>
              <td className="py-2 pr-3 text-right">{formatCurrency(row.montoTotal)}</td>
              <td className="py-2 pl-3 text-right">{formatCurrency(row.montoOfertadoTotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
