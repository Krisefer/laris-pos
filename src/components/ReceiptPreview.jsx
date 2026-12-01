import { Coffee } from 'lucide-react';
import { formatRupiah } from '../utils/pricing.js';

function formatReceiptDate(isoString) {
  const date = isoString ? new Date(isoString) : new Date();
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ReceiptPreview({ transaction, config, printable = true }) {
  const widthClass = config.paperWidth === '80mm' ? 'w-80' : 'w-58';

  return (
    <div
      id={printable ? 'printable-receipt' : undefined}
      className={`receipt-paper ${widthClass}`}
    >
      <div className="receipt-center">
        {config.showLogo && (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginBottom: 4 }}>
            <Coffee size={15} />
          </div>
        )}
        <h3 className="receipt-shop-name">{config.shopName || 'Coffee Shop'}</h3>
        {config.tagline && <div style={{ fontSize: 11 }}>{config.tagline}</div>}
        {config.address && <div style={{ fontSize: 10.5 }}>{config.address}</div>}
        {(config.phone || config.socialMedia) && (
          <div style={{ fontSize: 10.5 }}>
            {[config.phone, config.socialMedia].filter(Boolean).join(' • ')}
          </div>
        )}
      </div>

      <hr className="receipt-divider" />

      <div style={{ fontSize: 11 }}>
        {config.showOrderNumber && (
          <div className="receipt-row">
            <span>No. Order</span>
            <span>#{transaction.orderNumber}</span>
          </div>
        )}
        {config.showDateTime && (
          <div className="receipt-row">
            <span>Waktu</span>
            <span>{formatReceiptDate(transaction.createdAt)}</span>
          </div>
        )}
        {config.showCashier && config.cashierName && (
          <div className="receipt-row">
            <span>Kasir</span>
            <span>{config.cashierName}</span>
          </div>
        )}
        {config.showCustomerName && transaction.customerName && (
          <div className="receipt-row">
            <span>Pelanggan</span>
            <span>{transaction.customerName}</span>
          </div>
        )}
        {config.showTableNumber && transaction.tableNumber && (
          <div className="receipt-row">
            <span>Meja</span>
            <span>{transaction.tableNumber}</span>
          </div>
        )}
      </div>

      <hr className="receipt-divider" />

      <div>
        {transaction.items.map((item, idx) => (
          <div key={`${item.id}-${idx}`} className="receipt-item">
            <div className="receipt-row">
              <span>{item.name}</span>
              <span>{formatRupiah(item.price * item.qty)}</span>
            </div>
            <div style={{ fontSize: 10.5, color: '#444' }}>
              {item.qty} x {formatRupiah(item.price)}
            </div>
            {config.showItemNotes && item.note && (
              <div className="receipt-item-note">* {item.note}</div>
            )}
          </div>
        ))}
      </div>

      <hr className="receipt-divider" />

      <div style={{ fontSize: 11 }}>
        <div className="receipt-row">
          <span>Subtotal</span>
          <span>{formatRupiah(transaction.subtotal)}</span>
        </div>
        {transaction.discountAmount > 0 && (
          <div className="receipt-row">
            <span>Diskon</span>
            <span>-{formatRupiah(transaction.discountAmount)}</span>
          </div>
        )}
        {config.showTax && transaction.taxAmount > 0 && (
          <div className="receipt-row">
            <span>Pajak ({transaction.taxPercent}%)</span>
            <span>{formatRupiah(transaction.taxAmount)}</span>
          </div>
        )}
        <div className="receipt-total-row" style={{ marginTop: 4 }}>
          <span>TOTAL</span>
          <span>{formatRupiah(transaction.grandTotal)}</span>
        </div>
      </div>

      {config.showPaymentDetails && (
        <>
          <hr className="receipt-divider" />
          <div style={{ fontSize: 11 }}>
            <div className="receipt-row">
              <span>Bayar ({transaction.paymentMethod})</span>
              <span>{formatRupiah(transaction.paidAmount)}</span>
            </div>
            {transaction.paymentMethod === 'Tunai' && (
              <div className="receipt-row">
                <span>Kembali</span>
                <span>{formatRupiah(transaction.changeAmount)}</span>
              </div>
            )}
          </div>
        </>
      )}

      {(config.showWifi && config.wifiInfo) || config.footerMessage ? (
        <>
          <hr className="receipt-divider" />
          {config.showWifi && config.wifiInfo && (
            <div className="receipt-center" style={{ fontSize: 10.5, fontWeight: 600 }}>
              {config.wifiInfo}
            </div>
          )}
          {config.footerMessage && (
            <div className="receipt-footer-msg">{config.footerMessage}</div>
          )}
        </>
      ) : null}
    </div>
  );
}
