import { useState } from 'react';
import { CreditCard, Printer, X } from 'lucide-react';
import { calculateChange, formatRupiah } from '../utils/pricing.js';

const PAYMENT_METHODS = ['Tunai', 'QRIS', 'Kartu Debit'];
const QUICK_CASH_AMOUNTS = [20000, 50000, 100000];

export default function CheckoutModal({
  totals,
  receiptConfig,
  onOpenPrintSettings,
  onClose,
  onConfirm,
}) {
  const printAction = receiptConfig?.defaultPrintAction || 'direct_silent';
  const defaultPrinter = receiptConfig?.defaultPrinterName || '';
  const isDirectReady = printAction === 'direct_silent' && Boolean(defaultPrinter);
  const isDialogPrint = printAction === 'browser_dialog';
  const [paymentMethod, setPaymentMethod] = useState('Tunai');
  const [cashInput, setCashInput] = useState(String(totals.grandTotal));
  const [customerName, setCustomerName] = useState('');
  const [tableNumber, setTableNumber] = useState('');

  const numericPaid = paymentMethod === 'Tunai' ? Number(cashInput) || 0 : totals.grandTotal;
  const paymentState = calculateChange(totals.grandTotal, numericPaid);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!paymentState.isSufficient) return;
    onConfirm({
      paymentMethod,
      paidAmount: paymentState.paid,
      changeAmount: paymentState.change,
      customerName: customerName.trim(),
      tableNumber: tableNumber.trim(),
    });
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Pembayaran">
      <form className="modal-card" onSubmit={handleSubmit}>
        <div className="modal-header">
          <h3 className="modal-title">
            <CreditCard size={18} />
            Pembayaran Pesanan
          </h3>
          <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Tutup">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div
            style={{
              background: '#f9ede4',
              padding: '12px 14px',
              borderRadius: 10,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span style={{ fontWeight: 700, color: '#4a2c23' }}>Total Tagihan</span>
            <strong style={{ fontSize: '1.25rem', color: '#4a2c23' }}>
              {formatRupiah(totals.grandTotal)}
            </strong>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label className="field-label" htmlFor="checkout-customer">
                Nama Pelanggan (Opsional)
              </label>
              <input
                id="checkout-customer"
                type="text"
                className="input"
                placeholder="Misal: Budi"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="checkout-table">
                Nomor Meja (Opsional)
              </label>
              <input
                id="checkout-table"
                type="text"
                className="input"
                placeholder="Misal: Meja 04 / Takeaway"
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <span className="field-label">Metode Pembayaran</span>
            <div className="payment-methods">
              {PAYMENT_METHODS.map((method) => (
                <button
                  key={method}
                  type="button"
                  className={`method-btn ${paymentMethod === method ? 'active' : ''}`}
                  onClick={() => setPaymentMethod(method)}
                >
                  {method}
                </button>
              ))}
            </div>
          </div>

          {paymentMethod === 'Tunai' && (
            <>
              <div className="field">
                <label className="field-label" htmlFor="cash-paid-input">
                  Uang Diterima (Rp)
                </label>
                <input
                  id="cash-paid-input"
                  type="number"
                  min="0"
                  className="input"
                  value={cashInput}
                  onChange={(e) => setCashInput(e.target.value)}
                  autoFocus
                />
              </div>

              <div className="quick-cash-row">
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={() => setCashInput(String(totals.grandTotal))}
                >
                  Uang Pas
                </button>
                {QUICK_CASH_AMOUNTS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setCashInput(String(amt))}
                  >
                    {formatRupiah(amt)}
                  </button>
                ))}
              </div>

              <div className={`change-banner ${paymentState.isSufficient ? 'ok' : 'warn'}`}>
                <span>{paymentState.isSufficient ? 'Kembalian' : 'Uang Kurang'}</span>
                <span>
                  {formatRupiah(
                    paymentState.isSufficient ? paymentState.change : paymentState.shortfall
                  )}
                </span>
              </div>
            </>
          )}
        </div>

        <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
          <div style={{ fontSize: '0.78rem', color: '#6b5b53' }}>
            {isDirectReady ? (
              <span>
                Printer default: <strong>{defaultPrinter}</strong> (tanpa dialog)
              </span>
            ) : printAction === 'direct_silent' ? (
              <span>
                Printer default belum dipilih.{' '}
                <button
                  type="button"
                  onClick={onOpenPrintSettings}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    padding: 0,
                    color: '#4a2c23',
                    fontWeight: 700,
                    textDecoration: 'underline',
                    cursor: 'pointer',
                    fontSize: 'inherit',
                  }}
                >
                  Add Printer
                </button>
              </span>
            ) : isDialogPrint ? (
              <span>Mode: Dialog print browser</span>
            ) : (
              <span>Mode: Pratinjau struk saja</span>
            )}
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Batal
            </button>
            <button type="submit" className="btn btn-primary" disabled={!paymentState.isSufficient}>
              {(isDirectReady || isDialogPrint) && <Printer size={16} />}
              {isDirectReady
                ? 'Selesaikan & Print Langsung'
                : isDialogPrint
                  ? 'Selesaikan & Print'
                  : 'Selesaikan & Lihat Struk'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
