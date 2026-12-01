import { useState } from 'react';
import { Coffee, Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { DEFAULT_MENU, MENU_CATEGORIES } from '../data/defaultMenu.js';
import { formatRupiah } from '../utils/pricing.js';

const EDITABLE_CATEGORIES = MENU_CATEGORIES.filter((c) => c !== 'Semua');

const EMPTY_FORM = {
  id: '',
  name: '',
  category: 'Coffee',
  price: '',
  description: '',
  available: true,
};

export default function MenuManagerModal({ items, onSaveItems, onClose }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    const numericPrice = Math.max(0, Number(form.price) || 0);
    if (!trimmedName || numericPrice <= 0) return;

    if (editingId) {
      onSaveItems(
        items.map((item) =>
          item.id === editingId
            ? {
                ...item,
                name: trimmedName,
                category: form.category,
                price: numericPrice,
                description: form.description.trim(),
                available: form.available,
              }
            : item
        )
      );
    } else {
      const newItem = {
        id: `menu-${Date.now()}`,
        name: trimmedName,
        category: form.category,
        price: numericPrice,
        description: form.description.trim(),
        available: form.available,
      };
      onSaveItems([newItem, ...items]);
    }

    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setForm({
      id: item.id,
      name: item.name,
      category: item.category,
      price: String(item.price),
      description: item.description || '',
      available: item.available,
    });
  };

  const toggleAvailability = (id) => {
    onSaveItems(
      items.map((item) => (item.id === id ? { ...item, available: !item.available } : item))
    );
  };

  const deleteItem = (id) => {
    onSaveItems(items.filter((item) => item.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setForm(EMPTY_FORM);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Kelola Menu">
      <div className="modal-card modal-wide">
        <div className="modal-header">
          <h3 className="modal-title">
            <Coffee size={18} />
            Kelola Menu Coffee Shop
          </h3>
          <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Tutup">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <form className="customizer-section" onSubmit={handleSubmit}>
            <h4>{editingId ? 'Edit Menu' : 'Tambah Menu Baru'}</h4>
            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="menu-name">Nama Menu</label>
                <input
                  id="menu-name"
                  className="input"
                  placeholder="Misal: Hazelnut Latte"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="menu-cat">Kategori</label>
                <select
                  id="menu-cat"
                  className="select"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {EDITABLE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label className="field-label" htmlFor="menu-price">Harga (Rp)</label>
                <input
                  id="menu-price"
                  type="number"
                  min="1"
                  className="input"
                  placeholder="28000"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="menu-desc">Deskripsi Singkat</label>
                <input
                  id="menu-desc"
                  className="input"
                  placeholder="Kopi susu dengan sirup hazelnut"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              {editingId && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setEditingId(null);
                    setForm(EMPTY_FORM);
                  }}
                >
                  Batal Edit
                </button>
              )}
              <button type="submit" className="btn btn-primary btn-sm">
                <Plus size={15} />
                {editingId ? 'Simpan Perubahan' : 'Tambah Menu'}
              </button>
            </div>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {items.map((item) => (
              <div key={item.id} className="list-row">
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                    {item.name}{' '}
                    <span className="menu-card-badge" style={{ marginBottom: 0, marginLeft: 6 }}>
                      {item.category}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#6b5b53' }}>
                    {formatRupiah(item.price)} • {item.available ? 'Tersedia' : 'Habis'}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${item.available ? 'btn-secondary' : 'btn-soft'}`}
                    onClick={() => toggleAvailability(item.id)}
                  >
                    {item.available ? 'Tandai Habis' : 'Aktifkan'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => startEdit(item)}
                    aria-label={`Edit ${item.name}`}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger-soft btn-sm"
                    onClick={() => deleteItem(item.id)}
                    aria-label={`Hapus ${item.name}`}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onSaveItems(DEFAULT_MENU)}
          >
            <RotateCcw size={15} />
            Reset Menu Awal
          </button>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}
