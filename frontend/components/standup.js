/* AdibaOS - 5-Day Standup (Right-Click Rename/Delete Headings + Clean Top Color Icons + Full Shortcuts) */

const AdibaStandup = {
  storageKey: "adibaos_standup_direct_v2",
  blockStartKey: "adibaos_standup_block_start_v1",
  columnsKey: "adibaos_standup_columns_v1",
  baseStartISO: "2027-01-01",
  copiedFormat: null,
  activeEditor: null,

  highlightColors: [
    { name: "Yellow", value: "#fef08a" },
    { name: "Bright Red", value: "#ef4444" },
    { name: "Green", value: "#bbf7d0" },
    { name: "Sky Blue", value: "#bae6fd" },
    { name: "Pink", value: "#fbcfe8" },
    { name: "Orange", value: "#fed7aa" },
    { name: "Purple", value: "#ddd6fe" },
    { name: "Teal", value: "#99f6e4" },
    { name: "Dark Purple", value: "#6d28d9" },
    { name: "Light Gray", value: "#e2e8f0" },
  ],

  fontColors: [
    { name: "Black", value: "#0f172a" },
    { name: "White", value: "#ffffff" },
    { name: "Red", value: "#dc2626" },
    { name: "Blue", value: "#1d4ed8" },
    { name: "Green", value: "#059669" },
    { name: "Purple", value: "#7c3aed" },
    { name: "Orange", value: "#ea580c" },
    { name: "Teal", value: "#0d9488" },
    { name: "Pink", value: "#db2777" },
    { name: "Gray", value: "#64748b" },
  ],

  defaultColumns(workspace) {
    if (workspace === "Personal Working") {
      return [{ key: "personal", label: "Personal" }];
    }
    return [
      { key: "atlantiqs", label: "ATLANTIQS" },
      { key: "ahmed", label: "Ahmed" },
      { key: "interns", label: "Interns" },
    ];
  },

  getColumns(workspace) {
    try {
      const all = JSON.parse(localStorage.getItem(this.columnsKey) || "{}");
      if (Array.isArray(all[workspace]) && all[workspace].length > 0) {
        return all[workspace];
      }
    } catch {
      // fallback below
    }
    return this.defaultColumns(workspace);
  },

  saveColumns(workspace, cols) {
    try {
      const all = JSON.parse(localStorage.getItem(this.columnsKey) || "{}");
      all[workspace] = cols;
      localStorage.setItem(this.columnsKey, JSON.stringify(all));
    } catch {
      // ignore
    }
  },

  openHeadingContextMenu(x, y, workspace, colKey, colLabel) {
    this.closeHeadingMenu();
    const menu = document.createElement("div");
    menu.className = "context-menu standup-heading-menu";
    menu.style.left = `${Math.min(x, window.innerWidth - 170)}px`;
    menu.style.top = `${Math.min(y, window.innerHeight - 110)}px`;

    const renameBtn = document.createElement("button");
    renameBtn.textContent = "Rename";
    renameBtn.onclick = () => {
      this.closeHeadingMenu();
      if (typeof AdibaModal !== "undefined" && typeof AdibaModal.promptText === "function") {
        AdibaModal.promptText({
          title: "Rename Heading",
          label: `New name for "${colLabel}":`,
          defaultValue: colLabel,
          onConfirm: (newName) => {
            const cols = this.getColumns(workspace).map((c) =>
              c.key === colKey ? { key: c.key, label: newName } : c
            );
            this.saveColumns(workspace, cols);
            this.render();
          },
        });
      }
    };

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";
    deleteBtn.className = "danger";
    deleteBtn.onclick = () => {
      this.closeHeadingMenu();
      const cols = this.getColumns(workspace);
      if (cols.length <= 1) return; // keep at least one column
      const next = cols.filter((c) => c.key !== colKey);
      this.saveColumns(workspace, next);
      this.render();
    };

    menu.appendChild(renameBtn);
    menu.appendChild(deleteBtn);
    document.body.appendChild(menu);
  },

  closeHeadingMenu() {
    document.querySelectorAll(".standup-heading-menu").forEach((el) => el.remove());
  },

  getData() {
    try {
      const saved = JSON.parse(localStorage.getItem(this.storageKey));
      return saved && typeof saved === "object" ? saved : {};
    } catch {
      return {};
    }
  },

  saveData(data) {
    localStorage.setItem(this.storageKey, JSON.stringify(data));
  },

  getBlockOffset() {
    const val = parseInt(localStorage.getItem(this.blockStartKey), 10);
    return Number.isNaN(val) ? 0 : val;
  },

  setBlockOffset(offset) {
    localStorage.setItem(this.blockStartKey, String(Math.max(0, offset)));
    this.render();
  },

  addDays(isoDate, days) {
    const d = new Date(isoDate + "T00:00:00");
    d.setDate(d.getDate() + days);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  },

  getDayName(isoDate) {
    return new Date(isoDate + "T00:00:00").toLocaleDateString("en-US", {
      weekday: "long",
    });
  },

  formatShortDate(isoDate) {
    const [y, m, d] = isoDate.split("-");
    return `${d}-${m}-${y.slice(2)}`;
  },

  getDayOfYear(isoDate) {
    const d = new Date(isoDate + "T00:00:00");
    const start = new Date(d.getFullYear(), 0, 0);
    return Math.floor((d - start) / (1000 * 60 * 60 * 24));
  },

  getRow(workspace, isoDate) {
    const data = this.getData();
    if (!data[workspace]) data[workspace] = {};
    return (
      data[workspace][isoDate] || {
        personal: "",
        atlantiqs: "",
        ahmed: "",
        interns: "",
      }
    );
  },

  saveEditor(el) {
    if (!el) return;
    const workspace = el.dataset.workspace;
    const iso = el.dataset.date;
    const field = el.dataset.field;
    const data = this.getData();
    if (!data[workspace]) data[workspace] = {};
    if (!data[workspace][iso]) {
      data[workspace][iso] = { personal: "", atlantiqs: "", ahmed: "", interns: "" };
    }
    data[workspace][iso][field] = el.innerHTML;
    this.saveData(data);
  },

  /* ---------- Color Pickers ---------- */
  applyHighlight(color) {
    document.execCommand("hiliteColor", false, color);
    if (this.activeEditor) this.saveEditor(this.activeEditor);
    const bar = document.getElementById("st-hl-bar");
    if (bar) bar.style.background = color;
    this.closePickers();
  },

  clearHighlight() {
    document.execCommand("hiliteColor", false, "transparent");
    if (this.activeEditor) this.saveEditor(this.activeEditor);
    this.closePickers();
  },

  applyFontColor(color) {
    document.execCommand("foreColor", false, color);
    if (this.activeEditor) this.saveEditor(this.activeEditor);
    const bar = document.getElementById("st-fc-bar");
    if (bar) bar.style.background = color;
    this.closePickers();
  },

  togglePicker(id) {
    const el = document.getElementById(id);
    if (!el) return;
    const isOpen = el.classList.contains("open");
    this.closePickers();
    if (!isOpen) el.classList.add("open");
  },

  closePickers() {
    document.querySelectorAll(".st-picker-menu").forEach((m) => m.classList.remove("open"));
  },

  /* ---------- Format Painter & Font Size (Keyboard Only) ---------- */
  copyFormat() {
    const sel = window.getSelection();
    if (!sel.rangeCount) return;
    let node = sel.getRangeAt(0).startContainer;
    if (node.nodeType === 3) node = node.parentNode;
    const computed = window.getComputedStyle(node);
    this.copiedFormat = {
      color: computed.color,
      backgroundColor: computed.backgroundColor,
      fontWeight: computed.fontWeight,
      fontStyle: computed.fontStyle,
      textDecoration: computed.textDecorationLine,
    };
  },

  pasteFormat() {
    if (!this.copiedFormat) return;
    const sel = window.getSelection();
    if (!sel.rangeCount || sel.isCollapsed) return;
    const range = sel.getRangeAt(0);
    const span = document.createElement("span");
    span.style.color = this.copiedFormat.color;
    span.style.backgroundColor =
      this.copiedFormat.backgroundColor !== "rgba(0, 0, 0, 0)"
        ? this.copiedFormat.backgroundColor
        : "transparent";
    span.style.fontWeight = this.copiedFormat.fontWeight;
    span.style.fontStyle = this.copiedFormat.fontStyle;
    span.style.textDecoration = this.copiedFormat.textDecoration;
    try {
      range.surroundContents(span);
    } catch {
      const frag = range.extractContents();
      span.appendChild(frag);
      range.insertNode(span);
    }
    if (this.activeEditor) this.saveEditor(this.activeEditor);
  },

  adjustFontSize(delta) {
    const sel = window.getSelection();
    if (!sel.rangeCount || sel.isCollapsed) return;
    let node = sel.getRangeAt(0).startContainer;
    if (node.nodeType === 3) node = node.parentNode;
    const current = parseFloat(window.getComputedStyle(node).fontSize) || 14;
    const next = Math.max(10, Math.min(36, current + delta));
    const range = sel.getRangeAt(0);
    const span = document.createElement("span");
    span.style.fontSize = next + "px";
    try {
      range.surroundContents(span);
    } catch {
      const frag = range.extractContents();
      span.appendChild(frag);
      range.insertNode(span);
    }
    if (this.activeEditor) this.saveEditor(this.activeEditor);
  },

  /* ---------- Lines & Circular Checkboxes ---------- */
  getCurrentLine(editorEl) {
    const sel = window.getSelection();
    if (!sel.rangeCount) return null;
    let node = sel.getRangeAt(0).startContainer;
    if (node.nodeType === 3) node = node.parentNode;
    while (node && node !== editorEl) {
      if (node.classList && node.classList.contains("on-task")) return node;
      if (node.parentNode === editorEl) {
        node.classList.add("on-task");
        return node;
      }
      node = node.parentNode;
    }
    return null;
  },

  createLineElement({ hasCheck = false, checked = false, indent = 0, text = "" } = {}) {
    const line = document.createElement("div");
    line.className = "on-task" + (checked ? " is-done" : "");
    line.dataset.indent = String(indent);
    line.style.paddingLeft = indent * 24 + "px";

    if (hasCheck) {
      const cb = document.createElement("span");
      cb.className = "on-circle" + (checked ? " checked" : "");
      cb.contentEditable = "false";
      line.appendChild(cb);
    }

    const txt = document.createElement("span");
    txt.className = "on-text";
    if (text) {
      txt.textContent = text;
    } else {
      txt.innerHTML = "<br>";
    }
    line.appendChild(txt);
    return line;
  },

  ensureLineWrapped(editorEl) {
    if (editorEl.children.length === 0) {
      const line = this.createLineElement({ hasCheck: false, indent: 0 });
      editorEl.appendChild(line);
      const txt = line.querySelector(".on-text");
      const range = document.createRange();
      range.setStart(txt, 0);
      range.collapse(true);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    }
  },

  toggleCheckboxAtCursor(editorEl) {
    if (!editorEl) return;
    this.ensureLineWrapped(editorEl);
    const sel = window.getSelection();
    if (!sel.rangeCount) return;

    const range = sel.getRangeAt(0);
    Array.from(editorEl.children).forEach((child) => {
      if (!child.classList.contains("on-task")) child.classList.add("on-task");
    });

    const allLines = Array.from(editorEl.querySelectorAll(".on-task"));
    let targetLines = allLines.filter((line) => {
      try {
        return range.intersectsNode(line);
      } catch {
        return false;
      }
    });

    if (targetLines.length === 0) {
      const single = this.getCurrentLine(editorEl);
      if (single) targetLines = [single];
    }
    if (targetLines.length === 0) return;

    const missingAnyCircle = targetLines.some((line) => !line.querySelector(".on-circle"));
    if (missingAnyCircle) {
      targetLines.forEach((line) => {
        if (!line.querySelector(".on-circle")) {
          const cb = document.createElement("span");
          cb.className = "on-circle";
          cb.contentEditable = "false";
          line.prepend(cb);
        }
      });
    } else {
      const allChecked = targetLines.every((line) =>
        line.querySelector(".on-circle").classList.contains("checked")
      );
      targetLines.forEach((line) => {
        const cb = line.querySelector(".on-circle");
        const nextChecked = !allChecked;
        cb.classList.toggle("checked", nextChecked);
        line.classList.toggle("is-done", nextChecked);
      });
    }

    this.saveEditor(editorEl);
  },

  flipCircle(cbEl, editorEl) {
    const isChecked = cbEl.classList.toggle("checked");
    const line = cbEl.closest(".on-task");
    if (line) line.classList.toggle("is-done", isChecked);
    this.saveEditor(editorEl || cbEl.closest(".standup-rich-editor"));
  },

  indentLine(line, delta, editorEl) {
    if (!line) return;
    const current = parseInt(line.dataset.indent || "0", 10);
    const next = Math.max(0, Math.min(8, current + delta));
    line.dataset.indent = String(next);
    line.style.paddingLeft = next * 24 + "px";
    this.saveEditor(editorEl);
  },

  bindEditors(workspace) {
    // Bind right-click Rename/Delete on Standup column headings
    document.querySelectorAll(".standup-col-heading").forEach((th) => {
      th.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        this.openHeadingContextMenu(
          e.clientX,
          e.clientY,
          workspace,
          th.dataset.colKey,
          th.dataset.colLabel
        );
      });
    });

    document.querySelectorAll(".standup-rich-editor").forEach((editor) => {
      editor.addEventListener("focus", () => {
        this.activeEditor = editor;
      });

      editor.addEventListener("input", () => this.saveEditor(editor));

      editor.addEventListener("mousedown", (e) => {
        this.activeEditor = editor;
        if (e.target.classList.contains("on-circle")) {
          e.preventDefault();
          this.flipCircle(e.target, editor);
        }
      });

      editor.addEventListener("keydown", (e) => {
        // Ctrl + 1: Circle Checkbox
        if (e.ctrlKey && e.key === "1") {
          e.preventDefault();
          e.stopPropagation();
          this.toggleCheckboxAtCursor(editor);
          return;
        }
        // Ctrl + B / I / U: Bold / Italic / Underline
        if (e.ctrlKey && !e.shiftKey && e.key.toLowerCase() === "b") {
          e.preventDefault();
          e.stopPropagation();
          document.execCommand("bold", false, null);
          this.saveEditor(editor);
          return;
        }
        if (e.ctrlKey && !e.shiftKey && e.key.toLowerCase() === "i") {
          e.preventDefault();
          document.execCommand("italic", false, null);
          this.saveEditor(editor);
          return;
        }
        if (e.ctrlKey && !e.shiftKey && e.key.toLowerCase() === "u") {
          e.preventDefault();
          document.execCommand("underline", false, null);
          this.saveEditor(editor);
          return;
        }
        // Ctrl + Shift + C / V: Copy / Paste Format
        if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "c") {
          e.preventDefault();
          this.copyFormat();
          return;
        }
        if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "v") {
          e.preventDefault();
          this.pasteFormat();
          return;
        }
        // Ctrl + Shift + > / <: Increase / Decrease Font Size
        if (e.ctrlKey && e.shiftKey && (e.key === ">" || e.key === ".")) {
          e.preventDefault();
          this.adjustFontSize(2);
          return;
        }
        if (e.ctrlKey && e.shiftKey && (e.key === "<" || e.key === ",")) {
          e.preventDefault();
          this.adjustFontSize(-2);
          return;
        }
        // Tab / Shift + Tab: Indent / Outdent
        if (e.key === "Tab") {
          e.preventDefault();
          const line = this.getCurrentLine(editor);
          this.indentLine(line, e.shiftKey ? -1 : 1, editor);
          return;
        }
        // Enter: New 1-task line keeping same indent & circle
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          const line = this.getCurrentLine(editor);
          const hasCheck = line ? !!line.querySelector(".on-circle") : false;
          const indent = line ? parseInt(line.dataset.indent || "0", 10) : 0;

          const newLine = this.createLineElement({ hasCheck, checked: false, indent });
          if (line && line.parentNode === editor) {
            line.after(newLine);
          } else {
            editor.appendChild(newLine);
          }

          const txt = newLine.querySelector(".on-text");
          const range = document.createRange();
          range.setStart(txt, 0);
          range.collapse(true);
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
          this.saveEditor(editor);
        }
      });

      editor.addEventListener("paste", (e) => {
        const htmlData = e.clipboardData.getData("text/html");
        const plainData = e.clipboardData.getData("text/plain");
        if (htmlData && htmlData.includes("on-task")) {
          e.preventDefault();
          document.execCommand("insertHTML", false, htmlData);
          this.saveEditor(editor);
          return;
        }
        if (plainData) {
          e.preventDefault();
          const lines = plainData.split(/\r?\n/);
          const currentLine = this.getCurrentLine(editor);
          const frag = document.createDocumentFragment();
          const hasCheckDefault = currentLine ? !!currentLine.querySelector(".on-circle") : false;

          lines.forEach((raw) => {
            if (!raw.trim()) return;
            const leadingSpaces = raw.match(/^\s*/)[0].replace(/\t/g, "    ").length;
            const indent = Math.min(8, Math.floor(leadingSpaces / 2));
            const cleanText = raw.trim().replace(/^[☐☑○✓\-*]\s*/, "");
            frag.appendChild(
              this.createLineElement({
                hasCheck: hasCheckDefault,
                checked: false,
                indent,
                text: cleanText,
              })
            );
          });

          if (currentLine && currentLine.parentNode === editor) {
            currentLine.after(frag);
          } else {
            editor.appendChild(frag);
          }
          this.saveEditor(editor);
        }
      });
    });

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".st-picker-wrap")) {
        this.closePickers();
      }
      if (!e.target.closest(".standup-heading-menu")) {
        this.closeHeadingMenu();
      }
    });
  },

  renderColorIcons() {
    const fcSwatches = this.fontColors
      .map(
        (c) =>
          `<button class="st-swatch" title="${c.name}" style="background:${c.value};" onmousedown="event.preventDefault(); AdibaStandup.applyFontColor('${c.value}')"></button>`
      )
      .join("");

    const hlSwatches = this.highlightColors
      .map(
        (c) =>
          `<button class="st-swatch" title="${c.name}" style="background:${c.value};" onmousedown="event.preventDefault(); AdibaStandup.applyHighlight('${c.value}')"></button>`
      )
      .join("");

    return `
      <div class="st-picker-wrap">
        <button class="st-icon-btn" title="Font Color" onmousedown="event.preventDefault(); AdibaStandup.togglePicker('st-fc-menu')">
          <span class="st-fc-glyph">A<span id="st-fc-bar" class="st-color-bar" style="background:#0f172a;"></span></span>
          <span class="st-caret">▾</span>
        </button>
        <div id="st-fc-menu" class="st-picker-menu">
          <div class="st-swatch-grid">${fcSwatches}</div>
          <button class="st-clear-btn" onmousedown="event.preventDefault(); AdibaStandup.applyFontColor('#0f172a')">Automatic</button>
        </div>
      </div>

      <div class="st-picker-wrap">
        <button class="st-icon-btn" title="Highlight Color" onmousedown="event.preventDefault(); AdibaStandup.togglePicker('st-hl-menu')">
          <span class="st-hl-glyph">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="m9 11-6 6v3h9l3-3"/>
              <path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>
            </svg>
            <span id="st-hl-bar" class="st-color-bar" style="background:#ef4444;"></span>
          </span>
          <span class="st-caret">▾</span>
        </button>
        <div id="st-hl-menu" class="st-picker-menu">
          <div class="st-swatch-grid">${hlSwatches}</div>
          <button class="st-clear-btn" onmousedown="event.preventDefault(); AdibaStandup.clearHighlight()">No Color</button>
        </div>
      </div>
    `;
  },

  render() {
    const contentArea = document.querySelector(".content-area");
    if (!contentArea) return;

    const workspace =
      typeof AdibaSidebar !== "undefined" ? AdibaSidebar.getWorkspace() : "ATLANTIQS";
    const cols = this.getColumns(workspace);
    const offset = this.getBlockOffset();

    const dates = [];
    for (let i = 0; i < 5; i++) {
      dates.push(this.addDays(this.baseStartISO, offset + i));
    }

    const headCols = cols
      .map(
        (c) =>
          `<th class="standup-col-heading" data-col-key="${c.key}" data-col-label="${c.label}" title="Right-click to Rename or Delete">${c.label}</th>`
      )
      .join("");

    const bodyRows = dates
      .map((iso) => {
        const r = this.getRow(workspace, iso);
        const dayNo = this.getDayOfYear(iso);
        const dayName = this.getDayName(iso);

        const editCols = cols
          .map(
            (c) => `
          <td class="standup-edit-cell">
            <div class="standup-rich-editor"
                 contenteditable="true"
                 data-workspace="${workspace}"
                 data-date="${iso}"
                 data-field="${c.key}">${r[c.key] || ""}</div>
          </td>`
          )
          .join("");

        return `
          <tr class="standup-row">
            <td class="standup-meta-cell">${dayNo}</td>
            <td class="standup-meta-cell">${this.formatShortDate(iso)}</td>
            <td class="standup-meta-cell">${dayName}</td>
            ${editCols}
          </tr>`;
      })
      .join("");

    contentArea.innerHTML = `
      <div class="card standup-card">
        <div class="cal-toolbar">
          <div>
            <h2>${workspace} — Standup</h2>
          </div>
          <div style="display:flex;gap:8px;align-items:center;">
            ${this.renderColorIcons()}
            <button class="icon-btn" onclick="AdibaStandup.setBlockOffset(${offset - 5})">Prev</button>
            <button class="primary-btn" onclick="AdibaStandup.setBlockOffset(${offset + 5})">Next</button>
          </div>
        </div>

        <div style="overflow-x:auto;margin-top:8px;">
          <table class="standup-table">
            <thead>
              <tr>
                <th style="width:55px;">#</th>
                <th style="width:92px;">Date</th>
                <th style="width:108px;">Day</th>
                ${headCols}
              </tr>
            </thead>
            <tbody>${bodyRows}</tbody>
          </table>
        </div>
      </div>
    `;

    this.bindEditors(workspace);
  },
};

function renderStandupView() {
  AdibaStandup.render();
}