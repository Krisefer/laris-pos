import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { DEFAULT_RECEIPT_CONFIG } from '../data/defaultReceiptConfig.js';
import { fetchWindowsPrinters, sendDirectPrint } from '../utils/printClient.js';
import ReceiptPreview from './ReceiptPreview.jsx';

const SAMPLE_TRANSACTION = {
  orderNumber: 'KS-142500',
  createdAt: new Date().toISOString(),
  customerName: 'Rina',
  tableNumber: 'Meja 03',
  items: [
    { id: '1', name: 'Kopi Susu Gula Aren', qty: 2, price: 26000, note: 'Less Ice' },
    { id: '2', name: 'Butter Croissant', qty: 1, price: 25000, note: 'Hangatkan' },
  ],
  subtotal: 77000,
  discountAmount: 5000,
  taxPercent: 10,
  taxAmount: 7200,
  grandTotal: 79200,
  paymentMethod: 'Tunai',
  paidAmount: 100000,
  changeAmount: 20800,
};

const VISIBILITY_TOGGLES = [
  { key: 'showLogo', label: 'Ikon Kopi di Header' },
  { key: 'showOrderNumber', label: 'Nomor Order' },
  { key: 'showDateTime', label: 'Tanggal & Jam' },
  { key: 'showCashier', label: 'Nama Kasir' },
  { key: 'showCustomerName', label: 'Nama Pelanggan' },
  { key: 'showTableNumber', label: 'Nomor Meja' },
  { key: 'showItemNotes', label: 'Catatan Per Item' },
  { key: 'showTax', label: 'Rincian Pajak' },
  { key: 'showPaymentDetails', label: 'Metode Bayar & Kembali' },
  { key: 'showWifi', label: 'Info WiFi' },
];

