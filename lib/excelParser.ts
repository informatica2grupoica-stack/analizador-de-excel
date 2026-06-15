import * as XLSX from "xlsx";
import { Opportunity, ParsedWorkbook } from "./types";
import { parseComentarios } from "./commentParser";

/**
 * Columnas esperadas en la hoja de seguimiento, junto con sus alias
 * (variantes de nombre normalizadas: minúsculas, sin acentos, sin espacios
 * extra) para que el analizador sea tolerante a pequeñas diferencias en el
 * encabezado del Excel de origen.
 */
const COLUMN_ALIASES: Record<string, string[]> = {
  id: ["id"],
  nombre: ["nombre", "nombre oportunidad", "titulo"],
  descripcion: ["descripcion", "detalle"],
  organismo: ["organismo", "institucion", "cliente"],
  tipo: ["tipo"],
  monto: ["monto", "monto estimado", "presupuesto"],
  montoOfertado: ["monto ofertado", "monto oferta", "oferta"],
  cierre: ["cierre", "fecha cierre", "fecha de cierre"],
  estadoOportunidad: ["estado oportunidad", "estado de la oportunidad"],
  asignado: ["asignado", "responsable", "encargado"],
  etiqueta: ["etiqueta", "etiqueta actual"],
  estadoSeguimiento: ["estado de seguimiento", "estado seguimiento"],
  comentario: ["comentario", "comentarios", "historial", "seguimiento"],
  lineasNegocio: ["lineas de negocio", "linea de negocio", "lineas negocio", "categoria"],
};

function normalizeHeader(header: string): string {
  return header
    .toString()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function buildColumnMap(headers: string[]): Record<string, number> {
  const normalized = headers.map(normalizeHeader);
  const map: Record<string, number> = {};

  for (const [key, aliases] of Object.entries(COLUMN_ALIASES)) {
    for (const alias of aliases) {
      const idx = normalized.indexOf(alias);
      if (idx !== -1) {
        map[key] = idx;
        break;
      }
    }
  }

  return map;
}

function toNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (value == null) return 0;
  const str = String(value).trim();
  if (!str) return 0;

  const cleaned = str
    .replace(/[^\d,.\-]/g, "")
    .replace(/\.(?=\d{3}(\D|$))/g, "")
    .replace(",", ".");

  const num = parseFloat(cleaned);
  return Number.isNaN(num) ? 0 : num;
}

function toDate(value: unknown): Date | null {
  if (value == null || value === "") return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value === "number") {
    // Fecha serial de Excel
    const parsed = XLSX.SSF.parse_date_code(value);
    if (!parsed) return null;
    return new Date(parsed.y, parsed.m - 1, parsed.d, parsed.H || 0, parsed.M || 0);
  }
  const str = String(value).trim();
  const dmy = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (dmy) {
    const [, d, m, y, h, min] = dmy;
    let year = parseInt(y, 10);
    if (y.length === 2) year += 2000;
    const date = new Date(
      year,
      parseInt(m, 10) - 1,
      parseInt(d, 10),
      h ? parseInt(h, 10) : 0,
      min ? parseInt(min, 10) : 0
    );
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const fallback = new Date(str);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

function toText(value: unknown): string {
  if (value == null) return "";
  return String(value).trim();
}

function cellValue(row: unknown[], idx: number | undefined): unknown {
  if (idx === undefined) return undefined;
  return row[idx];
}

export async function parseExcelFile(file: File): Promise<ParsedWorkbook> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array", cellDates: true });

  // Preferimos una hoja llamada "Seguimiento"; si no existe, usamos la primera.
  const preferredName = workbook.SheetNames.find(
    (name) => normalizeHeader(name) === "seguimiento"
  );
  const sheetName = preferredName ?? workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];

  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    raw: false,
    dateNF: "yyyy-mm-dd",
    defval: "",
  });

  // sheet_to_json con raw:false convierte fechas a texto; pedimos también
  // una versión "raw" para fechas reales (cellDates ya activado en read).
  const rawRows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    raw: true,
    defval: "",
  });

  if (rows.length === 0) {
    return {
      sheetName,
      opportunities: [],
      headers: [],
      missingHeaders: Object.keys(COLUMN_ALIASES),
      fileName: file.name,
    };
  }

  const headers = (rows[0] as unknown[]).map((h) => toText(h));
  const columnMap = buildColumnMap(headers);
  const missingHeaders = Object.keys(COLUMN_ALIASES).filter((key) => columnMap[key] === undefined);

  const opportunities: Opportunity[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i] as unknown[];
    const rawRow = (rawRows[i] as unknown[]) ?? row;
    if (!row || row.every((cell) => cell === "" || cell == null)) continue;

    const id = toText(cellValue(row, columnMap.id));
    if (!id) continue;

    const comentarioRaw = toText(cellValue(row, columnMap.comentario));
    const comentarios = parseComentarios(comentarioRaw);

    const ordered = [...comentarios]
      .map((c, idx) => ({ c, idx }))
      .sort((a, b) => {
        const ta = a.c.fecha ? a.c.fecha.getTime() : -Infinity;
        const tb = b.c.fecha ? b.c.fecha.getTime() : -Infinity;
        if (ta !== tb) return ta - tb;
        return a.idx - b.idx;
      });

    let ultimaEtiquetaComentario: string | null = null;
    for (let j = ordered.length - 1; j >= 0; j--) {
      if (ordered[j].c.etiqueta) {
        ultimaEtiquetaComentario = ordered[j].c.etiqueta;
        break;
      }
    }

    let ultimaActividad: Date | null = null;
    for (let j = ordered.length - 1; j >= 0; j--) {
      if (ordered[j].c.fecha) {
        ultimaActividad = ordered[j].c.fecha;
        break;
      }
    }

    const lineasNegocioRaw = toText(cellValue(row, columnMap.lineasNegocio));
    const lineasNegocio = lineasNegocioRaw
      ? lineasNegocioRaw
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    opportunities.push({
      id,
      nombre: toText(cellValue(row, columnMap.nombre)),
      descripcion: toText(cellValue(row, columnMap.descripcion)),
      organismo: toText(cellValue(row, columnMap.organismo)),
      tipo: toText(cellValue(row, columnMap.tipo)),
      monto: toNumber(cellValue(rawRow, columnMap.monto) ?? cellValue(row, columnMap.monto)),
      montoOfertado: toNumber(
        cellValue(rawRow, columnMap.montoOfertado) ?? cellValue(row, columnMap.montoOfertado)
      ),
      cierre: toDate(cellValue(rawRow, columnMap.cierre) ?? cellValue(row, columnMap.cierre)),
      estadoOportunidad: toText(cellValue(row, columnMap.estadoOportunidad)),
      asignado: toText(cellValue(row, columnMap.asignado)),
      etiqueta: toText(cellValue(row, columnMap.etiqueta)),
      estadoSeguimiento: toText(cellValue(row, columnMap.estadoSeguimiento)),
      comentarioRaw,
      comentarios,
      lineasNegocio,
      ultimaEtiquetaComentario,
      ultimaActividad,
    });
  }

  return {
    sheetName,
    opportunities,
    headers,
    missingHeaders,
    fileName: file.name,
  };
}
