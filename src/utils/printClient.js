/**
 * Mengambil daftar printer Windows yang terdeteksi dari Vite local print bridge.
 */
export async function fetchWindowsPrinters() {
  const res = await fetch('/api/printers');
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Gagal membaca daftar printer.');
  }
  return Array.isArray(data.printers) ? data.printers : [];
}

/**
 * Mengirim pekerjaan cetak struk secara langsung (tanpa dialog) ke printer default.
 */
export async function sendDirectPrint({ printerName, transaction, config }) {
  const res = await fetch('/api/print', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ printerName, transaction, config }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Gagal mencetak struk ke printer.');
  }
  return data;
}
