"use client";

import { useCallback, useRef, useState } from "react";
import clsx from "clsx";
import { parseExcelFile } from "@/lib/excelParser";
import { analyzeWorkbook } from "@/lib/analytics";
import { AnalysisResult } from "@/lib/types";

interface FileUploadProps {
  onAnalysisReady: (result: AnalysisResult) => void;
}

export default function FileUpload({ onAnalysisReady }: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    async (file: File) => {
      setError(null);

      const validExtensions = [".xlsx", ".xls", ".xlsm"];
      const isValid = validExtensions.some((ext) => file.name.toLowerCase().endsWith(ext));
      if (!isValid) {
        setError("Formato no soportado. Por favor sube un archivo .xlsx, .xls o .xlsm.");
        return;
      }

      setLoading(true);
      try {
        const workbook = await parseExcelFile(file);
        if (workbook.opportunities.length === 0) {
          setError(
            "No se encontraron filas de datos en la hoja. Verifica que el archivo tenga encabezados y al menos una fila con ID."
          );
          setLoading(false);
          return;
        }
        const result = analyzeWorkbook(workbook);
        onAnalysisReady(result);
      } catch (err) {
        console.error(err);
        setError(
          "Ocurrió un error al leer el archivo. Verifica que sea un Excel válido e inténtalo nuevamente."
        );
      } finally {
        setLoading(false);
      }
    },
    [onAnalysisReady]
  );

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void handleFile(file);
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center px-4 py-16 text-center">
      <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-brand-100 px-4 py-1 text-sm font-medium text-brand-700">
        Analizador de Oportunidades · v1
      </div>
      <h1 className="mb-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
        Dashboard de seguimiento comercial
      </h1>
      <p className="mb-10 max-w-xl text-slate-500">
        Sube tu planilla de seguimiento de oportunidades y obtén automáticamente un análisis
        completo: KPIs, distribución por estado, pipeline de etiquetas, rendimiento por
        responsable y detalle de cada comentario de seguimiento.
      </p>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={clsx(
          "flex w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed bg-white px-8 py-14 transition-colors",
          isDragging ? "border-brand-500 bg-brand-50" : "border-slate-300 hover:border-brand-400"
        )}
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 3v12m0 0l-4-4m4 4l4-4M4 21h16" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <p className="text-base font-semibold text-slate-700">
          Arrastra tu archivo Excel aquí o haz clic para seleccionarlo
        </p>
        <p className="text-sm text-slate-400">Formatos soportados: .xlsx, .xls, .xlsm</p>
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,.xlsm"
          className="hidden"
          onChange={onFileChange}
        />
      </div>

      {loading && (
        <div className="mt-6 flex items-center gap-2 text-brand-600">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-300 border-t-brand-600" />
          <span className="text-sm font-medium">Procesando archivo y generando análisis…</span>
        </div>
      )}

      {error && (
        <div className="mt-6 w-full rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="mt-12 grid w-full grid-cols-1 gap-4 text-left sm:grid-cols-3">
        <FeatureItem
          title="KPIs y rendimiento"
          description="Tasas de adjudicación, descarte y pérdida, montos totales y ofertados."
        />
        <FeatureItem
          title="Pipeline de etiquetas"
          description="Etapas detectadas en el historial de comentarios, con el detalle de cada oportunidad."
        />
        <FeatureItem
          title="Informe imprimible"
          description="Genera un reporte listo para imprimir o exportar a PDF."
        />
      </div>
    </div>
  );
}

function FeatureItem({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="mb-1 text-sm font-semibold text-slate-800">{title}</p>
      <p className="text-xs text-slate-500">{description}</p>
    </div>
  );
}
