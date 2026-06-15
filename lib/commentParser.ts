import { CommentEntry } from "./types";

/**
 * Parser de historiales de seguimiento.
 *
 * Formato esperado de cada entrada (separadas por " | "):
 *   DD/MM/YYYY HH:MM - <Usuario que registra> - [(<CODIGO>)] <ETIQUETA...> <motivo>
 *
 * Ejemplos reales:
 *   "19/05/2026 11:01 - Carolina González - (AS) 2CARPETA OK carpeta en drive compras 4"
 *   "10/06/2026 10:48 - Asistente2 2-Catalina - (AG) 2CARPETA OK carpeta en drive compras 4"
 *   "01/06/2026 03:52 - Carolina González - 7PostuladoCG,  con correcciones en anexos"
 *   "27/04/2026 12:04 - Carolina González - Sandra Se descarta por ser contrato de suministro"
 *
 * La etiqueta se detecta como la secuencia inicial de "tokens de etiqueta":
 * un token cuenta como parte de la etiqueta si empieza con un dígito (códigos
 * de etapa tipo "2CARPETA", "7PostuladoCG", "10APERTURA") o si está
 * completamente en mayúsculas (ej: "OK", "DESCARTADA", "PROCESO"). En cuanto
 * aparece una palabra normal en minúsculas, se corta: lo anterior es la
 * etiqueta y el resto es el motivo.
 */

// Los separadores reales son " - " (con espacios a ambos lados). Algunos
// nombres de usuario incluyen guiones sin espacios (ej: "Compras4 4-Sandra"),
// por lo que exigimos al menos un espacio en cada lado del separador para no
// confundirlos.
const ENTRY_REGEX = /^(\d{1,2}\/\d{1,2}\/\d{2,4}\s+\d{1,2}:\d{2})\s+-\s+(.+?)\s+-\s+([\s\S]*)$/;
const CODE_REGEX = /^\(([A-Za-zÁÉÍÓÚÑáéíóúñ0-9]{1,6})\)\s*/;
const TRAILING_PUNCT = /[,.;:]+$/;
const LEADING_PUNCT = /^[\s,.;:-]+/;

function parseSpanishDate(text: string): Date | null {
  const match = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})\s+(\d{1,2}):(\d{2})$/);
  if (!match) return null;

  const [, dStr, mStr, yStr, hStr, minStr] = match;
  let year = parseInt(yStr, 10);
  if (yStr.length === 2) year += 2000;
  const day = parseInt(dStr, 10);
  const month = parseInt(mStr, 10) - 1;
  const hour = parseInt(hStr, 10);
  const minute = parseInt(minStr, 10);

  const date = new Date(year, month, day, hour, minute);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

// Fragmentos de fecha sueltos dentro del comentario, ej: "5/6/2026" o "04-06",
// que no deben confundirse con códigos de etapa (ej: "10APERTURA").
const DATE_FRAGMENT = /^\d{1,2}([/-]\d{1,4}){1,2}$/;

function isEtiquetaToken(token: string): boolean {
  const core = token.replace(TRAILING_PUNCT, "");
  if (!core) return false;
  if (DATE_FRAGMENT.test(core)) return false;
  if (/^\d/.test(core)) return true;
  // Completamente en mayúsculas (admite acentos, números, guiones, etc.)
  // y contiene al menos una letra.
  const hasLetter = /[A-Za-zÁÉÍÓÚÑÜáéíóúñü]/.test(core);
  if (!hasLetter) return false;
  return core === core.toUpperCase() && core !== core.toLowerCase();
}

function splitEtiquetaYMotivo(texto: string): { etiqueta: string | null; motivo: string } {
  const tokens = texto.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) {
    return { etiqueta: null, motivo: "" };
  }

  let cut = 0;
  while (cut < tokens.length && isEtiquetaToken(tokens[cut])) {
    cut++;
  }

  if (cut === 0) {
    return { etiqueta: null, motivo: texto.trim() };
  }

  const etiquetaTokens = tokens.slice(0, cut);
  const motivoTokens = tokens.slice(cut);

  const lastToken = etiquetaTokens[etiquetaTokens.length - 1];
  etiquetaTokens[etiquetaTokens.length - 1] = lastToken.replace(TRAILING_PUNCT, "");

  const etiqueta = etiquetaTokens.join(" ").trim();
  let motivo = motivoTokens.join(" ");
  motivo = motivo.replace(LEADING_PUNCT, "").trim();

  return { etiqueta: etiqueta || null, motivo };
}

/**
 * Parsea el contenido completo de la columna "Comentario" en entradas
 * individuales, separadas por " | ".
 */
export function parseComentarios(raw: string | null | undefined): CommentEntry[] {
  if (!raw) return [];

  const entries = raw
    .split("|")
    .map((s) => s.trim())
    .filter(Boolean);

  return entries.map((entry) => parseComentarioEntry(entry));
}

function parseComentarioEntry(entry: string): CommentEntry {
  const match = entry.match(ENTRY_REGEX);

  if (!match) {
    // No tiene el formato fecha - usuario - texto: lo tratamos como texto libre.
    const { etiqueta, motivo } = splitEtiquetaYMotivo(entry);
    return {
      raw: entry,
      fecha: null,
      fechaTexto: null,
      usuarioRegistro: null,
      codigoUsuario: null,
      etiqueta,
      motivo,
    };
  }

  const [, fechaTexto, usuarioRegistro, restoTexto] = match;
  const fecha = parseSpanishDate(fechaTexto);

  let texto = restoTexto.trim();
  let codigoUsuario: string | null = null;

  const codeMatch = texto.match(CODE_REGEX);
  if (codeMatch) {
    codigoUsuario = codeMatch[1].toUpperCase();
    texto = texto.slice(codeMatch[0].length);
  }

  const { etiqueta, motivo } = splitEtiquetaYMotivo(texto);

  return {
    raw: entry,
    fecha,
    fechaTexto,
    usuarioRegistro: usuarioRegistro.trim(),
    codigoUsuario,
    etiqueta,
    motivo,
  };
}