export default function ReceiptCustomizerModal({
  config,
  sampleTransaction,
  onChange,
  onReset,
  onClose,
}) {
  const previewTx = sampleTransaction || SAMPLE_TRANSACTION;
  const savedPrinters = Array.isArray(config.savedPrinters) ? config.savedPrinters : [];

  const [showAddPrinter, setShowAddPrinter] = useState(savedPrinters.length === 0);
  const [detectedPrinters, setDetectedPrinters] = useState([]);
  const [loadingPrinters, setLoadingPrinters] = useState(false);
  const [printerError, setPrinterError] = useState('');
  const [printerInput, setPrinterInput] = useState('');
  const [testPrintStatus, setTestPrintStatus] = useState(null);

  const updateField = (key, value) => {
    onChange({ ...config, [key]: value });
  };

  const loadDetectedPrinters = useCallback(async () => {
    setLoadingPrinters(true);
    setPrinterError('');
    try {
      const list = await fetchWindowsPrinters();
      setDetectedPrinters(list);
      if (list.length > 0) {
        setPrinterInput((prev) => {
          if (prev) return prev;
          const osDefault = list.find((p) => p.isWindowsDefault);
          return osDefault ? osDefault.name : list[0].name;
        });
      }
    } catch (err) {
      setPrinterError(err.message || 'Tidak bisa mendeteksi printer Windows.');
    } finally {
      setLoadingPrinters(false);
    }
  }, []);

  useEffect(() => {
    if (showAddPrinter) {
      loadDetectedPrinters();
    }
  }, [showAddPrinter, loadDetectedPrinters]);

  const handleAddPrinter = () => {
    const trimmed = printerInput.trim();
    if (!trimmed) return;
    const nextSaved = savedPrinters.includes(trimmed)
      ? savedPrinters
      : [...savedPrinters, trimmed];
    onChange({
      ...config,
      savedPrinters: nextSaved,
      defaultPrinterName: trimmed,
      defaultPrintAction: 'direct_silent',
    });
    setPrinterInput('');
    setShowAddPrinter(false);
    setTestPrintStatus(null);
  };

  const handleRemovePrinter = (name) => {
    const nextSaved = savedPrinters.filter((p) => p !== name);
    const nextDefault =
      config.defaultPrinterName === name ? nextSaved[0] || '' : config.defaultPrinterName;
    onChange({
      ...config,
      savedPrinters: nextSaved,
      defaultPrinterName: nextDefault,
    });
  };

  const handleTestPrint = async () => {
    if (config.defaultPrintAction === 'direct_silent' && config.defaultPrinterName) {
      setTestPrintStatus({ type: 'loading', text: `Mengirim test print ke ${config.defaultPrinterName}...` });
      try {
        await sendDirectPrint({
          printerName: config.defaultPrinterName,
          transaction: previewTx,
          config,
        });
        setTestPrintStatus({
          type: 'ok',
          text: `Test print berhasil dikirim langsung ke ${config.defaultPrinterName}.`,
        });
      } catch (err) {
        setTestPrintStatus({
          type: 'err',
          text: err.message || 'Gagal mengirim test print langsung.',
        });
      }
      return;
    }

    window.print();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Pengaturan & Struk">
      <div className="modal-card modal-wide">
        <div className="modal-header">
          <h3 className="modal-title">
            <SlidersHorizontal size={18} />
            Pengaturan Print &amp; Kustomisasi Struk
          </h3>
          <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Tutup">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="customizer-split">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="customizer-section">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <h4>Pengaturan Print &amp; Printer Default</h4>
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    onClick={() => setShowAddPrinter((prev) => !prev)}
                  >
                    <Plus size={14} />
                    Add Printer
                  </button>
                </div>

                {showAddPrinter && (
                  <div
                    style={{
                      background: '#fff',
                      border: '1px solid #e5ddd2',
                      borderRadius: 8,
                      padding: 10,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <span className="field-label">Pilih Printer Windows yang Terdeteksi</span>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={loadDetectedPrinters}
                        disabled={loadingPrinters}
                      >
                        <RefreshCw size={13} />
                        {loadingPrinters ? 'Memuat...' : 'Refresh'}
                      </button>
                    </div>

                    {detectedPrinters.length > 0 && (
                      <select
                        aria-label="Pilih Printer Windows"
                        className="select"
                        value={detectedPrinters.some((p) => p.name === printerInput) ? printerInput : ''}
                        onChange={(e) => setPrinterInput(e.target.value)}
                      >
                        <option value="">-- Pilih printer terdeteksi --</option>
                        {detectedPrinters.map((printer) => (
                          <option key={printer.name} value={printer.name}>
                            {printer.name}
                            {printer.isWindowsDefault ? ' (Default Windows)' : ''}
                          </option>
                        ))}
                      </select>
                    )}

                    <div className="field">
                      <label className="field-label" htmlFor="cfg-add-printer-name">
                        Nama Printer (otomatis terisi atau ketik manual)
                      </label>
                      <input
                        id="cfg-add-printer-name"
                        className="input"
                        placeholder="Contoh: RONGTA 58mm Series Printer"
                        value={printerInput}
                        onChange={(e) => setPrinterInput(e.target.value)}
                      />
                    </div>

                    {printerError && (
                      <div style={{ fontSize: '0.76rem', color: '#c0392b' }}>{printerError}</div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setShowAddPrinter(false)}
                      >
                        Tutup
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={!printerInput.trim()}
                        onClick={handleAddPrinter}
                      >
                        <Check size={14} />
                        Tambah &amp; Jadikan Default
                      </button>
                    </div>
                  </div>
                )}

                {savedPrinters.length === 0 ? (
                  <div
                    style={{
                      fontSize: '0.78rem',
                      color: '#6b5b53',
                      background: '#f9ede4',
                      padding: '8px 10px',
                      borderRadius: 8,
                    }}
                  >
                    Belum ada printer default yang ditambahkan. Klik <strong>Add Printer</strong> di
                    atas lalu pilih printer thermal Anda (misal <em>RONGTA 58mm Series Printer</em>)
                    agar cetak berlangsung langsung tanpa dialog pop-up.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <span className="field-label">Printer Tersimpan (Klik untuk jadikan Default)</span>
                    {savedPrinters.map((name) => {
                      const isDefault = config.defaultPrinterName === name;
                      return (
                        <div
                          key={name}
                          className="list-row"
                          style={{
                            padding: '8px 10px',
                            background: isDefault ? '#f9ede4' : '#fff',
                            borderColor: isDefault ? '#c87d55' : '#e5ddd2',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => updateField('defaultPrinterName', name)}
                            style={{
                              border: 'none',
                              background: 'transparent',
                              padding: 0,
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                              cursor: 'pointer',
                              color: '#231815',
                              fontWeight: isDefault ? 700 : 500,
                              fontSize: '0.84rem',
                              textAlign: 'left',
                            }}
                          >
                            <Printer size={15} color={isDefault ? '#4a2c23' : '#98867c'} />
                            <span>{name}</span>
                            {isDefault && (
                              <span
                                style={{
                                  fontSize: '0.7rem',
                                  background: '#4a2c23',
                                  color: '#fff',
                                  padding: '2px 7px',
                                  borderRadius: 999,
                                }}
                              >
                                Default
                              </span>
                            )}
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-soft btn-sm"
                            aria-label={`Hapus printer ${name}`}
                            onClick={() => handleRemovePrinter(name)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="field">
                  <label className="field-label" htmlFor="cfg-print-action">
                    Aksi Default Setelah &quot;Selesaikan&quot;
                  </label>
                  <select
                    id="cfg-print-action"
                    className="select"
                    value={config.defaultPrintAction || 'direct_silent'}
                    onChange={(e) => updateField('defaultPrintAction', e.target.value)}
                  >
                    <option value="direct_silent">
                      Cetak Langsung ke Printer Default (Tanpa Dialog)
                    </option>
                    <option value="browser_dialog">Tampilkan Dialog Print Browser</option>
                    <option value="preview_only">Hanya Tampilkan Pratinjau Struk</option>
                  </select>
                </div>

                <label className="toggle-item">
                  <input
                    type="checkbox"
                    checked={Boolean(config.autoCloseAfterPrint)}
                    onChange={(e) => updateField('autoCloseAfterPrint', e.target.checked)}
                  />
                  <span>Tutup jendela struk otomatis setelah cetak langsung berhasil</span>
                </label>

                {testPrintStatus && (
                  <div
                    className={`change-banner ${
                      testPrintStatus.type === 'err' ? 'warn' : 'ok'
                    }`}
                    style={{ fontSize: '0.8rem', padding: '8px 10px' }}
                  >
                    <span>{testPrintStatus.text}</span>
                  </div>
                )}
              </div>

              <div className="customizer-section">
                <h4>Identitas Kedai</h4>
                <div className="form-grid-2">
                  <div className="field">
                    <label className="field-label" htmlFor="cfg-shop">Nama Kedai</label>
                    <input
                      id="cfg-shop"
                      className="input"
                      value={config.shopName}
                      onChange={(e) => updateField('shopName', e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor="cfg-tagline">Tagline</label>
                    <input
                      id="cfg-tagline"
                      className="input"
                      value={config.tagline}
                      onChange={(e) => updateField('tagline', e.target.value)}
                    />
                  </div>
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="cfg-address">Alamat</label>
                  <input
                    id="cfg-address"
                    className="input"
                    value={config.address}
                    onChange={(e) => updateField('address', e.target.value)}
                  />
                </div>

                <div className="form-grid-2">
                  <div className="field">
                    <label className="field-label" htmlFor="cfg-phone">Telepon / WhatsApp</label>
                    <input
                      id="cfg-phone"
                      className="input"
                      value={config.phone}
                      onChange={(e) => updateField('phone', e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor="cfg-ig">Instagram / Sosmed</label>
                    <input
                      id="cfg-ig"
                      className="input"
                      value={config.socialMedia}
                      onChange={(e) => updateField('socialMedia', e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="customizer-section">
                <h4>Kasir, Kertas &amp; Pajak</h4>
                <div className="form-grid-2">
                  <div className="field">
                    <label className="field-label" htmlFor="cfg-cashier">Nama Kasir</label>
                    <input
                      id="cfg-cashier"
                      className="input"
                      value={config.cashierName}
                      onChange={(e) => updateField('cashierName', e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label className="field-label" htmlFor="cfg-paper">Ukuran Kertas Thermal</label>
                    <select
                      id="cfg-paper"
                      className="select"
                      value={config.paperWidth}
                      onChange={(e) => updateField('paperWidth', e.target.value)}
                    >
                      <option value="58mm">58mm (Struk Kecil)</option>
                      <option value="80mm">80mm (Struk Lebar)</option>
                    </select>
                  </div>
                </div>

                <div className="field">
                  <label className="field-label" htmlFor="cfg-tax">Persentase Pajak (%)</label>
                  <input
                    id="cfg-tax"
                    type="number"
                    min="0"
                    max="100"
                    className="input"
                    value={config.taxPercent}
                    onChange={(e) => updateField('taxPercent', Math.max(0, Number(e.target.value) || 0))}
                  />
                </div>
              </div>

              <div className="customizer-section">
                <h4>Elemen yang Ditampilkan</h4>
                <div className="toggle-grid">
                  {VISIBILITY_TOGGLES.map((item) => (
                    <label key={item.key} className="toggle-item">
                      <input
                        type="checkbox"
                        checked={Boolean(config[item.key])}
                        onChange={(e) => updateField(item.key, e.target.checked)}
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="customizer-section">
                <h4>Footer &amp; Info Tambahan</h4>
                <div className="field">
                  <label className="field-label" htmlFor="cfg-wifi">Info WiFi Pelanggan</label>
                  <input
                    id="cfg-wifi"
                    className="input"
                    value={config.wifiInfo}
                    onChange={(e) => updateField('wifiInfo', e.target.value)}
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="cfg-footer">Pesan Penutup Struk</label>
                  <textarea
                    id="cfg-footer"
                    rows={3}
                    className="textarea"
                    value={config.footerMessage}
                    onChange={(e) => updateField('footerMessage', e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div style={{ position: 'sticky', top: 0 }}>
              <div className="field-label" style={{ marginBottom: 8 }}>
                Pratinjau Langsung ({config.paperWidth})
              </div>
              <div className="preview-stage">
                <ReceiptPreview transaction={previewTx} config={config} printable />
              </div>
            </div>
          </div>
        </div>

        <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onReset(DEFAULT_RECEIPT_CONFIG)}
          >
            <RotateCcw size={15} />
            Reset Default
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-soft" onClick={handleTestPrint}>
              <Printer size={15} />
              {config.defaultPrintAction === 'direct_silent' && config.defaultPrinterName
                ? 'Test Print Langsung'
                : 'Test Cetak'}
            </button>
            <button type="button" className="btn btn-primary" onClick={onClose}>
              Selesai
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
