import { History, Printer, Trash2, X } from 'lucide-react';
import { formatRupiah } from '../utils/pricing.js';

export default function HistoryModal({ transactions, onSelectReceipt, onClearHistory, onClose }) {
  const totalRevenue = transactions.reduce((sum, tx) => sum + tx.grandTotal, 0);
  const avgOrder = transactions.length > 0 ? Math.round(totalRevenue / transactions.length) : 0;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Riwayat Transaksi">
      <div className="modal-card modal-wide">
        <div className="modal-header">
          <h3 className="modal-title">
            <History size={18} />
            Riwayat Transaksi
          </h3>
          <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Tutup">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="stats-row">
            <div className="stat-card">
              <div className="stat-label">Total Pendapatan</div>
              <div className="stat-value">{formatRupiah(totalRevenue)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Jumlah Transaksi</div>
              <div className="stat-value">{transactions.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Rata-rata Order</div>
              <div className="stat-value">{formatRupiah(avgOrder)}</div>
            </div>
          </div>

          {transactions.length === 0 ? (
            <div className="cart-empty">Belum ada transaksi tercatat.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {transactions.map((tx) => (
                <div key={tx.orderNumber} className="list-row">
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                      #{tx.orderNumber} • {tx.paymentMethod}
                      {tx.customerName ? ` • ${tx.customerName}` : ''}
                      {tx.tableNumber ? ` (${tx.tableNumber})` : ''}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#6b5b53' }}>
                      {new Date(tx.createdAt).toLocaleString('id-ID')} • {tx.items.length} jenis item
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <strong>{formatRupiah(tx.grandTotal)}</strong>
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      onClick={() => onSelectReceipt(tx)}
                    >
                      <Printer size={14} />
                      Lihat Struk
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
          {transactions.length > 0 ? (
            <button type="button" className="btn btn-danger-soft" onClick={onClearHistory}>
              <Trash2 size={15} />
              Hapus Riwayat
            </button>
          ) : (
            <span />
          )}
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
