export const APP_VERSION = 'v1.0.0';

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('fa-IR').format(Math.round(value));
}

export function formatLatinNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(Math.round(value));
}

export function formatCurrency(value: number): string {
  return `${formatNumber(value)} تومان`;
}

export function extractGtinOrCode(raw: string): string {
  const cleaned = raw.trim();
  const parenMatch = cleaned.match(/\(01\)\s*(\d{8,14})/);
  if (parenMatch) return parenMatch[1];
  const gs1Match = cleaned.match(/^01(\d{14})/);
  if (gs1Match) return gs1Match[1];
  return cleaned;
}

export function exportToExcelCsv(
  filename: string,
  headers: string[],
  rows: (string | number)[][]
): void {
  const escapeCell = (cell: string | number) => {
    const str = String(cell ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };
  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join(
      '\r\n'
    );
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
