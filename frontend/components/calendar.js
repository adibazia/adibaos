/* AdibaOS - Color-Coded Calendar & Tasks (Synced with Notifications, Today & Content Vault Indicator) */

const AdibaCalendar = {
  storageKey: "adibaos_calendar_events_v1",
  viewMode: "month", // month | week | day
  cursorDate: new Date(),
  selectedId: null,

  getEvents() {
    try {
      const saved = JSON.parse(localStorage.getItem(this.storageKey));
      if (Array.isArray(saved)) return saved;
    } catch {
      // ignore
    }
    return [];
  },

  saveEvents(items) {
    localStorage.setItem(this.storageKey, JSON.stringify(items));
  },

  addEvent(data) {
    const items = this.getEvents();
    const newItem = {
      id: data.id || "ev_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      title: data.title || "Untitled",
      date: data.date || this.formatISO(new Date()),
      time: data.time || "",
      category: data.category || "task", // task | meeting | urgent
      alarm: Boolean(data.alarm),
      alertType: data.alertType || (data.alarm ? "alarm" : "none"),
      remindBefore: typeof data.remindBefore === "number" ? data.remindBefore : 10,
      customAlertTime: data.customAlertTime || "",
      done: Boolean(data.done),
      workspace:
        data.workspace ||
        (typeof AdibaSidebar !== "undefined" ? AdibaSidebar.getWorkspace() : "ATLANTIQS"),
      createdAt: new Date().toISOString(),
    };
    items.push(newItem);
    this.saveEvents(items);
    this.refreshActiveView();
    return newItem;
  },

  toggleDone(id) {
    const items = this.getEvents().map((item) =>
      item.id === id ? Object.assign({}, item, { done: !item.done }) : item
    );
    this.saveEvents(items);
    this.refreshActiveView();
  },

  removeEvent(id) {
    const items = this.getEvents().filter((item) => item.id !== id);
    this.saveEvents(items);
    if (this.selectedId === id) this.selectedId = null;
    this.refreshActiveView();
  },

  hasContentForDate(iso) {
    const workspace =
      typeof AdibaSidebar !== "undefined" ? AdibaSidebar.getWorkspace() : "ATLANTIQS";
    try {
      if (typeof AdibaVault !== "undefined" && typeof AdibaVault.hasContent === "function") {
        return AdibaVault.hasContent(workspace, iso);
      }
      const raw = JSON.parse(localStorage.getItem("adibaos_content_vault_v2") || "{}");
      const entry = raw[workspace] && raw[workspace][iso];
      if (!entry) return false;
      const hasText = Boolean(entry.text && entry.text.replace(/<[^>]*>/g, "").trim());
      const hasMedia = Array.isArray(entry.media) && entry.media.length > 0;
      return hasText || hasMedia;
    } catch {
      return false;
    }
  },

  setView(mode) {
    this.viewMode = mode;
    this.render();
  },

  shift(step) {
    const d = new Date(this.cursorDate);
    if (this.viewMode === "month") d.setMonth(d.getMonth() + step);
    else if (this.viewMode === "week") d.setDate(d.getDate() + step * 7);
    else d.setDate(d.getDate() + step);
    this.cursorDate = d;
    this.render();
  },

  formatISO(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  },

  refreshActiveView() {
    const active = window.AdibaCurrentView || "";
    if (active === "Calendar") this.render();
    else if (active === "Today" && typeof renderTodayView === "function") renderTodayView();
    else if (active === "Home" && typeof renderHomeView === "function") renderHomeView();
  },

  openAdd(defaultDate) {
    if (typeof AdibaModal !== "undefined" && typeof AdibaModal.openAddTaskModal === "function") {
      AdibaModal.openAddTaskModal(defaultDate, (data) => {
        this.addEvent(data);
      });
    }
  },

  render() {
    const contentArea = document.querySelector(".content-area");
    if (!contentArea) return;

    const workspace =
      typeof AdibaSidebar !== "undefined" ? AdibaSidebar.getWorkspace() : "ATLANTIQS";
    const todayISO = this.formatISO(new Date());
    const items = this.getEvents().filter((t) => (t.workspace || workspace) === workspace);
    const monthLabel = this.cursorDate.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });

    const contentDotHtml = (iso) =>
      this.hasContentForDate(iso)
        ? `<span title="Content saved in Vault" style="width:7px;height:7px;border-radius:50%;background:#1d4ed8;display:inline-block;"></span>`
        : "";

    let bodyHtml = "";

    if (this.viewMode === "month") {
      const year = this.cursorDate.getFullYear();
      const month = this.cursorDate.getMonth();
      const firstDay = new Date(year, month, 1).getDay();
      const daysInMonth = new Date(year, month + 1, 0).getDate();

      const headers = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
        .map((d) => `<div class="cal-day-header">${d}</div>`)
        .join("");

      let cells = "";
      for (let i = 0; i < firstDay; i++) {
        cells += `<div class="cal-cell" style="opacity:0.35;cursor:default;"></div>`;
      }
      for (let day = 1; day <= daysInMonth; day++) {
        const iso = this.formatISO(new Date(year, month, day));
        const dayItems = items.filter((t) => t.date === iso);
        const bars = dayItems
          .map(
            (t) =>
              `<div class="cal-bar cat-${t.category} ${t.done ? "is-done" : ""}" title="${t.title}${t.time ? " (" + t.time + ")" : ""}" onclick="event.stopPropagation(); AdibaCalendar.toggleDone('${t.id}')">${t.done ? "✓ " : ""}${t.title}</div>`
          )
          .join("");
        cells += `
          <div class="cal-cell ${iso === todayISO ? "is-today" : ""}" onclick="AdibaCalendar.openAdd('${iso}')">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <div class="cal-date-num">${day}</div>
              ${contentDotHtml(iso)}
            </div>
            ${bars}
          </div>`;
      }
      bodyHtml = `<div class="cal-grid">${headers}${cells}</div>`;
    } else if (this.viewMode === "week") {
      const start = new Date(this.cursorDate);
      start.setDate(start.getDate() - start.getDay());
      let headers = "";
      let cells = "";
      for (let i = 0; i < 7; i++) {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        const iso = this.formatISO(d);
        headers += `<div class="cal-day-header">${d.toLocaleDateString("en-US", { weekday: "short" })}</div>`;
        const dayItems = items.filter((t) => t.date === iso);
        const bars = dayItems
          .map(
            (t) =>
              `<div class="cal-bar cat-${t.category} ${t.done ? "is-done" : ""}" onclick="event.stopPropagation(); AdibaCalendar.toggleDone('${t.id}')">${t.done ? "✓ " : ""}${t.title}</div>`
          )
          .join("");
        cells += `
          <div class="cal-cell ${iso === todayISO ? "is-today" : ""}" style="min-height:180px;" onclick="AdibaCalendar.openAdd('${iso}')">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <div class="cal-date-num">${d.getDate()}</div>
              ${contentDotHtml(iso)}
            </div>
            ${bars}
          </div>`;
      }
      bodyHtml = `<div class="cal-grid">${headers}${cells}</div>`;
    } else {
      const iso = this.formatISO(this.cursorDate);
      const dayItems = items.filter((t) => t.date === iso);
      const list = dayItems.length
        ? dayItems
            .map(
              (t) => `
          <div class="task-row ${t.done ? "is-done" : ""}" onclick="AdibaCalendar.toggleDone('${t.id}')">
            <input type="checkbox" ${t.done ? "checked" : ""} />
            <span class="task-title">${t.title}${t.time ? ` <small style="color:#64748b;">(${t.time})</small>` : ""}</span>
            <span class="cal-bar cat-${t.category}">${t.category}</span>
            <button class="icon-btn" style="padding:4px 8px;font-size:12px;" onclick="event.stopPropagation(); AdibaCalendar.removeEvent('${t.id}')">Delete</button>
          </div>`
            )
            .join("")
        : `<p style="color:#64748b;font-size:14px;">No events scheduled for ${iso}. Click <strong>+ Add</strong> to schedule one.</p>`;
      bodyHtml = `<div style="margin-top:8px;">${list}</div>`;
    }

    contentArea.innerHTML = `
      <div class="card">
        <div class="cal-toolbar">
          <div style="display:flex;gap:6px;align-items:center;">
            <button class="icon-btn" onclick="AdibaCalendar.shift(-1)">&lt;</button>
            <button class="icon-btn" onclick="AdibaCalendar.shift(1)">&gt;</button>
          </div>
          <h2 style="margin:0;">${monthLabel}</h2>
          <div style="display:flex;gap:6px;align-items:center;">
            <button class="${this.viewMode === "month" ? "primary-btn" : "icon-btn"}" onclick="AdibaCalendar.setView('month')">Month</button>
            <button class="${this.viewMode === "week" ? "primary-btn" : "icon-btn"}" onclick="AdibaCalendar.setView('week')">Week</button>
            <button class="${this.viewMode === "day" ? "primary-btn" : "icon-btn"}" onclick="AdibaCalendar.setView('day')">Day</button>
            <button class="primary-btn" onclick="AdibaCalendar.openAdd('${this.formatISO(this.cursorDate)}')">+ Add</button>
          </div>
        </div>
        <div style="display:flex;gap:14px;flex-wrap:wrap;font-size:12px;font-weight:700;color:#334155;margin-bottom:12px;align-items:center;">
          <span><span class="cal-bar cat-task" style="display:inline-block;padding:2px 6px;">&nbsp;</span> Task</span>
          <span><span class="cal-bar cat-meeting" style="display:inline-block;padding:2px 6px;">&nbsp;</span> Meeting</span>
          <span><span class="cal-bar cat-urgent" style="display:inline-block;padding:2px 6px;">&nbsp;</span> Priority</span>
          <span style="display:inline-flex;align-items:center;gap:5px;"><span style="width:7px;height:7px;border-radius:50%;background:#1d4ed8;display:inline-block;"></span> Content Saved</span>
        </div>
        ${bodyHtml}
      </div>
    `;
  },
};

function renderCalendarView() {
  AdibaCalendar.render();
}