/* AdibaOS - 7-Day Weekly Content Vault (Monday-Sunday, Auto-Expanding Box, Visuals, Calendar Sync) */

const AdibaVault = {
  storageKey: "adibaos_content_vault_v2",
  weekOffsetKey: "adibaos_vault_week_offset_v1",

  getAll() {
    try {
      const saved = JSON.parse(localStorage.getItem(this.storageKey));
      return saved && typeof saved === "object" ? saved : {};
    } catch {
      return {};
    }
  },

  saveAll(data) {
    localStorage.setItem(this.storageKey, JSON.stringify(data));
  },

  getEntry(workspace, iso) {
    const all = this.getAll();
    if (!all[workspace]) all[workspace] = {};
    return all[workspace][iso] || { text: "", media: [] };
  },

  saveEntry(workspace, iso, entry) {
    const all = this.getAll();
    if (!all[workspace]) all[workspace] = {};
    all[workspace][iso] = entry;
    this.saveAll(all);
  },

  hasContent(workspace, iso) {
    const entry = this.getEntry(workspace, iso);
    const hasText = Boolean(entry.text && entry.text.replace(/<[^>]*>/g, "").trim());
    const hasMedia = Array.isArray(entry.media) && entry.media.length > 0;
    return hasText || hasMedia;
  },

  getWeekOffset() {
    const val = parseInt(localStorage.getItem(this.weekOffsetKey), 10);
    return Number.isNaN(val) ? 0 : val;
  },

  setWeekOffset(offset) {
    localStorage.setItem(this.weekOffsetKey, String(offset));
    this.render();
  },

  getMondayOfWeek(offsetWeeks = 0) {
    const now = new Date();
    const day = now.getDay(); // 0 = Sun, 1 = Mon, ...
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday + offsetWeeks * 7);
    monday.setHours(0, 0, 0, 0);
    return monday;
  },

  formatISO(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  },

  formatShortDate(iso) {
    const [y, m, d] = iso.split("-");
    return `${d}-${m}-${y.slice(2)}`;
  },

  getDayName(iso) {
    return new Date(iso + "T00:00:00").toLocaleDateString("en-US", {
      weekday: "long",
    });
  },

  updateText(workspace, iso, text) {
    const entry = this.getEntry(workspace, iso);
    entry.text = text;
    this.saveEntry(workspace, iso, entry);
  },

  addMedia(workspace, iso, inputEl) {
    const files = Array.from(inputEl.files || []);
    if (!files.length) return;

    const entry = this.getEntry(workspace, iso);
    if (!Array.isArray(entry.media)) entry.media = [];

    let pending = files.length;
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        entry.media.push({
          id: "m_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
          name: file.name,
          type: file.type.startsWith("video/") ? "video" : "image",
          dataUrl: e.target.result,
        });
        pending--;
        if (pending === 0) {
          this.saveEntry(workspace, iso, entry);
          this.render();
        }
      };
      reader.readAsDataURL(file);
    });
  },

  removeMedia(workspace, iso, mediaId) {
    const entry = this.getEntry(workspace, iso);
    entry.media = (entry.media || []).filter((m) => m.id !== mediaId);
    this.saveEntry(workspace, iso, entry);
    this.render();
  },

  autoResize(el) {
    el.style.height = "auto";
    el.style.height = Math.max(76, el.scrollHeight) + "px";
  },

  render() {
    const contentArea = document.querySelector(".content-area");
    if (!contentArea) return;

    const workspace =
      typeof AdibaSidebar !== "undefined" ? AdibaSidebar.getWorkspace() : "ATLANTIQS";
    const offset = this.getWeekOffset();
    const monday = this.getMondayOfWeek(offset);

    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      days.push(this.formatISO(d));
    }

    const weekLabel = `${this.formatShortDate(days[0])} — ${this.formatShortDate(days[6])}`;

    const rowsHtml = days
      .map((iso) => {
        const entry = this.getEntry(workspace, iso);
        const safeText = (entry.text || "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;");

        const mediaHtml = (entry.media || [])
          .map((m) => {
            const preview =
              m.type === "video"
                ? `<video src="${m.dataUrl}" muted controls style="width:92px;height:62px;object-fit:cover;border-radius:6px;border:1px solid #cbd5e1;"></video>`
                : `<img src="${m.dataUrl}" alt="${m.name}" style="width:92px;height:62px;object-fit:cover;border-radius:6px;border:1px solid #cbd5e1;" />`;
            return `
              <div style="position:relative;display:inline-flex;align-items:center;">
                ${preview}
                <button title="Remove" onclick="AdibaVault.removeMedia('${workspace}', '${iso}', '${m.id}')" style="position:absolute;top:-6px;right:-6px;width:18px;height:18px;border-radius:50%;border:none;background:#dc2626;color:#fff;font-size:11px;line-height:1;cursor:pointer;">&times;</button>
              </div>
            `;
          })
          .join("");

        return `
          <tr class="standup-row">
            <td class="standup-meta-cell" style="white-space:nowrap;vertical-align:top;padding:12px 10px;">
              <div style="font-weight:800;color:#0f172a;font-size:13px;">${this.formatShortDate(iso)}</div>
              <div style="font-size:12px;color:#475569;font-weight:600;">${this.getDayName(iso)}</div>
            </td>
            <td class="standup-edit-cell" style="vertical-align:top;padding:8px;">
              <textarea
                class="vault-textarea"
                data-workspace="${workspace}"
                data-date="${iso}"
                placeholder="Write or paste content / caption..."
                style="width:100%;min-height:76px;resize:none;overflow:hidden;border:none;outline:none;background:transparent;font-family:inherit;font-size:13.5px;line-height:1.5;color:#0f172a;"
                oninput="AdibaVault.autoResize(this); AdibaVault.updateText('${workspace}', '${iso}', this.value);"
              >${safeText}</textarea>
            </td>
            <td class="standup-edit-cell" style="vertical-align:top;padding:10px;width:230px;">
              <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
                ${mediaHtml}
              </div>
              <label class="icon-btn" style="display:inline-flex;align-items:center;gap:4px;font-size:12px;padding:5px 10px;cursor:pointer;">
                + Add Visual
                <input type="file" accept="image/*,video/*" multiple style="display:none;" onchange="AdibaVault.addMedia('${workspace}', '${iso}', this)" />
              </label>
            </td>
          </tr>
        `;
      })
      .join("");

    contentArea.innerHTML = `
      <div class="card standup-card">
        <div class="cal-toolbar">
          <div>
            <h2>${workspace} — Content Vault</h2>
            <p style="font-size:12.5px;color:#475569;font-weight:600;">Monday to Sunday • ${weekLabel}</p>
          </div>
          <div style="display:flex;gap:8px;align-items:center;">
            <button class="icon-btn" onclick="AdibaVault.setWeekOffset(${offset - 1})">Prev</button>
            <button class="primary-btn" onclick="AdibaVault.setWeekOffset(${offset + 1})">Next</button>
          </div>
        </div>

        <div style="overflow-x:auto;margin-top:8px;">
          <table class="standup-table">
            <thead>
              <tr>
                <th style="width:130px;">Date &amp; Day</th>
                <th>Content / Caption</th>
                <th style="width:230px;">Visuals / Media</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;

    // Auto-size all textareas after render so there are zero scrollbars
    contentArea.querySelectorAll(".vault-textarea").forEach((ta) => this.autoResize(ta));
  },
};

function renderVaultView() {
  AdibaVault.render();
}