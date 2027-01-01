/* AdibaOS - Trash / Recycle Bin Service (Clean English UI) */

const AdibaTrash = {
  storageKey: "adibaos_trash_v1",

  getAll() {
    try {
      const saved = JSON.parse(localStorage.getItem(this.storageKey) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  },

  saveAll(items) {
    localStorage.setItem(this.storageKey, JSON.stringify(items));
  },

  add(item) {
    const trash = this.getAll();
    trash.unshift(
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
    this.saveAll(trash);
  },

  restore(id) {
    const trash = this.getAll();
    const target = trash.find((item) => item.id === id);
    if (!target) return;

    if (typeof AdibaStorage !== "undefined" && typeof AdibaStorage.getItems === "function") {
      const items = AdibaStorage.getItems();
      const restoredItem = Object.assign({}, target);
      delete restoredItem.deletedAt;
      items.unshift(restoredItem);
      AdibaStorage.saveItems(items);
    }

    // Remove from Trash after restoring
    this.saveAll(trash.filter((item) => item.id !== id));
    this.renderView();
  },

  deletePermanently(id) {
    if (!confirm("Permanently delete this item?")) return;
    this.saveAll(this.getAll().filter((item) => item.id !== id));
    this.renderView();
  },

  emptyTrash() {
    if (!confirm("Permanently empty the entire Trash?")) return;
    this.saveAll([]);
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

    const trash = this.getAll();

    const listHtml =
      trash.length === 0
        ? `<div class="card"><p style="color:#475569;font-size:14px;">Trash is empty.</p></div>`
        : trash
            .map(
              (item) => `
              <div class="task-row">
                <div class="task-title">
                  ${this.escape(item.title || "Untitled Item")}
                  <small style="color:#64748b;font-weight:600;margin-left:8px;">
                    ${this.escape(item.type || "Item")}
                  </small>
                </div>
                <button class="icon-btn" onclick="AdibaTrash.restore('${item.id}')">Restore</button>
                <button class="icon-btn" style="color:#dc2626;" onclick="AdibaTrash.deletePermanently('${item.id}')">Delete</button>
              </div>
            `
            )
            .join("");

    contentArea.innerHTML = `
      <div class="card">
        <div class="cal-toolbar">
          <div>
            <h2>Trash / Recycle Bin</h2>
            <p style="color:#475569;font-size:13.5px;">Deleted items are safely stored here (${trash.length}).</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="icon-btn" onclick="AdibaRouter.go('Settings')">Back to Settings</button>
            <button class="primary-btn" onclick="AdibaTrash.emptyTrash()">Empty Trash</button>
          </div>
        </div>
      </div>
      ${listHtml}
    `;
  },
};