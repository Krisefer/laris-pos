import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { formatRupiah } from '../utils/pricing.js';

export default function CartSidebar({
  cart,
  totals,
  discountType,
  discountValue,
  applyTax,
  taxPercent,
  onUpdateQty,
  onUpdateNote,
  onRemoveItem,
  onClearCart,
  onDiscountTypeChange,
  onDiscountValueChange,
  onToggleTax,
  onCheckout,
}) {
  return (
    <aside className="cart-panel" aria-label="Keranjang Pesanan">
      <div className="cart-header">
        <h2 className="cart-title">
          <ShoppingBag size={18} />
          Pesanan Saat Ini
        </h2>
        {cart.length > 0 && (
          <button type="button" className="btn btn-danger-soft btn-sm" onClick={onClearCart}>
            Kosongkan
          </button>
        )}
      </div>

      <div className="cart-items">
        {cart.length === 0 ? (
          <div className="cart-empty">
            Belum ada item dipilih.
            <br />
            Klik menu di sebelah kiri untuk memulai pesanan.
          </div>
        ) : (
          cart.map((item) => (
            <div key={item.id} className="cart-item">
              <div className="cart-item-top">
                <div>
                  <div className="cart-item-name">{item.name}</div>
                  <div className="cart-item-unit">{formatRupiah(item.price)} / item</div>
                </div>
                <button
                  type="button"
                  className="btn btn-sm"
                  aria-label={`Hapus ${item.name}`}
                  onClick={() => onRemoveItem(item.id)}
                  style={{ padding: 4, color: '#c0392b' }}
                >
                  <Trash2 size={15} />
                </button>
              </div>

              <div className="cart-item-controls">
                <div className="qty-stepper">
                  <button
                    type="button"
                    className="qty-btn"
                    aria-label="Kurangi jumlah"
                    onClick={() => onUpdateQty(item.id, -1)}
                  >
                    <Minus size={13} />
                  </button>
                  <span className="qty-val">{item.qty}</span>
                  <button
                    type="button"
                    className="qty-btn"
                    aria-label="Tambah jumlah"
                    onClick={() => onUpdateQty(item.id, 1)}
                  >
                    <Plus size={13} />
                  </button>
                </div>
                <strong style={{ fontSize: '0.88rem' }}>{formatRupiah(item.price * item.qty)}</strong>
              </div>

              <input
                type="text"
                className="cart-note-input"
                placeholder="Catatan (misal: Less Ice, Oat Milk)..."
                value={item.note || ''}
                onChange={(e) => onUpdateNote(item.id, e.target.value)}
              />
            </div>
          ))
        )}
      </div>

      <div className="cart-summary">
        <div className="field">
          <span className="field-label">Diskon Transaksi</span>
          <div className="discount-row">
            <select
              className="select"
              value={discountType}
              onChange={(e) => onDiscountTypeChange(e.target.value)}
            >
              <option value="percent">%</option>
              <option value="nominal">Rp</option>
            </select>
            <input
              type="number"
              min="0"
              className="input"
              placeholder={discountType === 'percent' ? '0 - 100' : 'Nominal Rp'}
              value={discountValue || ''}
              onChange={(e) => onDiscountValueChange(e.target.value)}
            />
          </div>
        </div>

        <label className="toggle-item" style={{ justifyContent: 'space-between' }}>
          <span>Terapkan Pajak ({taxPercent}%)</span>
          <input type="checkbox" checked={applyTax} onChange={(e) => onToggleTax(e.target.checked)} />
        </label>

        <div className="summary-line">
          <span>Subtotal</span>
          <span>{formatRupiah(totals.subtotal)}</span>
        </div>
        {totals.discountAmount > 0 && (
          <div className="summary-line" style={{ color: '#1f7a4c' }}>
            <span>Diskon</span>
            <span>-{formatRupiah(totals.discountAmount)}</span>
          </div>
        )}
        {applyTax && totals.taxAmount > 0 && (
          <div className="summary-line">
            <span>Pajak ({totals.taxPercent}%)</span>
            <span>{formatRupiah(totals.taxAmount)}</span>
          </div>
        )}
        <div className="summary-total">
          <span>Total Bayar</span>
          <span>{formatRupiah(totals.grandTotal)}</span>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          style={{ width: '100%', padding: '12px 16px' }}
          disabled={cart.length === 0}
          onClick={onCheckout}
        >
          Proses Pembayaran
        </button>
      </div>
    </aside>
  );
}
