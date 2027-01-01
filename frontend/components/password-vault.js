/* AdibaOS - Locked Password Vault (Centered Cloudy Modals, 2-Line Layout, Independent Eye Toggles, Copy, Edit & Search) */

const AdibaPasswordVault = {
  passKey: "adibaos_passwords_v1",
  pinKey: "adibaos_master_pin_v1",
  unlocked: false,
  revealedIds: new Set(),
  searchQuery: "",

  getAll() {
    try {
      const raw = localStorage.getItem(this.passKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  saveAll(list) {
    localStorage.setItem(this.passKey, JSON.stringify(list));
  },

  escape(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  },

  eyeIcon(isOpen) {
    if (isOpen) {
      return `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;
    }
    return `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
  },

  copyIcon() {
    return `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
  },

  toggleReveal(id, field) {
    const key = `${id}_${field}`;
    if (this.revealedIds.has(key)) {
      this.revealedIds.delete(key);
    } else {
      this.revealedIds.add(key);
    }
    this.renderCardsOnly();
  },

  copyValue(text, btnEl) {
    if (!text) return;
    navigator.clipboard.writeText(text).catch(() => {});
    if (btnEl) {
      const prev = btnEl.innerHTML;
      btnEl.innerHTML = `<span style="font-size:11px;font-weight:800;color:#1d4ed8;">✓</span>`;
      setTimeout(() => {
        btnEl.innerHTML = prev;
      }, 900);
    }
  },

  openUnlockModal() {
    const savedPin = localStorage.getItem(this.pinKey);
    const isSetup = !savedPin;

    const backdrop = AdibaModal.open({
      title: isSetup ? "Set Master PIN" : "Unlock Vault",
      bodyHtml: `
        <label style="display:block;font-size:13px;font-weight:600;color:#334155;margin-bottom:6px;">
          ${isSetup ? "Create a 4-digit PIN:" : "Enter your Master PIN:"}
        </label>
        <input id="vault-pin-input" class="modal-input" type="password" inputmode="numeric" placeholder="••••" autocomplete="off" />
        <p id="vault-pin-error" style="display:none;color:#dc2626;font-size:12.5px;font-weight:600;margin-top:4px;">Incorrect PIN. Try again.</p>
      `,
      actionsHtml: `
        <button class="icon-btn" id="vault-pin-cancel">Cancel</button>
        <button class="primary-btn" id="vault-pin-submit">${isSetup ? "Set PIN" : "Unlock"}</button>
      `,
    });

    const input = backdrop.querySelector("#vault-pin-input");
    const errEl = backdrop.querySelector("#vault-pin-error");
    input.focus();

    const submit = () => {
      const val = input.value.trim();
      if (!val) return;
      if (isSetup) {
        localStorage.setItem(this.pinKey, val);
        this.unlocked = true;
        AdibaModal.close();
        this.render();
      } else if (val === savedPin) {
        this.unlocked = true;
        AdibaModal.close();
        this.render();
      } else {
        errEl.style.display = "block";
        input.value = "";
        input.focus();
      }
    };

    backdrop.querySelector("#vault-pin-submit").onclick = submit;
    backdrop.querySelector("#vault-pin-cancel").onclick = () => AdibaModal.close();
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") submit();
      if (e.key === "Escape") AdibaModal.close();
    });
  },

  lock() {
    this.unlocked = false;
    this.revealedIds.clear();
    this.render();
  },

  openEntryModal(existing = null) {
    const isEdit = Boolean(existing);
    const backdrop = AdibaModal.open({
      title: isEdit ? "Edit Password" : "Add Password",
      bodyHtml: `
        <label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px;">Website</label>
        <input id="pw-site-input" class="modal-input" type="text" placeholder="e.g., LinkedIn" value="${this.escape(existing ? existing.site : "")}" />
        <label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px;">Username</label>
        <input id="pw-user-input" class="modal-input" type="text" placeholder="Email or username" value="${this.escape(existing ? existing.user : "")}" />
        <label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px;">Password</label>
        <input id="pw-pass-input" class="modal-input" type="text" placeholder="Password" value="${this.escape(existing ? existing.pass : "")}" />
      `,
      actionsHtml: `
        <button class="icon-btn" id="pw-cancel">Cancel</button>
        <button class="primary-btn" id="pw-save">Save</button>
      `,
    });

    const siteInput = backdrop.querySelector("#pw-site-input");
    siteInput.focus();

    const save = () => {
      const site = siteInput.value.trim();
      const user = backdrop.querySelector("#pw-user-input").value.trim();
      const pass = backdrop.querySelector("#pw-pass-input").value.trim();
      if (!site) return;

      const list = this.getAll();
      if (isEdit) {
        const next = list.map((item) =>
          item.id === existing.id ? { id: item.id, site, user, pass } : item
        );
        this.saveAll(next);
      } else {
        list.unshift({
          id: "pw_" + Date.now(),
          site,
          user,
          pass,
        });
        this.saveAll(list);
      }
      AdibaModal.close();
      this.render();
    };

    backdrop.querySelector("#pw-save").onclick = save;
    backdrop.querySelector("#pw-cancel").onclick = () => AdibaModal.close();
    siteInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") save();
      if (e.key === "Escape") AdibaModal.close();
    });
  },

  editEntry(id) {
    const item = this.getAll().find((p) => p.id === id);
    if (item) this.openEntryModal(item);
  },

  deleteEntry(id) {
    const backdrop = AdibaModal.open({
      title: "Delete Password",
      bodyHtml: `<p style="font-size:13.5px;color:#334155;">Remove this saved account?</p>`,
      actionsHtml: `
        <button class="icon-btn" id="pw-del-cancel">Cancel</button>
        <button class="primary-btn" style="background:#dc2626;" id="pw-del-ok">Delete</button>
      `,
    });
    backdrop.querySelector("#pw-del-cancel").onclick = () => AdibaModal.close();
    backdrop.querySelector("#pw-del-ok").onclick = () => {
      this.saveAll(this.getAll().filter((p) => p.id !== id));
      this.revealedIds.delete(`${id}_user`);
      this.revealedIds.delete(`${id}_pass`);
      AdibaModal.close();
      this.render();
    };
  },

  onSearch(val) {
    this.searchQuery = val;
    this.renderCardsOnly();
  },

  renderCardsHtml() {
    const q = this.searchQuery.trim().toLowerCase();
    const list = this.getAll().filter(
      (p) =>
        !q ||
        (p.site && p.site.toLowerCase().includes(q)) ||
        (p.user && p.user.toLowerCase().includes(q))
    );

    if (list.length === 0) {
      return `<div class="card" style="max-width:860px;"><p style="color:#64748b;font-size:13.5px;">${
        q ? "No matching accounts found." : "No saved passwords yet."
      }</p></div>`;
    }

    return list
      .map((p) => {
        const userRevealed = this.revealedIds.has(`${p.id}_user`);
        const passRevealed = this.revealedIds.has(`${p.id}_pass`);
        const maskedUser = userRevealed ? this.escape(p.user) : "••••••••";
        const maskedPass = passRevealed ? this.escape(p.pass) : "••••••••";

        return `
        <div class="card pw-card" style="max-width:860px; margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap;">
            <div style="flex:1; min-width:220px;">
              <div style="font-size:15.5px; font-weight:800; color:#0f172a; margin-bottom:8px;">${this.escape(p.site)}</div>

              <!-- Line 1: Username -->
              <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px; font-size:13.5px;">
                <span style="color:#475569; font-weight:700; min-width:74px;">Username:</span>
                <span style="color:#0f172a; font-weight:600;">${maskedUser}</span>
                <button class="icon-btn" style="padding:3px 6px;" title="${userRevealed ? "Hide" : "Show"}" onclick="AdibaPasswordVault.toggleReveal('${p.id}', 'user')">${this.eyeIcon(userRevealed)}</button>
                <button class="icon-btn" style="padding:3px 6px;" title="Copy Username" onclick="AdibaPasswordVault.copyValue('${this.escape(p.user)}', this)">${this.copyIcon()}</button>
              </div>

              <!-- Line 2: Password -->
              <div style="display:flex; align-items:center; gap:8px; font-size:13.5px;">
                <span style="color:#475569; font-weight:700; min-width:74px;">Password:</span>
                <span style="color:#0f172a; font-weight:600;">${maskedPass}</span>
                <button class="icon-btn" style="padding:3px 6px;" title="${passRevealed ? "Hide" : "Show"}" onclick="AdibaPasswordVault.toggleReveal('${p.id}', 'pass')">${this.eyeIcon(passRevealed)}</button>
                <button class="icon-btn" style="padding:3px 6px;" title="Copy Password" onclick="AdibaPasswordVault.copyValue('${this.escape(p.pass)}', this)">${this.copyIcon()}</button>
              </div>
            </div>

            <div style="display:flex; gap:6px;">
              <button class="icon-btn" style="padding:5px 10px; font-size:12.5px;" onclick="AdibaPasswordVault.editEntry('${p.id}')">Edit</button>
              <button class="icon-btn" style="padding:5px 10px; font-size:12.5px; color:#dc2626;" onclick="AdibaPasswordVault.deleteEntry('${p.id}')">Delete</button>
            </div>
          </div>
        </div>
      `;
      })
      .join("");
  },

  renderCardsOnly() {
    const wrap = document.getElementById("pw-list-wrap");
    if (wrap) wrap.innerHTML = this.renderCardsHtml();
  },

  render() {
    const contentArea = document.querySelector(".content-area");
    if (!contentArea) return;

    if (!this.unlocked) {
      contentArea.innerHTML = `
        <div class="card" style="max-width:460px;">
          <h2>Password Vault</h2>
          <p style="margin-bottom:14px; font-size:13.5px; color:#475569;">Unlock with your Master PIN to view saved accounts.</p>
          <button class="primary-btn" onclick="AdibaPasswordVault.openUnlockModal()">Unlock Vault</button>
        </div>
      `;
      return;
    }

    contentArea.innerHTML = `
      <div class="card" style="max-width:860px; margin-bottom:14px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:10px;">
          <h2 style="margin:0;">Password Vault</h2>
          <div style="display:flex; gap:8px;">
            <button class="icon-btn" onclick="AdibaPasswordVault.lock()">Lock</button>
            <button class="primary-btn" onclick="AdibaPasswordVault.openEntryModal()">+ Add Password</button>
          </div>
        </div>
        <input
          type="text"
          class="modal-input"
          style="margin-bottom:0;"
          placeholder="Search websites or usernames..."
          value="${this.escape(this.searchQuery)}"
          oninput="AdibaPasswordVault.onSearch(this.value)"
        />
      </div>
      <div id="pw-list-wrap">${this.renderCardsHtml()}</div>
    `;
  },
};

function renderPasswordVaultView() {
  AdibaPasswordVault.render();
}

// Keep legacy function name alias
function renderPasswordVault() {
  AdibaPasswordVault.render();
}