/* AdibaOS - Clean Centered In-App Modals, Synced Keyboard Shortcuts & Custom Alarm/Notification Features */

const AdibaModal = {
  close() {
    document.querySelectorAll(".modal-backdrop").forEach((el) => el.remove());
  },

  open({ title, bodyHtml, actionsHtml, wide = false }) {
    this.close();
    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop";
    backdrop.innerHTML = `
      <div class="modal-box ${wide ? "wide" : ""}">
        <div class="modal-title">${title}</div>
        <div class="modal-body">${bodyHtml}</div>
        <div class="modal-actions">${actionsHtml || ""}</div>
      </div>
    `;
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) this.close();
    });
    document.body.appendChild(backdrop);
    return backdrop;
  },

  promptText({ title, label, placeholder = "", defaultValue = "", onConfirm }) {
    const backdrop = this.open({
      title,
      bodyHtml: `
        <label style="display:block;font-size:13px;font-weight:600;color:#334155;margin-bottom:6px;">${label}</label>
        <input id="adiba-modal-input" class="modal-input" type="text" placeholder="${placeholder}" value="${defaultValue}" />
      `,
      actionsHtml: `
        <button class="icon-btn" id="adiba-modal-cancel">Cancel</button>
        <button class="primary-btn" id="adiba-modal-ok">Save</button>
      `,
    });
    const input = backdrop.querySelector("#adiba-modal-input");
    input.focus();
    input.select();

    const submit = () => {
      const val = input.value.trim();
      if (!val) return;
      this.close();
      onConfirm(val);
    };
    backdrop.querySelector("#adiba-modal-ok").onclick = submit;
    backdrop.querySelector("#adiba-modal-cancel").onclick = () => this.close();
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") submit();
      if (e.key === "Escape") this.close();
    });
  },

  openAddTaskModal(defaultDate, onSave) {
    const today = defaultDate || new Date().toISOString().slice(0, 10);
    const prefs = JSON.parse(localStorage.getItem("adibaos_notif_prefs_v1") || "{}");
    const defaultLead = prefs.leadMinutes || "10";

    const backdrop = this.open({
      title: "Add Event / Task",
      bodyHtml: `
        <label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px;">Title</label>
        <input id="task-title-input" class="modal-input" type="text" placeholder="Enter title..." />

        <div style="display:flex;gap:10px;">
          <div style="flex:1;">
            <label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px;">Date</label>
            <input id="task-date-input" class="modal-input" type="date" value="${today}" />
          </div>
          <div style="flex:1;">
            <label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px;">Event Time</label>
            <input id="task-time-input" class="modal-input" type="time" />
          </div>
        </div>

        <label style="display:block;font-size:13px;font-weight:600;margin-bottom:4px;">Category</label>
        <select id="task-cat-input" class="modal-select">
          <option value="task">Task (Red)</option>
          <option value="meeting">Meeting (Amber)</option>
          <option value="urgent">Priority (Purple)</option>
        </select>

        <div style="padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:9px;background:#f8fafc;margin-top:4px;">
          <label style="display:block;font-size:12.5px;font-weight:800;color:#0f172a;margin-bottom:6px;">Alert &amp; Timing</label>
          <div style="display:flex;gap:10px;">
            <div style="flex:1;">
              <select id="task-alert-type" class="modal-select" style="margin-bottom:0;">
                <option value="none">No Alert</option>
                <option value="notification">Notification (Soft Low)</option>
                <option value="alarm">Alarm (Calm Bells)</option>
              </select>
            </div>
            <div style="flex:1;">
              <select id="task-remind-mode" class="modal-select" style="margin-bottom:0;">
                <option value="0" ${defaultLead === "0" ? "selected" : ""}>At event time</option>
                <option value="5" ${defaultLead === "5" ? "selected" : ""}>5 min before</option>
                <option value="10" ${defaultLead === "10" ? "selected" : ""}>10 min before</option>
                <option value="15" ${defaultLead === "15" ? "selected" : ""}>15 min before</option>
                <option value="30" ${defaultLead === "30" ? "selected" : ""}>30 min before</option>
                <option value="custom">Custom time</option>
              </select>
            </div>
          </div>

          <div id="task-custom-alert-wrap" style="display:none;margin-top:8px;">
            <label style="display:block;font-size:12px;font-weight:600;color:#334155;margin-bottom:4px;">Custom Alert Time</label>
            <input id="task-custom-alert-time" class="modal-input" type="time" style="margin-bottom:0;" />
          </div>
        </div>
      `,
      actionsHtml: `
        <button class="icon-btn" id="task-cancel">Cancel</button>
        <button class="primary-btn" id="task-save">Save</button>
      `,
    });

    const input = backdrop.querySelector("#task-title-input");
    const remindMode = backdrop.querySelector("#task-remind-mode");
    const customWrap = backdrop.querySelector("#task-custom-alert-wrap");
    input.focus();

    remindMode.addEventListener("change", () => {
      customWrap.style.display = remindMode.value === "custom" ? "block" : "none";
    });

    const save = () => {
      const title = input.value.trim();
      const date = backdrop.querySelector("#task-date-input").value || today;
      const time = backdrop.querySelector("#task-time-input").value || "";
      const category = backdrop.querySelector("#task-cat-input").value;
      const alertType = backdrop.querySelector("#task-alert-type").value;
      const mode = remindMode.value;
      const customAlertTime =
        mode === "custom"
          ? backdrop.querySelector("#task-custom-alert-time").value || ""
          : "";
      const remindBefore = mode === "custom" ? 0 : parseInt(mode, 10) || 0;

      if (!title) return;
      this.close();
      onSave({
        title,
        date,
        time,
        category,
        alarm: alertType === "alarm",
        alertType,
        remindBefore,
        customAlertTime,
      });
    };

    backdrop.querySelector("#task-save").onclick = save;
    backdrop.querySelector("#task-cancel").onclick = () => this.close();
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") save();
      if (e.key === "Escape") this.close();
    });
  },

  openShortcutsModal() {
    const groups = [
      {
        heading: "Formatting & Rich Text (Standup, Today & Notes)",
        items: [
          ["Ctrl + B", "Bold text"],
          ["Ctrl + I", "Italic text"],
          ["Ctrl + U", "Underline text"],
          ["Ctrl + Shift + C", "Copy format (Format Painter)"],
          ["Ctrl + Shift + V", "Paste format"],
          ["Ctrl + Shift + >", "Increase font size"],
          ["Ctrl + Shift + <", "Decrease font size"],
          ["Ctrl + 1", "Toggle circle checkbox (single / multi-line)"],
          ["Tab / Shift + Tab", "Indent / Outdent line"],
        ],
      },
      {
        heading: "Navigation & Quick Actions",
        items: [
          ["Ctrl + B", "Toggle sidebar (outside text editors)"],
          ["Ctrl + K", "Open Search"],
          ["Ctrl + N", "Quick Add task / event"],
          ["Alt + H", "Go to Home"],
          ["Alt + T", "Go to Today"],
          ["Alt + C", "Go to Calendar"],
          ["Alt + S", "Open Settings"],
          ["Right-Click", "Rename or Delete tabs & Standup headings"],
          ["Esc", "Close active popup"],
          ["Enter", "Save inside popups"],
          ["Ctrl + Shift + R", "Hard refresh"],
        ],
      },
    ];

    const bodyHtml = groups
      .map(
        (g) => `
        <div style="font-size:12px;font-weight:800;color:#1d4ed8;text-transform:uppercase;letter-spacing:0.4px;margin:12px 0 6px;">${g.heading}</div>
        ${g.items
          .map(
            ([key, desc]) =>
              `<div class="shortcut-row"><span>${desc}</span><span class="kbd">${key}</span></div>`
          )
          .join("")}
      `
      )
      .join("");

    this.open({
      title: "Keyboard Shortcuts",
      wide: true,
      bodyHtml,
      actionsHtml: `<button class="primary-btn" onclick="AdibaModal.close()">Close</button>`,
    });
  },

  openNotificationsModal() {
    if (
      typeof AdibaNotify !== "undefined" &&
      typeof AdibaNotify.openFeaturesModal === "function"
    ) {
      AdibaNotify.openFeaturesModal();
      return;
    }

    const key = "adibaos_notif_prefs_v1";
    const prefs = Object.assign(
      {
        browser: true,
        calendar: true,
        standupEnabled: true,
        standupTime: "10:00",
        leadMinutes: "10",
        sound: true,
        snooze: true,
      },
      JSON.parse(localStorage.getItem(key) || "{}")
    );

    const makeRow = (id, label, checked) => `
      <div class="shortcut-row">
        <span style="font-weight:700;color:#0f172a;">${label}</span>
        <button class="${checked ? "primary-btn" : "icon-btn"}" style="padding:5px 12px;font-size:12px;" data-pref="${id}">${checked ? "ON" : "OFF"}</button>
      </div>
    `;

    const backdrop = this.open({
      title: "Notifications & Alarms",
      wide: true,
      bodyHtml: `
        ${makeRow("browser", "Browser Notifications", prefs.browser)}
        ${makeRow("calendar", "Calendar Event Reminders", prefs.calendar)}
        ${makeRow("standupEnabled", "Daily Standup Reminder", prefs.standupEnabled)}
        <div class="shortcut-row">
          <span style="font-weight:700;color:#0f172a;">Standup Reminder Time</span>
          <input id="pref-standup-time" type="time" value="${prefs.standupTime}" style="padding:5px 8px;border:1px solid #cbd5e1;border-radius:6px;font-weight:700;" />
        </div>
        <div class="shortcut-row">
          <span style="font-weight:700;color:#0f172a;">Default Event Reminder</span>
          <select id="pref-lead-min" style="padding:5px 8px;border:1px solid #cbd5e1;border-radius:6px;font-weight:700;">
            <option value="0" ${prefs.leadMinutes === "0" ? "selected" : ""}>At event time</option>
            <option value="5" ${prefs.leadMinutes === "5" ? "selected" : ""}>5 min before</option>
            <option value="10" ${prefs.leadMinutes === "10" ? "selected" : ""}>10 min before</option>
            <option value="15" ${prefs.leadMinutes === "15" ? "selected" : ""}>15 min before</option>
            <option value="30" ${prefs.leadMinutes === "30" ? "selected" : ""}>30 min before</option>
          </select>
        </div>
        ${makeRow("sound", "Custom Sound / Mute", prefs.sound)}
        ${makeRow("snooze", "Snooze Option (5 / 10 min)", prefs.snooze)}
      `,
      actionsHtml: `<button class="primary-btn" id="notif-prefs-done">Done</button>`,
    });

    backdrop.querySelectorAll("[data-pref]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const k = btn.dataset.pref;
        prefs[k] = !prefs[k];
        localStorage.setItem(key, JSON.stringify(prefs));
        btn.className = prefs[k] ? "primary-btn" : "icon-btn";
        btn.textContent = prefs[k] ? "ON" : "OFF";
      });
    });

    backdrop.querySelector("#pref-standup-time").addEventListener("change", (e) => {
      prefs.standupTime = e.target.value || "10:00";
      localStorage.setItem(key, JSON.stringify(prefs));
    });

    backdrop.querySelector("#pref-lead-min").addEventListener("change", (e) => {
      prefs.leadMinutes = e.target.value || "10";
      localStorage.setItem(key, JSON.stringify(prefs));
    });

    backdrop.querySelector("#notif-prefs-done").onclick = () => this.close();
  },
};

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") AdibaModal.close();
});