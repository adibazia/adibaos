/* AdibaOS - Smart Unified Today View (Auto-Syncs Standup + Calendar + Tasks) */

const AdibaToday = {
  getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  },

  formatPrettyDate(isoDate) {
    const d = new Date(isoDate + "T00:00:00");
    return d.toLocaleDateString("en-US", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  },

  // 1) Fetch today's Standup columns (exact HTML with circles & indent)
  getTodayStandupRow(workspace, isoDate) {
    if (typeof AdibaStandup !== "undefined") {
      return AdibaStandup.getRow(workspace, isoDate);
    }
    try {
      const saved = JSON.parse(localStorage.getItem("adibaos_standup_direct_v2")) || {};
      return (saved[workspace] && saved[workspace][isoDate]) || {};
    } catch {
      return {};
    }
  },

  // 2) Fetch today's Calendar events & Tasks (color-coded)
  getTodayCalendarItems(workspace, isoDate) {
    const items = [];
    const seen = new Set();

    const candidates = [
      typeof AdibaCalendar !== "undefined" && typeof AdibaCalendar.getEvents === "function"
        ? AdibaCalendar.getEvents()
        : null,
      JSON.parse(localStorage.getItem("adibaos_calendar_events_v1") || "null"),
      JSON.parse(localStorage.getItem("adibaos_tasks_v1") || "null"),
    ];

    candidates.forEach((source) => {
      if (!Array.isArray(source)) return;
      source.forEach((ev) => {
        if (!ev) return;
        const evDate = ev.date || ev.dueDate || ev.start || "";
        const evWs = ev.workspace || workspace;
        if (evDate.startsWith(isoDate) && evWs === workspace) {
          const key = (ev.id || ev.title || "") + "_" + evDate;
          if (!seen.has(key)) {
            seen.add(key);
            items.push(ev);
          }
        }
      });
    });

    return items;
  },

  render() {
    const contentArea = document.querySelector(".content-area");
    if (!contentArea) return;

    const workspace =
      typeof AdibaSidebar !== "undefined" ? AdibaSidebar.getWorkspace() : "ATLANTIQS";
    const todayISO = this.getTodayISO();
    const row = this.getTodayStandupRow(workspace, todayISO);
    const calItems = this.getTodayCalendarItems(workspace, todayISO);

    // Calendar color-coded bars HTML
    const calHTML =
      calItems.length > 0
        ? calItems
            .map((ev) => {
              const cat = (ev.category || ev.type || "task").toLowerCase();
              const isDone = ev.done || ev.completed;
              const timeStr = ev.time ? `<span class="today-ev-time">${ev.time}</span>` : "";
              return `
                <div class="cal-bar cat-${cat} ${isDone ? "is-done" : ""} today-cal-item">
                  ${timeStr}
                  <span>${(ev.title || ev.name || "Untitled Event").replace(/</g, "&lt;")}</span>
                </div>`;
            })
            .join("")
        : `<p style="color:#64748b;font-size:13px;font-weight:600;">No meetings or scheduled events in Calendar for today.</p>`;

    // Standup Columns HTML (Synced with renamed/deleted Standup headings)
    const cols =
      typeof AdibaStandup !== "undefined" && typeof AdibaStandup.getColumns === "function"
        ? AdibaStandup.getColumns(workspace)
        : workspace === "Personal Working"
          ? [{ key: "personal", label: "Personal" }]
          : [
              { key: "atlantiqs", label: "ATLANTIQS" },
              { key: "ahmed", label: "Ahmed" },
              { key: "interns", label: "Interns" },
            ];

    const isSingle = cols.length === 1;

    const standupGridHTML = cols
      .map(
        (c) => `
      <div class="today-standup-col">
        <div class="today-standup-col-head">${c.label}</div>
        <div class="standup-rich-editor today-standup-editor"
             contenteditable="true"
             data-workspace="${workspace}"
             data-date="${todayISO}"
             data-field="${c.key}">${row[c.key] || ""}</div>
      </div>`
      )
      .join("");

    contentArea.innerHTML = `
      <div class="card standup-card">
        <div class="cal-toolbar">
          <div>
            <h2>${workspace} — Today</h2>
            <p style="font-size:13px;font-weight:700;color:#475569;">${this.formatPrettyDate(todayISO)}</p>
          </div>
          <div style="display:flex;gap:8px;align-items:center;">
            ${typeof AdibaStandup !== "undefined" ? AdibaStandup.renderColorIcons() : ""}
            <button class="icon-btn" onclick="AdibaRouter.go('Standup')">Full Standup</button>
          </div>
        </div>

        <!-- 1. Today's Calendar Meetings & Events -->
        <div class="today-section">
          <div class="today-section-title">Calendar &amp; Meetings</div>
          <div class="today-cal-list">${calHTML}</div>
        </div>

        <!-- 2. Today's Standup (Exact Live Sync) -->
        <div class="today-section">
          <div class="today-section-title">Today's Standup</div>
          <div class="today-standup-grid ${isSingle ? "is-single" : ""}">
            ${standupGridHTML}
          </div>
        </div>
      </div>
    `;

    // Bind exact same OneNote circle checkboxes, Tab indent & auto-save!
    if (typeof AdibaStandup !== "undefined") {
      AdibaStandup.bindEditors(workspace);
    }
  },
};

function renderTodayView() {
  AdibaToday.render();
}