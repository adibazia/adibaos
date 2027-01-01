/* AdibaOS - Resizable, Collapsible, Editable Sidebar (Template Picker + Isolated Custom Tabs) */

const AdibaSidebar = {
  navKey: "adibaos_nav_items_v4",
  tabTypesKey: "adibaos_custom_tab_types_v1",
  collapsedKey: "adibaos_sidebar_collapsed_v1",
  widthKey: "adibaos_sidebar_width_v1",
  workspaceKey: "adibaos_workspace_v1",

  defaultItems: [
    "Today",
    "Standup",
    "Calendar",
    "Content Vault",
    "Notes",
    "Passwords",
    "Settings",
  ],

  getItems() {
    try {
      const saved = JSON.parse(localStorage.getItem(this.navKey));
      if (Array.isArray(saved) && saved.length > 0) {
        return saved.filter(
          (item) => item !== "Home" && item !== "Interns" && item !== "Kanban"
        );
      }
      return [...this.defaultItems];
    } catch {
      return [...this.defaultItems];
    }
  },

  saveItems(items) {
    localStorage.setItem(this.navKey, JSON.stringify(items));
  },

  getTabTypes() {
    try {
      const saved = JSON.parse(localStorage.getItem(this.tabTypesKey));
      return saved && typeof saved === "object" ? saved : {};
    } catch {
      return {};
    }
  },

  getTabType(label) {
    const map = this.getTabTypes();
    return map[label] || "notes";
  },

  setTabType(label, type) {
    const map = this.getTabTypes();
    map[label] = type;
    localStorage.setItem(this.tabTypesKey, JSON.stringify(map));
  },

  renameTabType(oldLabel, newLabel) {
    const map = this.getTabTypes();
    if (map[oldLabel]) {
      map[newLabel] = map[oldLabel];
      delete map[oldLabel];
      localStorage.setItem(this.tabTypesKey, JSON.stringify(map));
    }
  },

  getWorkspace() {
    return localStorage.getItem(this.workspaceKey) || "ATLANTIQS";
  },

  setWorkspace(name, goHome = false) {
    localStorage.setItem(this.workspaceKey, name);
    document.querySelectorAll(".switch-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.textContent.trim() === name);
    });
    if (goHome) {
      AdibaRouter.go("Home");
      setTimeout(() => {
        if (window.AdibaCurrentView === "Home") AdibaRouter.go("Home");
      }, 50);
    } else {
      const activeNav = document.querySelector(".nav-item.active");
      const page = activeNav ? activeNav.textContent.trim() : "Home";
      const titleEl = document.getElementById("page-title");
      if (titleEl) titleEl.textContent = `${name} — ${page}`;
    }
  },

  isCollapsed() {
    return localStorage.getItem(this.collapsedKey) === "true";
  },

  toggleCollapse() {
    const shell = document.querySelector(".app-shell");
    if (!shell) return;
    const next = !shell.classList.contains("sidebar-collapsed");
    shell.classList.toggle("sidebar-collapsed", next);
    localStorage.setItem(this.collapsedKey, String(next));
  },

  initResizer() {
    const sidebar = document.querySelector(".sidebar");
    if (!sidebar) return;

    const savedWidth = parseInt(localStorage.getItem(this.widthKey), 10);
    if (savedWidth >= 190 && savedWidth <= 440) {
      sidebar.style.width = savedWidth + "px";
      sidebar.style.minWidth = savedWidth + "px";
    }

    let resizer = document.getElementById("sidebar-resizer");
    if (!resizer) {
      resizer = document.createElement("div");
      resizer.id = "sidebar-resizer";
      resizer.className = "sidebar-resizer";
      resizer.title = "Drag to resize sidebar";
      sidebar.appendChild(resizer);
    }

    let isDragging = false;

    resizer.addEventListener("mousedown", (e) => {
      isDragging = true;
      document.body.style.userSelect = "none";
      document.body.style.cursor = "ew-resize";
      e.preventDefault();
    });

    document.addEventListener("mousemove", (e) => {
      if (!isDragging) return;
      const newWidth = Math.min(440, Math.max(190, e.clientX));
      sidebar.style.width = newWidth + "px";
      sidebar.style.minWidth = newWidth + "px";
      localStorage.setItem(this.widthKey, String(newWidth));
    });

    document.addEventListener("mouseup", () => {
      if (!isDragging) return;
      isDragging = false;
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    });
  },

  openAddTabModal() {
    if (typeof AdibaModal === "undefined") return;
    const backdrop = AdibaModal.open({
      title: "Add Sidebar Tab",
      bodyHtml: `
        <label style="display:block;font-size:13px;font-weight:600;color:#334155;margin-bottom:6px;">Tab Name</label>
        <input id="new-tab-name-input" class="modal-input" type="text" placeholder="e.g., Ideas, Clients, Habits" />
        <label style="display:block;font-size:13px;font-weight:600;color:#334155;margin-bottom:6px;">Layout Type</label>
        <select id="new-tab-type-select" class="modal-select">
          <option value="notes">Notes Grid (Cards for Ideas / Research)</option>
          <option value="checklist">Checklist (To-Do / Habits)</option>
          <option value="table">Simple Table (Clients / Tracker)</option>
        </select>
      `,
      actionsHtml: `
        <button class="icon-btn" id="new-tab-cancel">Cancel</button>
        <button class="primary-btn" id="new-tab-create">Create Tab</button>
      `,
    });

    const input = backdrop.querySelector("#new-tab-name-input");
    const select = backdrop.querySelector("#new-tab-type-select");
    input.focus();

    const create = () => {
      const newName = input.value.trim();
      const layoutType = select.value || "notes";
      if (!newName) return;

      const list = this.getItems();
      if (!list.includes(newName)) {
        list.push(newName);
        this.saveItems(list);
      }
      this.setTabType(newName, layoutType);
      AdibaModal.close();
      this.render();
      AdibaRouter.go(newName);
    };

    backdrop.querySelector("#new-tab-create").onclick = create;
    backdrop.querySelector("#new-tab-cancel").onclick = () => AdibaModal.close();
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") create();
      if (e.key === "Escape") AdibaModal.close();
    });
  },

  render() {
    const navList = document.querySelector(".nav-list");
    if (!navList) return;

    const items = this.getItems();
    const currentActive = document.querySelector(".nav-item.active")?.textContent.trim() || "";

    navList.innerHTML = "";

    items.forEach((label) => {
      const btn = document.createElement("button");
      btn.className = "nav-item" + (label === currentActive ? " active" : "");
      btn.textContent = label;

      btn.addEventListener("click", () => {
        AdibaRouter.go(label);
      });

      btn.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        this.openContextMenu(e.clientX, e.clientY, label);
      });

      navList.appendChild(btn);
    });

    const addBtn = document.createElement("button");
    addBtn.className = "sidebar-add-btn";
    addBtn.textContent = "+ Add Tab";
    addBtn.addEventListener("click", () => this.openAddTabModal());
    navList.appendChild(addBtn);
  },

  openContextMenu(x, y, label) {
    this.closeContextMenu();
    const menu = document.createElement("div");
    menu.className = "context-menu";
    menu.style.left = `${Math.min(x, window.innerWidth - 170)}px`;
    menu.style.top = `${Math.min(y, window.innerHeight - 100)}px`;

    const renameBtn = document.createElement("button");
    renameBtn.textContent = "Rename";
    renameBtn.onclick = () => {
      this.closeContextMenu();
      AdibaModal.promptText({
        title: "Rename Tab",
        label: `New name for "${label}":`,
        defaultValue: label,
        onConfirm: (newName) => {
          const list = this.getItems().map((item) => (item === label ? newName : item));
          this.saveItems(list);
          this.renameTabType(label, newName);
          this.render();
          if (window.AdibaCurrentView === label) {
            AdibaRouter.go(newName);
          }
        },
      });
    };

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.className = "danger";
    deleteBtn.onclick = () => {
      this.closeContextMenu();
      const list = this.getItems().filter((item) => item !== label);
      if (list.length === 0) return;
      this.saveItems(list);
      this.render();
      if (document.querySelector(".nav-item.active")?.textContent.trim() === label) {
        AdibaRouter.go("Home");
      }
    };

    menu.appendChild(renameBtn);
    menu.appendChild(deleteBtn);
    document.body.appendChild(menu);
  },

  closeContextMenu() {
    document.querySelectorAll(".context-menu").forEach((el) => el.remove());
  },

  init() {
    const shell = document.querySelector(".app-shell");
    if (shell && this.isCollapsed()) {
      shell.classList.add("sidebar-collapsed");
    }

    const brand = document.querySelector(".brand");
    if (brand) {
      brand.addEventListener("click", () => AdibaRouter.go("Home"));
    }

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".context-menu")) {
        this.closeContextMenu();
      }
    });

    const toggleBtn = document.getElementById("sidebar-toggle-btn");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => this.toggleCollapse());
    }

    document.querySelectorAll(".switch-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.setWorkspace(btn.textContent.trim(), true);
      });
    });

    this.render();
    this.setWorkspace(this.getWorkspace(), false);
    this.initResizer();
  },
};

