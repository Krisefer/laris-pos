import { useCallback, useEffect, useState } from 'react';
import { Printer, SlidersHorizontal, X } from 'lucide-react';
import { sendDirectPrint } from '../utils/printClient.js';
import ReceiptPreview from './ReceiptPreview.jsx';

export default function ReceiptModal({
  transaction,
  receiptConfig,
  autoPrintMode = null, // 'direct_silent' | 'browser_dialog' | null
  onAutoPrintConsumed,
  onClose,
  onOpenCustomizer,
}) {
  const [printStatus, setPrintStatus] = useState(null); // null | { type: 'loading' | 'ok' | 'err', text: string }

  const canDirectPrint = Boolean(receiptConfig.defaultPrinterName);
  const useDirectByDefault =
    receiptConfig.defaultPrintAction === 'direct_silent' && canDirectPrint;

  const triggerDirectPrint = useCallback(async () => {
    if (!receiptConfig.defaultPrinterName) {
      setPrintStatus({
        type: 'err',
        text: 'Printer default belum diatur. Buka Pengaturan & Struk lalu klik Add Printer.',
      });
      return;
    }

    setPrintStatus({
      type: 'loading',
      text: `Mengirim struk ke ${receiptConfig.defaultPrinterName}...`,
    });

    try {
      await sendDirectPrint({
        printerName: receiptConfig.defaultPrinterName,
        transaction,
        config: receiptConfig,
      });
      setPrintStatus({
        type: 'ok',
        text: `Struk terkirim ke ${receiptConfig.defaultPrinterName} (tanpa dialog).`,
      });
      if (receiptConfig.autoCloseAfterPrint) {
        window.setTimeout(() => {
          onClose();
        }, 1200);
      }
    } catch (err) {
      setPrintStatus({
        type: 'err',
        text: err.message || 'Gagal mencetak langsung ke printer.',
      });
    }
  }, [receiptConfig, transaction, onClose]);

  useEffect(() => {
    if (!autoPrintMode) return undefined;

    const timer = window.setTimeout(() => {
      onAutoPrintConsumed?.();
      if (autoPrintMode === 'direct_silent') {
        triggerDirectPrint();
      } else if (autoPrintMode === 'browser_dialog') {
        window.print();
      }
    }, 150);

    return () => window.clearTimeout(timer);
  }, [autoPrintMode, onAutoPrintConsumed, triggerDirectPrint]);

  useEffect(() => {
    if (!receiptConfig.autoCloseAfterPrint || receiptConfig.defaultPrintAction !== 'browser_dialog') {
      return undefined;
    }

    const handleAfterPrint = () => {
      onClose();
    };
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, [receiptConfig.autoCloseAfterPrint, receiptConfig.defaultPrintAction, onClose]);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Pratinjau Struk">
      <div className="modal-card">
        <div className="modal-header">
          <h3 className="modal-title">Struk Transaksi #{transaction.orderNumber}</h3>
          <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Tutup">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {printStatus && (
            <div
              className={`change-banner ${printStatus.type === 'err' ? 'warn' : 'ok'}`}
              style={{ fontSize: '0.82rem', padding: '9px 12px' }}
            >
              <span>{printStatus.text}</span>
              {printStatus.type === 'err' && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => window.print()}
                >
                  Dialog Browser
                </button>
              )}
            </div>
          )}

          <div className="preview-stage">
            <ReceiptPreview transaction={transaction} config={receiptConfig} printable />
          </div>
        </div>

        <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
          <button type="button" className="btn btn-soft" onClick={onOpenCustomizer}>
            <SlidersHorizontal size={16} />
            Pengaturan Print &amp; Struk
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Tutup
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={printStatus?.type === 'loading'}
              onClick={useDirectByDefault ? triggerDirectPrint : () => window.print()}
            >
              <Printer size={16} />
              {useDirectByDefault ? 'Print Langsung Lagi' : 'Cetak Struk'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
