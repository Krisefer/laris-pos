import { Coffee, Search } from 'lucide-react';
import { MENU_CATEGORIES } from '../data/defaultMenu.js';
import { formatRupiah } from '../utils/pricing.js';

export default function MenuGrid({
  items,
  searchQuery,
  onSearchChange,
  activeCategory,
  onCategoryChange,
  cartQtyMap,
  onAddItem,
}) {
  const filtered = items.filter((item) => {
    const matchesCategory = activeCategory === 'Semua' || item.category === activeCategory;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.trim().toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <section className="catalog-panel" aria-label="Katalog Menu">
      <div className="catalog-toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            type="search"
            className="input"
            placeholder="Cari kopi, matcha, atau pastry..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
        <div className="category-tabs">
          {MENU_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              className={`category-pill ${activeCategory === category ? 'active' : ''}`}
              onClick={() => onCategoryChange(category)}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="cart-empty" style={{ background: '#fff', borderRadius: 12, padding: 40 }}>
          <Coffee size={28} style={{ marginBottom: 8, opacity: 0.5 }} />
          <div>Menu tidak ditemukan. Coba kata kunci atau kategori lain.</div>
        </div>
      ) : (
        <div className="menu-grid">
          {filtered.map((item) => {
            const qtyInCart = cartQtyMap[item.id] || 0;
            return (
              <button
                key={item.id}
                type="button"
                className="menu-card"
                disabled={!item.available}
                onClick={() => onAddItem(item)}
              >
                {qtyInCart > 0 && <span className="menu-card-qty">{qtyInCart}</span>}
                <div>
                  <span className="menu-card-badge">{item.category}</span>
                  <h3 className="menu-card-title">{item.name}</h3>
                  <p className="menu-card-desc">{item.description || 'Menu spesial kedai kopi.'}</p>
                </div>
                <div className="menu-card-footer">
                  <span className="menu-card-price">{formatRupiah(item.price)}</span>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: item.available ? '#c87d55' : '#c0392b' }}>
                    {item.available ? '+ Tambah' : 'Habis'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
