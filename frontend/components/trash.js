/* AdibaOS - Trash / Recycle Bin (English UI) */

const AdibaTrash = {
  storageKey: "adibaos_trash_v1",

  getItems() {
    try {
      const saved = JSON.parse(localStorage.getItem(this.storageKey) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  },

  saveItems(items) {
    localStorage.setItem(this.storageKey, JSON.stringify(items));
  },

  add(item) {
    const items = this.getItems();
    items.unshift(
      Object.assign(
        {
          id: "tr_" + Date.now(),
          title: "Untitled Item",
          type: "Item",
          deletedAt: new Date().toLocaleString(),
        },
        item
      )
    );
    this.saveItems(items);
  },

  restore(id) {
    const items = this.getItems();
    const target = items.find((i) => i.id === id);
    this.saveItems(items.filter((i) => i.id !== id));
    this.renderView();
    return target || null;
  },

  removePermanent(id) {
    this.saveItems(this.getItems().filter((i) => i.id !== id));
    this.renderView();
  },

  emptyTrash() {
    this.saveItems([]);
    this.renderView();
  },

  escape(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  },

  renderView() {
    const contentArea = document.querySelector(".content-area");
    if (!contentArea) return;

    const items = this.getItems();
    const listHtml =
      items.length === 0
        ? `<p style="color:#475569;font-size:13.5px;padding:12px 0;">Trash is empty.</p>`
        : items
            .map(
              (item) => `
              <div class="task-row">
                <div class="task-title">
                  ${this.escape(item.title)}
                  <small style="color:#64748b;font-weight:600;margin-left:8px;">${this.escape(item.type || "Item")}</small>
                </div>
                <button class="icon-btn" onclick="AdibaTrash.restore('${item.id}')">Restore</button>
                <button class="icon-btn" style="color:#dc2626;" onclick="AdibaTrash.removePermanent('${item.id}')">Delete</button>
              </div>
            `
            )
            .join("");

    contentArea.innerHTML = `
      <div class="card">
        <div class="cal-toolbar">
          <h2>Trash / Recycle Bin</h2>
          <div style="display:flex;gap:8px;">
            <button class="icon-btn" onclick="AdibaRouter.go('Settings')">Back to Settings</button>
            <button class="primary-btn" onclick="AdibaTrash.emptyTrash()">Empty Trash</button>
          </div>
        </div>
        ${listHtml}
      </div>
    `;
  },
};