/* ---------- Isolated Custom Tab Renderers (Checklist & Simple Table) ---------- */
const AdibaCustomTab = {
  getKey(kind, workspace, tabName) {
    return `adibaos_custom_${kind}_${workspace}_${tabName}`;
  },

  load(kind, workspace, tabName) {
    try {
      const saved = JSON.parse(localStorage.getItem(this.getKey(kind, workspace, tabName)));
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  },

  save(kind, workspace, tabName, items) {
    localStorage.setItem(this.getKey(kind, workspace, tabName), JSON.stringify(items));
  },

  escape(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  },

  renderChecklist(tabName) {
    const contentArea = document.querySelector(".content-area");
    if (!contentArea) return;
    const workspace = AdibaSidebar.getWorkspace();
    const items = this.load("checklist", workspace, tabName);

    const rowsHtml =
      items.length === 0
        ? `<p style="color:#64748b;font-size:13.5px;text-align:center;padding:24px 0;">No items in ${this.escape(tabName)} yet.</p>`
        : items
            .map(
              (item) => `
          <div class="task-row ${item.done ? "is-done" : ""}" style="display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:8px;background:#fff;">
            <input type="checkbox" ${item.done ? "checked" : ""} style="width:16px;height:16px;accent-color:#1d4ed8;cursor:pointer;" onchange="AdibaCustomTab.toggleCheck('${this.escape(tabName)}', '${item.id}')" />
            <span style="flex:1;font-size:13.5px;font-weight:600;color:#0f172a;${item.done ? "text-decoration:line-through;opacity:0.65;" : ""}">${this.escape(item.text)}</span>
            <button class="icon-btn" style="padding:4px 8px;font-size:12px;color:#dc2626;" onclick="AdibaCustomTab.deleteCheck('${this.escape(tabName)}', '${item.id}')">Delete</button>
          </div>`
            )
            .join("");

    contentArea.innerHTML = `
      <div class="card standup-card">
        <div class="cal-toolbar">
          <h2>${this.escape(workspace)} — ${this.escape(tabName)}</h2>
          <button class="primary-btn" onclick="AdibaCustomTab.addCheck('${this.escape(tabName)}')">+ Add Item</button>
        </div>
        <div style="margin-top:12px;">${rowsHtml}</div>
      </div>
    `;
  },

  addCheck(tabName) {
    AdibaModal.promptText({
      title: `Add to ${tabName}`,
      label: "Item text:",
      placeholder: "Write item...",
      onConfirm: (text) => {
        const ws = AdibaSidebar.getWorkspace();
        const items = this.load("checklist", ws, tabName);
        items.unshift({ id: "c_" + Date.now(), text, done: false });
        this.save("checklist", ws, tabName, items);
        this.renderChecklist(tabName);
      },
    });
  },

  toggleCheck(tabName, id) {
    const ws = AdibaSidebar.getWorkspace();
    const items = this.load("checklist", ws, tabName).map((it) =>
      it.id === id ? { ...it, done: !it.done } : it
    );
    this.save("checklist", ws, tabName, items);
    this.renderChecklist(tabName);
  },

  deleteCheck(tabName, id) {
    const ws = AdibaSidebar.getWorkspace();
    const items = this.load("checklist", ws, tabName).filter((it) => it.id !== id);
    this.save("checklist", ws, tabName, items);
    this.renderChecklist(tabName);
  },

  renderTable(tabName) {
    const contentArea = document.querySelector(".content-area");
    if (!contentArea) return;
    const workspace = AdibaSidebar.getWorkspace();
    const rows = this.load("table", workspace, tabName);

    const bodyHtml =
      rows.length === 0
        ? `<tr><td colspan="4" style="text-align:center;color:#64748b;padding:24px;">No rows in ${this.escape(tabName)} yet. Click <strong>+ Add Row</strong> to start.</td></tr>`
        : rows
            .map(
              (r) => `
          <tr class="standup-row">
            <td class="standup-edit-cell" style="padding:8px;">
              <input type="text" value="${this.escape(r.col1)}" placeholder="Name..." style="width:100%;border:none;outline:none;background:transparent;font-size:13.5px;font-weight:700;color:#0f172a;" oninput="AdibaCustomTab.updateRow('${this.escape(tabName)}', '${r.id}', 'col1', this.value)" />
            </td>
            <td class="standup-edit-cell" style="padding:8px;">
              <input type="text" value="${this.escape(r.col2)}" placeholder="Details..." style="width:100%;border:none;outline:none;background:transparent;font-size:13.5px;color:#0f172a;" oninput="AdibaCustomTab.updateRow('${this.escape(tabName)}', '${r.id}', 'col2', this.value)" />
            </td>
            <td class="standup-edit-cell" style="padding:8px;">
              <input type="text" value="${this.escape(r.col3)}" placeholder="Notes / Status..." style="width:100%;border:none;outline:none;background:transparent;font-size:13.5px;color:#0f172a;" oninput="AdibaCustomTab.updateRow('${this.escape(tabName)}', '${r.id}', 'col3', this.value)" />
            </td>
            <td style="width:70px;text-align:center;">
              <button class="icon-btn" style="padding:4px 8px;font-size:12px;color:#dc2626;" onclick="AdibaCustomTab.deleteRow('${this.escape(tabName)}', '${r.id}')">&times;</button>
            </td>
          </tr>`
            )
            .join("");

    contentArea.innerHTML = `
      <div class="card standup-card">
        <div class="cal-toolbar">
          <h2>${this.escape(workspace)} — ${this.escape(tabName)}</h2>
          <button class="primary-btn" onclick="AdibaCustomTab.addRow('${this.escape(tabName)}')">+ Add Row</button>
        </div>
        <div style="overflow-x:auto;margin-top:10px;">
          <table class="standup-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Details</th>
                <th>Notes</th>
                <th style="width:70px;"></th>
              </tr>
            </thead>
            <tbody>${bodyHtml}</tbody>
          </table>
        </div>
      </div>
    `;
  },

  addRow(tabName) {
    const ws = AdibaSidebar.getWorkspace();
    const rows = this.load("table", ws, tabName);
    rows.push({ id: "r_" + Date.now(), col1: "", col2: "", col3: "" });
    this.save("table", ws, tabName, rows);
    this.renderTable(tabName);
  },

  updateRow(tabName, id, field, value) {
    const ws = AdibaSidebar.getWorkspace();
    const rows = this.load("table", ws, tabName).map((r) =>
      r.id === id ? { ...r, [field]: value } : r
    );
    this.save("table", ws, tabName, rows);
  },

  deleteRow(tabName, id) {
    const ws = AdibaSidebar.getWorkspace();
    const rows = this.load("table", ws, tabName).filter((r) => r.id !== id);
    this.save("table", ws, tabName, rows);
    this.renderTable(tabName);
  },
};

const AdibaRouter = {
  go(label) {
    const contentArea = document.querySelector(".content-area");
    if (!contentArea) return;

    contentArea.classList.toggle("is-home", label === "Home");

    document.querySelectorAll(".nav-item, .mobile-nav-item").forEach((el) => {
      el.classList.toggle("active", el.textContent.trim() === label);
    });

    const titleEl = document.getElementById("page-title");
    if (titleEl) {
      titleEl.textContent = `${AdibaSidebar.getWorkspace()} — ${label}`;
    }

    if (label === "Home") {
      if (typeof renderHomeView === "function") renderHomeView();
    } else if (label === "Today") {
      if (typeof renderTodayView === "function") renderTodayView();
    } else if (label === "Standup") {
      if (typeof renderStandupView === "function") renderStandupView();
    } else if (label === "Calendar") {
      if (typeof AdibaCalendar !== "undefined") AdibaCalendar.render();
    } else if (label === "Notes") {
      if (typeof renderNotesCanvasView === "function") renderNotesCanvasView("Notes");
    } else if (label === "Settings" || label === "More") {
      this.renderSettings();
    } else if (label === "Content Vault" || label === "Vault") {
      if (typeof renderVaultView === "function") renderVaultView();
    } else if (label === "Passwords") {
      if (typeof renderPasswordVaultView === "function") renderPasswordVaultView();
    } else {
      const tabType = AdibaSidebar.getTabType(label);
      if (tabType === "checklist") {
        AdibaCustomTab.renderChecklist(label);
      } else if (tabType === "table") {
        AdibaCustomTab.renderTable(label);
      } else {
        if (typeof renderNotesCanvasView === "function") renderNotesCanvasView(label);
      }
    }
  },

  getActiveTheme() {
    const saved = localStorage.getItem("adibaos_theme_v1");
    if (saved) return saved;
    const sheet = document.getElementById("theme-stylesheet");
    if (sheet && sheet.getAttribute("href") && sheet.getAttribute("href").includes("custom-theme")) {
      return "custom";
    }
    return "winter";
  },

  isSnowEnabled() {
    if (typeof AdibaSnow !== "undefined" && typeof AdibaSnow.enabled === "boolean") {
      return AdibaSnow.enabled;
    }
    return localStorage.getItem("adibaos_snow_enabled_v1") !== "false";
  },

  applyTheme(themeName) {
    localStorage.setItem("adibaos_theme_v1", themeName);
    if (typeof AdibaThemes !== "undefined" && typeof AdibaThemes.apply === "function") {
      AdibaThemes.apply(themeName);
    }
    this.renderSettings();
  },

  toggleSnow() {
    if (typeof AdibaSnow !== "undefined" && typeof AdibaSnow.toggle === "function") {
      AdibaSnow.toggle();
    }
    const next = !this.isSnowEnabled();
    localStorage.setItem("adibaos_snow_enabled_v1", String(next));
    this.renderSettings();
  },

  renderSettings() {
    const contentArea = document.querySelector(".content-area");
    if (!contentArea) return;

    const activeTheme = this.getActiveTheme();
    const snowOn = this.isSnowEnabled();

    contentArea.innerHTML = `
      <div class="card">
        <h2>Keyboard Shortcuts</h2>
        <p style="margin-bottom:12px;">Quick keys for editing and navigation.</p>
        <button class="primary-btn" onclick="AdibaModal.openShortcutsModal()">View Shortcuts Guide</button>
      </div>

      <div class="card">
        <h2>Theme &amp; Atmosphere</h2>
        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:10px;">
          <button class="${activeTheme === "winter" ? "primary-btn" : "icon-btn"}" onclick="AdibaRouter.applyTheme('winter')">Winter Cloudy</button>
          <button class="${activeTheme === "custom" ? "primary-btn" : "icon-btn"}" onclick="AdibaRouter.applyTheme('custom')">Custom / Seasonal</button>
          <button class="${snowOn ? "primary-btn" : "icon-btn"}" onclick="AdibaRouter.toggleSnow()">Toggle Snowfall</button>
        </div>
      </div>

      <div class="card">
        <h2>Trash / Recycle Bin</h2>
        <p style="margin-bottom:12px;">Restore or permanently delete items.</p>
        <button class="icon-btn" onclick="AdibaTrash.renderView()">Open Trash</button>
      </div>

      <div class="card">
        <h2>Notifications &amp; Alarms</h2>
        <button class="primary-btn" style="margin-top:8px;" onclick="if (typeof AdibaNotify !== 'undefined' && typeof AdibaNotify.openFeaturesModal === 'function') { AdibaNotify.openFeaturesModal(); } else if (typeof AdibaModal !== 'undefined' && typeof AdibaModal.openNotificationsModal === 'function') { AdibaModal.openNotificationsModal(); }">Features</button>
      </div>
    `;
  },
};

document.addEventListener("keydown", (e) => {
  if (
    e.target.tagName === "INPUT" ||
    e.target.tagName === "TEXTAREA" ||
    e.target.tagName === "SELECT" ||
    e.target.isContentEditable
  ) {
    return;
  }
  if (e.ctrlKey && e.key.toLowerCase() === "b") {
    e.preventDefault();
    AdibaSidebar.toggleCollapse();
  } else if (e.ctrlKey && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (typeof openSearchModal === "function") openSearchModal();
  } else if (e.ctrlKey && e.key.toLowerCase() === "n") {
    e.preventDefault();
    if (typeof AdibaQuickAdd !== "undefined") AdibaQuickAdd.open();
    else if (typeof AdibaTasks !== "undefined") AdibaTasks.openAdd();
  } else if (e.altKey && e.key.toLowerCase() === "h") {
    e.preventDefault();
    AdibaRouter.go("Home");
  } else if (e.altKey && e.key.toLowerCase() === "t") {
    e.preventDefault();
    AdibaRouter.go("Today");
  } else if (e.altKey && e.key.toLowerCase() === "c") {
    e.preventDefault();
    AdibaRouter.go("Calendar");
  } else if (e.altKey && e.key.toLowerCase() === "s") {
    e.preventDefault();
    AdibaRouter.go("Settings");
  }
});

/* Lock Home Screen so no old script can overwrite it on load, Ctrl+R, or workspace switch */
window.AdibaCurrentView = "Home";

const _originalGo = AdibaRouter.go.bind(AdibaRouter);
AdibaRouter.go = function (label) {
  window.AdibaCurrentView = label;
  _originalGo(label);
};

function forceHomeOnBoot() {
  if (window.AdibaCurrentView === "Home") {
    AdibaRouter.go("Home");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  AdibaSidebar.init();
  forceHomeOnBoot();
  setTimeout(forceHomeOnBoot, 60);
  setTimeout(forceHomeOnBoot, 200);
});

window.addEventListener("load", () => {
  forceHomeOnBoot();
  setTimeout(forceHomeOnBoot, 100);
});