/* AdibaOS - Local Storage Service */
/* Saara data yahan safely save aur load hoga */

const STORAGE_KEYS = {
  items: "adibaos_items_v1",
  trash: "adibaos_trash_v1",
  settings: "adibaos_settings_v1",
};

const AdibaStorage = {
  // Saare saved items nikalne ke liye
  getItems() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.items);
      return raw ? JSON.parse(raw) : [];
    } catch (error) {
      console.error("Storage read error:", error);
      return [];
    }
  },

  // Saare items save karne ke liye
  saveItems(items) {
    try {
      localStorage.setItem(STORAGE_KEYS.items, JSON.stringify(items));
      return true;
    } catch (error) {
      console.error("Storage save error:", error);
      return false;
    }
  },

  // Ek naya item add karne ke liye
  addItem(item) {
    const items = this.getItems();
    const newItem = {
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      ...item,
    };
    items.unshift(newItem);
    this.saveItems(items);
    return newItem;
  },

  // Item delete kar ke Trash mein bhejne ke liye
  deleteItem(id) {
    const items = this.getItems();
    const found = items.find((x) => x.id === id);
    const remaining = items.filter((x) => x.id !== id);
    this.saveItems(remaining);

    if (found) {
      const trash = this.getTrash();
      trash.unshift({ ...found, deletedAt: new Date().toISOString() });
      localStorage.setItem(STORAGE_KEYS.trash, JSON.stringify(trash));
    }
  },

  // Trash nikalne ke liye
  getTrash() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.trash);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },
};