const currencyFormatter = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("es-CL");

const dateFormatter = new Intl.DateTimeFormat("es-CL", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("es-CL", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatCurrency(value: number): string {
  return currencyFormatter.format(value || 0);
}

export function formatNumber(value: number): string {
  return numberFormatter.format(value || 0);
}

export function formatPercentage(value: number, digits = 1): string {
  return `${(value || 0).toFixed(digits)}%`;
}

export function formatDate(date: Date | null): string {
  if (!date) return "—";
  return dateFormatter.format(date);
}

export function formatDateTime(date: Date | null): string {
  if (!date) return "—";
  return dateTimeFormatter.format(date);
}
