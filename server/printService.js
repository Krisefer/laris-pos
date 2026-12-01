import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { unlink, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PRINT_SCRIPT_PATH = path.join(__dirname, 'print-receipt.ps1');

/**
 * Mengambil daftar printer yang terinstal di Windows beserta printer default OS.
 */
export async function listWindowsPrinters() {
  const psCommand = [
    'Add-Type -AssemblyName System.Drawing',
    '$def = (New-Object System.Drawing.Printing.PrinterSettings).PrinterName',
    '$list = @([System.Drawing.Printing.PrinterSettings]::InstalledPrinters | ForEach-Object { [PSCustomObject]@{ name = [string]$_; isWindowsDefault = ($_ -eq $def) } })',
    '$list | ConvertTo-Json -Compress',
  ].join('; ');

  const { stdout } = await execFileAsync(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-Command', psCommand],
    { windowsHide: true, timeout: 10000 }
  );

  const trimmed = stdout.trim();
  if (!trimmed) return [];
  const parsed = JSON.parse(trimmed);
  return Array.isArray(parsed) ? parsed : [parsed];
}

/**
 * Mengirim pekerjaan cetak struk secara langsung (tanpa dialog) ke printer Windows.
 */
export async function printReceiptSilently({ printerName, transaction, config, outFile = '' }) {
  if (!printerName || typeof printerName !== 'string' || !printerName.trim()) {
    throw new Error('Nama printer default belum ditentukan.');
  }
  if (!transaction || !Array.isArray(transaction.items)) {
    throw new Error('Data transaksi struk tidak valid.');
  }

  const tmpPayloadPath = path.join(os.tmpdir(), `pos-receipt-${randomUUID()}.json`);
  const payload = {
    printerName: printerName.trim(),
    transaction,
    config,
  };

  try {
    await writeFile(tmpPayloadPath, JSON.stringify(payload), 'utf8');
    const args = [
      '-NoProfile',
      '-NonInteractive',
      '-ExecutionPolicy',
      'Bypass',
      '-File',
      PRINT_SCRIPT_PATH,
      '-PayloadPath',
      tmpPayloadPath,
    ];
    if (outFile) {
      args.push('-OutFile', outFile);
    }

    await execFileAsync('powershell.exe', args, { windowsHide: true, timeout: 15000 });
    return { ok: true, printerName: printerName.trim() };
  } finally {
    await unlink(tmpPayloadPath).catch(() => {});
  }
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1024 * 1024) {
        reject(new Error('Payload terlalu besar.'));
      }
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error('Format JSON tidak valid.'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, data) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

/**
 * Middleware Vite / Connect untuk endpoint /api/printers dan /api/print.
 */
export function createPrintMiddleware() {
  return async (req, res, next) => {
    const urlPath = (req.url || '').split('?')[0];

    if (urlPath === '/api/printers' && req.method === 'GET') {
      try {
        const printers = await listWindowsPrinters();
        return sendJson(res, 200, { printers });
      } catch (err) {
        return sendJson(res, 500, {
          error: err?.message || 'Gagal membaca daftar printer Windows.',
        });
      }
    }

    if (urlPath === '/api/print' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const result = await printReceiptSilently(body);
        return sendJson(res, 200, result);
      } catch (err) {
        return sendJson(res, 500, {
          error: err?.stderr?.trim() || err?.message || 'Gagal mencetak ke printer.',
        });
      }
    }

    return next();
  };
}
