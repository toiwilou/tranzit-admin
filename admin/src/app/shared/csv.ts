/**
 * Télécharge un CSV (séparateur « ; » et BOM UTF-8 pour qu'Excel FR l'ouvre correctement).
 * Exporte ce qui est affiché ; pour un export complet, prévoir GET /admin/<ressource>/export côté API.
 */
export function downloadCsv(filename: string, header: string[], rows: (string | number | null)[][]): void {
  const escape = (value: string | number | null) => {
    const text = value == null ? '' : String(value);
    return /[";\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const content = [header, ...rows].map((row) => row.map(escape).join(';')).join('\r\n');
  const blob = new Blob(['﻿' + content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
