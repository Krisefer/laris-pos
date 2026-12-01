import { useEffect, useMemo, useState } from 'react';
import { Coffee, History, SlidersHorizontal, UtensilsCrossed } from 'lucide-react';
import CartSidebar from './components/CartSidebar.jsx';
import CheckoutModal from './components/CheckoutModal.jsx';
import HistoryModal from './components/HistoryModal.jsx';
import MenuGrid from './components/MenuGrid.jsx';
import MenuManagerModal from './components/MenuManagerModal.jsx';
import ReceiptCustomizerModal from './components/ReceiptCustomizerModal.jsx';
import ReceiptModal from './components/ReceiptModal.jsx';
import { DEFAULT_MENU } from './data/defaultMenu.js';
import { DEFAULT_RECEIPT_CONFIG } from './data/defaultReceiptConfig.js';
import { calculateTotals, generateOrderNumber } from './utils/pricing.js';
import { loadFromStorage, saveToStorage } from './utils/storage.js';

const STORAGE_KEYS = {
  MENU: 'kopi_senja_menu_v1',
  RECEIPT: 'kopi_senja_receipt_v1',
  HISTORY: 'kopi_senja_history_v1',
};

export default function App() {
  const [menuItems, setMenuItems] = useState(() => loadFromStorage(STORAGE_KEYS.MENU, DEFAULT_MENU));
  const [receiptConfig, setReceiptConfig] = useState(() => {
    const loaded = loadFromStorage(STORAGE_KEYS.RECEIPT, DEFAULT_RECEIPT_CONFIG);
    if (loaded.defaultPrintAction === 'auto_print') {
      return { ...loaded, defaultPrintAction: 'direct_silent' };
    }
    return loaded;
  });
  const [transactions, setTransactions] = useState(() =>
    loadFromStorage(STORAGE_KEYS.HISTORY, [])
  );

  const [cart, setCart] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('Semua');
  const [discountType, setDiscountType] = useState('percent');
  const [discountValue, setDiscountValue] = useState('');
  const [applyTax, setApplyTax] = useState(true);

  const [activeModal, setActiveModal] = useState(null); // 'checkout' | 'receipt' | 'customizer' | 'menu' | 'history'
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [autoPrintMode, setAutoPrintMode] = useState(null);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.MENU, menuItems);
  }, [menuItems]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.RECEIPT, receiptConfig);
  }, [receiptConfig]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.HISTORY, transactions);
  }, [transactions]);

  const cartQtyMap = useMemo(() => {
    return cart.reduce((acc, item) => {
      acc[item.id] = item.qty;
      return acc;
    }, {});
  }, [cart]);

  const totals = useMemo(() => {
    return calculateTotals({
      items: cart,
      discountType,
      discountValue,
      taxPercent: receiptConfig.taxPercent,
      applyTax,
    });
  }, [cart, discountType, discountValue, receiptConfig.taxPercent, applyTax]);

  const handleAddItem = (menuItem) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === menuItem.id);
      if (existing) {
        return prev.map((item) =>
          item.id === menuItem.id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [
        ...prev,
        { id: menuItem.id, name: menuItem.name, price: menuItem.price, qty: 1, note: '' },
      ];
    });
  };

  const handleUpdateQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const handleUpdateNote = (id, note) => {
    setCart((prev) => prev.map((item) => (item.id === id ? { ...item, note } : item)));
  };

  const handleRemoveItem = (id) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearCart = () => {
    setCart([]);
    setDiscountValue('');
  };

  const handleConfirmCheckout = ({
    paymentMethod,
    paidAmount,
    changeAmount,
    customerName,
    tableNumber,
  }) => {
    const newTx = {
      orderNumber: generateOrderNumber(),
      createdAt: new Date().toISOString(),
      customerName,
      tableNumber,
      items: cart.map(({ id, name, price, qty, note }) => ({ id, name, price, qty, note })),
      ...totals,
      paymentMethod,
      paidAmount,
      changeAmount,
    };

    setTransactions((prev) => [newTx, ...prev]);
    setSelectedReceipt(newTx);
    if (receiptConfig.defaultPrintAction === 'direct_silent' && receiptConfig.defaultPrinterName) {
      setAutoPrintMode('direct_silent');
    } else if (receiptConfig.defaultPrintAction === 'browser_dialog') {
      setAutoPrintMode('browser_dialog');
    } else {
      setAutoPrintMode(null);
    }
    handleClearCart();
    setActiveModal('receipt');
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">
            <Coffee size={22} />
          </div>
          <div>
            <h1 className="brand-title">{receiptConfig.shopName || 'Coffee Shop POS'}</h1>
            <p className="brand-subtitle">
              Kasir: {receiptConfig.cashierName || 'Barista'} • Kertas {receiptConfig.paperWidth}
            </p>
          </div>
        </div>

        <nav className="topbar-actions" aria-label="Menu Utama">
          <button
            type="button"
            className="btn btn-soft"
            onClick={() => setActiveModal('customizer')}
          >
            <SlidersHorizontal size={16} />
            Pengaturan &amp; Struk
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setActiveModal('menu')}
          >
            <UtensilsCrossed size={16} />
            Kelola Menu
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setActiveModal('history')}
          >
            <History size={16} />
            Riwayat ({transactions.length})
          </button>
        </nav>
      </header>

      <main className="pos-workspace">
        <MenuGrid
          items={menuItems}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
          cartQtyMap={cartQtyMap}
          onAddItem={handleAddItem}
        />

        <CartSidebar
          cart={cart}
          totals={totals}
          discountType={discountType}
          discountValue={discountValue}
          applyTax={applyTax}
          taxPercent={receiptConfig.taxPercent}
          onUpdateQty={handleUpdateQty}
          onUpdateNote={handleUpdateNote}
          onRemoveItem={handleRemoveItem}
          onClearCart={handleClearCart}
          onDiscountTypeChange={setDiscountType}
          onDiscountValueChange={setDiscountValue}
          onToggleTax={setApplyTax}
          onCheckout={() => setActiveModal('checkout')}
        />
      </main>

      {activeModal === 'checkout' && (
        <CheckoutModal
          totals={totals}
          receiptConfig={receiptConfig}
          onOpenPrintSettings={() => setActiveModal('customizer')}
          onClose={() => setActiveModal(null)}
          onConfirm={handleConfirmCheckout}
        />
      )}

      {activeModal === 'receipt' && selectedReceipt && (
        <ReceiptModal
          transaction={selectedReceipt}
          receiptConfig={receiptConfig}
          autoPrintMode={autoPrintMode}
          onAutoPrintConsumed={() => setAutoPrintMode(null)}
          onClose={() => {
            setAutoPrintMode(null);
            setActiveModal(null);
          }}
          onOpenCustomizer={() => {
            setAutoPrintMode(null);
            setActiveModal('customizer');
          }}
        />
      )}

      {activeModal === 'customizer' && (
        <ReceiptCustomizerModal
          config={receiptConfig}
          sampleTransaction={selectedReceipt || transactions[0]}
          onChange={setReceiptConfig}
          onReset={setReceiptConfig}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'menu' && (
        <MenuManagerModal
          items={menuItems}
          onSaveItems={setMenuItems}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'history' && (
        <HistoryModal
          transactions={transactions}
          onSelectReceipt={(tx) => {
            setAutoPrintMode(null);
            setSelectedReceipt(tx);
            setActiveModal('receipt');
          }}
          onClearHistory={() => setTransactions([])}
          onClose={() => setActiveModal(null)}
        />
      )}
    </div>
  );
}
