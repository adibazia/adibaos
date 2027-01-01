/* AdibaOS - Clean Cloudy Notes Grid (Dynamic Tab Headings & Isolated Data per Tab) */

const AdibaNotesCanvas = {
  baseStorageKey: "adibaos_notes_canvas_v3",
  currentTab: "Notes",
  copiedFormat: null,
  activeBoxEditor: null,

  getStorageKey(tabName = "Notes") {
    return tabName === "Notes"
      ? this.baseStorageKey
      : `${this.baseStorageKey}_${tabName.toLowerCase().replace(/\s+/g, "_")}`;
  },

  getAll(tabName = this.currentTab) {
    try {
      const saved = JSON.parse(localStorage.getItem(this.getStorageKey(tabName)));
      return saved && typeof saved === "object" ? saved : {};
    } catch {
      return {};
    }
  },

  saveAll(data, tabName = this.currentTab) {
    localStorage.setItem(this.getStorageKey(tabName), JSON.stringify(data));
  },

  getBoxes(workspace, tabName = this.currentTab) {
    const all = this.getAll(tabName);
    return Array.isArray(all[workspace]) ? all[workspace] : [];
  },

  saveBoxes(workspace, boxes, tabName = this.currentTab) {
    const all = this.getAll(tabName);
    all[workspace] = boxes;
    this.saveAll(all, tabName);
  },

  addBox(workspace) {
    const boxes = this.getBoxes(workspace, this.currentTab);
    const id = "note_" + Date.now();
    boxes.unshift({
      id,
      title: "Untitled Note",
      html: `<div class="on-task" data-indent="0" style="padding-left:0px;"><span class="on-text"><br></span></div>`,
      updatedAt: new Date().toLocaleDateString("en-GB"),
    });
    this.saveBoxes(workspace, boxes, this.currentTab);
    this.render(this.currentTab);

    setTimeout(() => {
      const titleEl = document.querySelector(`.note-card-title[data-id="${id}"]`);
      if (titleEl) {
        titleEl.focus();
        titleEl.select();
      }
    }, 30);
  },

  updateTitle(workspace, id, newTitle) {
    const boxes = this.getBoxes(workspace, this.currentTab);
    const box = boxes.find((b) => b.id === id);
    if (box) {
      box.title = newTitle.trim() || "Untitled Note";
      box.updatedAt = new Date().toLocaleDateString("en-GB");
      this.saveBoxes(workspace, boxes, this.currentTab);
    }
  },

  updateContent(workspace, id, html) {
    const boxes = this.getBoxes(workspace, this.currentTab);
    const box = boxes.find((b) => b.id === id);
    if (box) {
      box.html = html;
      box.updatedAt = new Date().toLocaleDateString("en-GB");
      this.saveBoxes(workspace, boxes, this.currentTab);
    }
  },

  deleteBox(workspace, id) {
    const boxes = this.getBoxes(workspace, this.currentTab).filter((b) => b.id !== id);
    this.saveBoxes(workspace, boxes, this.currentTab);
    this.render(this.currentTab);
  },

  /* ---------- Rich-Text & Checkbox Helpers ---------- */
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
    if (text) txt.textContent = text;
    else txt.innerHTML = "<br>";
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

  toggleCheckbox(editorEl, workspace, id) {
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

    const missingAny = targetLines.some((line) => !line.querySelector(".on-circle"));
    if (missingAny) {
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

    this.updateContent(workspace, id, editorEl.innerHTML);
  },

  indentLine(line, delta, editorEl, workspace, id) {
    if (!line) return;
    const current = parseInt(line.dataset.indent || "0", 10);
    const next = Math.max(0, Math.min(8, current + delta));
    line.dataset.indent = String(next);
    line.style.paddingLeft = next * 24 + "px";
    this.updateContent(workspace, id, editorEl.innerHTML);
  },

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

  pasteFormat(editorEl, workspace, id) {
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
    this.updateContent(workspace, id, editorEl.innerHTML);
  },

  adjustFontSize(delta, editorEl, workspace, id) {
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
    this.updateContent(workspace, id, editorEl.innerHTML);
  },

  injectStyles() {
    if (document.getElementById("adiba-notes-grid-style")) return;
    const style = document.createElement("style");
    style.id = "adiba-notes-grid-style";
    style.textContent = `
      .notes-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
        gap: 16px;
        margin-top: 14px;
        align-items: start;
      }
      .note-card {
        background: rgba(255, 255, 255, 0.92);
        border: 1.5px solid #dbeafe;
        border-radius: 14px;
        box-shadow: 0 6px 18px rgba(15, 23, 42, 0.06);
        overflow: hidden;
        transition: border-color 0.2s, box-shadow 0.2s;
      }
      .note-card:focus-within {
        border-color: #60a5fa;
        box-shadow: 0 10px 24px rgba(37, 99, 235, 0.12);
      }
      .note-card-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 10px 12px;
        background: linear-gradient(180deg, #eff6ff 0%, #f8fafc 100%);
        border-bottom: 1px solid #e2e8f0;
      }
      .note-card-title {
        flex: 1;
        border: none;
        outline: none;
        background: transparent;
        font-family: inherit;
        font-size: 14.5px;
        font-weight: 800;
        color: #0f172a;
        padding: 2px 4px;
        border-radius: 6px;
      }
      .note-card-title:focus {
        background: #ffffff;
        box-shadow: 0 0 0 2px #bfdbfe;
      }
      .note-del-btn {
        border: none;
        background: transparent;
        color: #94a3b8;
        font-size: 18px;
        line-height: 1;
        cursor: pointer;
        padding: 2px 6px;
        border-radius: 6px;
      }
      .note-del-btn:hover {
        color: #dc2626;
        background: #fee2e2;
      }
      .note-rich-editor {
        padding: 12px 14px;
        min-height: 120px;
        outline: none;
        font-size: 13.5px;
        line-height: 1.55;
        color: #0f172a;
        word-break: break-word;
      }
      .note-card-footer {
        padding: 6px 14px 10px;
        font-size: 11px;
        font-weight: 600;
        color: #94a3b8;
        text-align: right;
      }
      .notes-empty {
        text-align: center;
        padding: 40px 20px;
        color: #64748b;
        font-size: 14px;
        font-weight: 600;
        border: 1.5px dashed #cbd5e1;
        border-radius: 14px;
        background: rgba(248, 250, 252, 0.7);
        margin-top: 14px;
      }
    `;
    document.head.appendChild(style);
  },

  bindCards(workspace) {
    document.querySelectorAll(".note-card").forEach((card) => {
      const id = card.dataset.id;
      const titleInput = card.querySelector(".note-card-title");
      const editor = card.querySelector(".note-rich-editor");

      titleInput.addEventListener("input", () => {
        this.updateTitle(workspace, id, titleInput.value);
      });

      titleInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          editor.focus();
        }
      });

      editor.addEventListener("focus", () => {
        this.activeBoxEditor = editor;
        if (typeof AdibaStandup !== "undefined") AdibaStandup.activeEditor = editor;
      });

      editor.addEventListener("input", () => {
        this.updateContent(workspace, id, editor.innerHTML);
      });

      editor.addEventListener("mousedown", (e) => {
        this.activeBoxEditor = editor;
        if (typeof AdibaStandup !== "undefined") AdibaStandup.activeEditor = editor;
        if (e.target.classList.contains("on-circle")) {
          e.preventDefault();
          const isChecked = e.target.classList.toggle("checked");
          const line = e.target.closest(".on-task");
          if (line) line.classList.toggle("is-done", isChecked);
          this.updateContent(workspace, id, editor.innerHTML);
        }
      });

      editor.addEventListener("keydown", (e) => {
        if (e.ctrlKey && e.key === "1") {
          e.preventDefault();
          e.stopPropagation();
          this.toggleCheckbox(editor, workspace, id);
          return;
        }
        if (e.ctrlKey && !e.shiftKey && e.key.toLowerCase() === "b") {
          e.preventDefault();
          e.stopPropagation();
          document.execCommand("bold", false, null);
          this.updateContent(workspace, id, editor.innerHTML);
          return;
        }
        if (e.ctrlKey && !e.shiftKey && e.key.toLowerCase() === "i") {
          e.preventDefault();
          document.execCommand("italic", false, null);
          this.updateContent(workspace, id, editor.innerHTML);
          return;
        }
        if (e.ctrlKey && !e.shiftKey && e.key.toLowerCase() === "u") {
          e.preventDefault();
          document.execCommand("underline", false, null);
          this.updateContent(workspace, id, editor.innerHTML);
          return;
        }
        if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "c") {
          e.preventDefault();
          this.copyFormat();
          return;
        }
        if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "v") {
          e.preventDefault();
          this.pasteFormat(editor, workspace, id);
          return;
        }
        if (e.ctrlKey && e.shiftKey && (e.key === ">" || e.key === ".")) {
          e.preventDefault();
          this.adjustFontSize(2, editor, workspace, id);
          return;
        }
        if (e.ctrlKey && e.shiftKey && (e.key === "<" || e.key === ",")) {
          e.preventDefault();
          this.adjustFontSize(-2, editor, workspace, id);
          return;
        }
        if (e.key === "Tab") {
          e.preventDefault();
          this.indentLine(this.getCurrentLine(editor), e.shiftKey ? -1 : 1, editor, workspace, id);
          return;
        }
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          const line = this.getCurrentLine(editor);
          const hasCheck = line ? !!line.querySelector(".on-circle") : false;
          const indent = line ? parseInt(line.dataset.indent || "0", 10) : 0;
          const newLine = this.createLineElement({ hasCheck, checked: false, indent });
          if (line && line.parentNode === editor) line.after(newLine);
          else editor.appendChild(newLine);

          const txt = newLine.querySelector(".on-text");
          const range = document.createRange();
          range.setStart(txt, 0);
          range.collapse(true);
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
          this.updateContent(workspace, id, editor.innerHTML);
        }
      });

      editor.addEventListener("paste", (e) => {
        const htmlData = e.clipboardData.getData("text/html");
        const plainData = e.clipboardData.getData("text/plain");
        if (htmlData && htmlData.includes("on-task")) {
          e.preventDefault();
          document.execCommand("insertHTML", false, htmlData);
          this.updateContent(workspace, id, editor.innerHTML);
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

          if (currentLine && currentLine.parentNode === editor) currentLine.after(frag);
          else editor.appendChild(frag);
          this.updateContent(workspace, id, editor.innerHTML);
        }
      });
    });
  },

  render(tabName = "Notes") {
    this.currentTab = tabName || "Notes";
    this.injectStyles();
    const contentArea = document.querySelector(".content-area");
    if (!contentArea) return;

    const workspace =
      typeof AdibaSidebar !== "undefined" ? AdibaSidebar.getWorkspace() : "ATLANTIQS";
    const boxes = this.getBoxes(workspace, this.currentTab);

    const safeAttr = (s) => String(s || "").replace(/"/g, "&quot;");

    const bodyHTML =
      boxes.length === 0
        ? `<div class="notes-empty">No items in <strong>${this.currentTab}</strong> yet. Click <strong>+ New Note</strong> to create one.</div>`
        : `<div class="notes-grid">
            ${boxes
              .map(
                (b) => `
              <div class="note-card" data-id="${b.id}">
                <div class="note-card-header">
                  <input class="note-card-title" data-id="${b.id}" type="text" value="${safeAttr(b.title)}" placeholder="Note title..." />
                  <button class="note-del-btn" title="Delete Note" onclick="AdibaNotesCanvas.deleteBox('${workspace}', '${b.id}')">&times;</button>
                </div>
                <div class="note-rich-editor" contenteditable="true" data-id="${b.id}">${b.html || ""}</div>
                <div class="note-card-footer">${b.updatedAt || ""}</div>
              </div>`
              )
              .join("")}
          </div>`;

    contentArea.innerHTML = `
      <div class="card standup-card">
        <div class="cal-toolbar">
          <div>
            <h2>${workspace} — ${this.currentTab}</h2>
          </div>
          <div style="display:flex; gap:8px; align-items:center;">
            ${typeof AdibaStandup !== "undefined" ? AdibaStandup.renderColorIcons() : ""}
            <button class="primary-btn" onclick="AdibaNotesCanvas.addBox('${workspace}')">+ New Note</button>
          </div>
        </div>
        ${bodyHTML}
      </div>
    `;

    this.bindCards(workspace);
  },
};

function renderNotesCanvasView(tabName = "Notes") {
  AdibaNotesCanvas.render(tabName);
}