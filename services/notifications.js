/* AdibaOS - Notifications, Custom Alarms, Audio Fallback & Scheduler Service */

const AdibaNotify = {
  prefsKey: "adibaos_notif_prefs_v1",
  logKey: "adibaos_notif_log_v1",
  firedKey: "adibaos_notif_fired_v1",
  activeAudio: null,
  audioCtx: null,

  // Exact file names inside AdibaOS/assets/sounds/
  sounds: {
    alarm: [
      "../assets/sounds/Alarm Calm Bells.mp3",
      "../assets/sounds/Alarm  Calm Bells.mp3",
      "assets/sounds/Alarm Calm Bells.mp3",
    ],
    notification: [
      "../assets/sounds/Notification Bloop Soft Low.mp3",
      "../assets/sounds/Notification Bloop  Soft Low.mp3",
      "assets/sounds/Notification Bloop Soft Low.mp3",
    ],
  },

  defaultPrefs: {
    browser: true,
    calendar: true,
    standupEnabled: true,
    standupTime: "10:00",
    leadMinutes: "10",
    sound: true,
    snooze: true,
  },

  getPrefs() {
    try {
      const saved = JSON.parse(localStorage.getItem(this.prefsKey) || "{}");
      return Object.assign({}, this.defaultPrefs, saved);
    } catch {
      return Object.assign({}, this.defaultPrefs);
    }
  },

  savePrefs(prefs) {
    localStorage.setItem(this.prefsKey, JSON.stringify(prefs));
  },

  getLog() {
    try {
      const saved = JSON.parse(localStorage.getItem(this.logKey) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  },

  saveLog(items) {
    localStorage.setItem(this.logKey, JSON.stringify(items.slice(0, 50)));
    this.updateBellDot();
  },

  getFiredMap() {
    try {
      return JSON.parse(localStorage.getItem(this.firedKey) || "{}");
    } catch {
      return {};
    }
  },

  markFired(key) {
    const map = this.getFiredMap();
    map[key] = Date.now();
    localStorage.setItem(this.firedKey, JSON.stringify(map));
  },

  hasFired(key) {
    const map = this.getFiredMap();
    return Boolean(map[key]);
  },

  requestPermission() {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }
  },

  /* Fallback built-in chime if MP3 path fails or is blocked */
  playFallbackChime(type = "notification") {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.audioCtx) this.audioCtx = new AudioCtx();
      if (this.audioCtx.state === "suspended") this.audioCtx.resume();

      const ctx = this.audioCtx;
      const now = ctx.currentTime;

      const beep = (freq, startOffset, duration, vol) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type === "alarm" ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, now + startOffset);
        gain.gain.setValueAtTime(0.0001, now + startOffset);
        gain.gain.exponentialRampToValueAtTime(vol, now + startOffset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + startOffset);
        osc.stop(now + startOffset + duration + 0.05);
      };

      if (type === "alarm") {
        // Longer calm bell sequence
        beep(523.25, 0.0, 0.45, 0.25);
        beep(659.25, 0.35, 0.45, 0.25);
        beep(783.99, 0.7, 0.65, 0.25);
        beep(523.25, 1.35, 0.45, 0.22);
        beep(659.25, 1.7, 0.55, 0.22);
      } else {
        // Short soft bloop
        beep(480, 0.0, 0.18, 0.2);
        beep(640, 0.14, 0.22, 0.18);
      }
    } catch {
      // ignore audio context errors
    }
  },

  playSound(type = "notification", statusEl = null) {
    const prefs = this.getPrefs();
    if (!prefs.sound) {
      if (statusEl) statusEl.textContent = "Sound is muted in settings.";
      return;
    }

    this.stopSound();
    const candidates = this.sounds[type] || this.sounds.notification;

    const tryIndex = (idx) => {
      if (idx >= candidates.length) {
        if (statusEl) {
          statusEl.textContent = "MP3 file not found — played built-in chime.";
        }
        this.playFallbackChime(type);
        return;
      }

      const audio = new Audio(encodeURI(candidates[idx]));
      audio.volume = type === "alarm" ? 0.95 : 0.75;

      let handled = false;
      audio.onerror = () => {
        if (handled) return;
        handled = true;
        tryIndex(idx + 1);
      };

      audio
        .play()
        .then(() => {
          this.activeAudio = audio;
          if (statusEl) {
            statusEl.textContent = `Playing ${type === "alarm" ? "Alarm Calm Bells" : "Notification Bloop"}...`;
          }
        })
        .catch(() => {
          if (handled) return;
          handled = true;
          tryIndex(idx + 1);
        });
    };

    tryIndex(0);
  },

  stopSound() {
    if (this.activeAudio) {
      try {
        this.activeAudio.pause();
        this.activeAudio.currentTime = 0;
      } catch {
        // ignore
      }
      this.activeAudio = null;
    }
  },

  updateBellDot() {
    const dot = document.getElementById("notif-dot");
    if (!dot) return;
    const hasUnread = this.getLog().some((item) => !item.read);
    dot.style.display = hasUnread ? "block" : "none";
  },

  addToLog(title, message, type = "notification") {
    const log = this.getLog();
    log.unshift({
      id: "n_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
      title,
      message,
      type,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      date: new Date().toISOString().slice(0, 10),
      read: false,
    });
    this.saveLog(log);
  },

  markAllRead() {
    const log = this.getLog().map((item) => Object.assign({}, item, { read: true }));
    this.saveLog(log);
  },

  clearLog() {
    this.saveLog([]);
  },

  send(title, message, type = "notification", { skipLog = false } = {}) {
    const prefs = this.getPrefs();
    if (!skipLog) {
      this.addToLog(title, message, type);
    }

    this.playSound(type);

    if (prefs.browser && "Notification" in window && Notification.permission === "granted") {
      try {
        new Notification(title, { body: message });
      } catch {
        // fallback handled by popup
      }
    }

    this.showAlertPopup(title, message, type);
  },

  showAlertPopup(title, message, type = "notification") {
    const prefs = this.getPrefs();
    const isAlarm = type === "alarm";

    if (typeof AdibaModal === "undefined") return;

    const snoozeHtml = prefs.snooze
      ? `
        <button class="icon-btn" id="alert-snooze-5">Snooze 5m</button>
        <button class="icon-btn" id="alert-snooze-10">Snooze 10m</button>
      `
      : "";

    const backdrop = AdibaModal.open({
      title: isAlarm ? `Alarm — ${title}` : title,
      bodyHtml: `
        <p style="font-size:14px;color:#0f172a;font-weight:600;line-height:1.5;">${message}</p>
      `,
      actionsHtml: `
        ${snoozeHtml}
        <button class="primary-btn" id="alert-dismiss">Dismiss</button>
      `,
    });

    const dismiss = () => {
      this.stopSound();
      AdibaModal.close();
    };

    const btnDismiss = backdrop.querySelector("#alert-dismiss");
    if (btnDismiss) btnDismiss.onclick = dismiss;

    const snooze5 = backdrop.querySelector("#alert-snooze-5");
    if (snooze5) {
      snooze5.onclick = () => {
        this.stopSound();
        AdibaModal.close();
        setTimeout(() => this.send(title, `${message} (Snoozed)`, type), 5 * 60 * 1000);
      };
    }

    const snooze10 = backdrop.querySelector("#alert-snooze-10");
    if (snooze10) {
      snooze10.onclick = () => {
        this.stopSound();
        AdibaModal.close();
        setTimeout(() => this.send(title, `${message} (Snoozed)`, type), 10 * 60 * 1000);
      };
    }
  },

  openPanel() {
    const log = this.getLog();
    this.markAllRead();

    if (typeof AdibaModal === "undefined") return;

    const listHtml =
      log.length === 0
        ? `<p style="color:#64748b;font-size:13.5px;text-align:center;padding:18px 0;">No notifications yet.</p>`
        : log
            .map(
              (item) => `
              <div class="shortcut-row" style="align-items:flex-start;flex-direction:column;gap:4px;">
                <div style="display:flex;justify-content:space-between;width:100%;gap:8px;">
                  <strong style="color:#0f172a;font-size:13.5px;">${item.title}</strong>
                  <span style="font-size:11.5px;color:#64748b;font-weight:700;">${item.time}</span>
                </div>
                <span style="font-size:12.5px;color:#334155;">${item.message}</span>
              </div>
            `
            )
            .join("");

    const backdrop = AdibaModal.open({
      title: "Notifications",
      wide: true,
      bodyHtml: `<div style="max-height:340px;overflow-y:auto;">${listHtml}</div>`,
      actionsHtml: `
        <button class="icon-btn" id="notif-clear-all">Clear All</button>
        <button class="primary-btn" id="notif-panel-close">Close</button>
      `,
    });

    const clearBtn = backdrop.querySelector("#notif-clear-all");
    if (clearBtn) {
      clearBtn.onclick = () => {
        this.clearLog();
        AdibaModal.close();
      };
    }
    const closeBtn = backdrop.querySelector("#notif-panel-close");
    if (closeBtn) closeBtn.onclick = () => AdibaModal.close();
  },

  openFeaturesModal() {
    const prefs = this.getPrefs();
    if (typeof AdibaModal === "undefined") return;

    const makeRow = (id, label, checked) => `
      <div class="shortcut-row">
        <span style="font-weight:700;color:#0f172a;">${label}</span>
        <button class="${checked ? "primary-btn" : "icon-btn"}" style="padding:5px 12px;font-size:12px;" data-pref="${id}">${checked ? "ON" : "OFF"}</button>
      </div>
    `;

    const backdrop = AdibaModal.open({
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
        <div class="shortcut-row" style="flex-direction:column;align-items:stretch;gap:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-weight:700;color:#0f172a;">Test Sounds</span>
            <div style="display:flex;gap:6px;">
              <button class="icon-btn" id="test-notif-sound" style="padding:5px 10px;font-size:12px;">Notification</button>
              <button class="icon-btn" id="test-alarm-sound" style="padding:5px 10px;font-size:12px;">Alarm</button>
              <button class="icon-btn" id="test-stop-sound" style="padding:5px 10px;font-size:12px;">Stop</button>
            </div>
          </div>
          <small id="sound-test-status" style="color:#1d4ed8;font-weight:600;font-size:12px;"></small>
        </div>
      `,
      actionsHtml: `<button class="primary-btn" id="notif-prefs-done">Done</button>`,
    });

    const statusEl = backdrop.querySelector("#sound-test-status");

    backdrop.querySelectorAll("[data-pref]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const k = btn.dataset.pref;
        prefs[k] = !prefs[k];
        this.savePrefs(prefs);
        if (k === "browser" && prefs[k]) this.requestPermission();
        btn.className = prefs[k] ? "primary-btn" : "icon-btn";
        btn.textContent = prefs[k] ? "ON" : "OFF";
      });
    });

    backdrop.querySelector("#pref-standup-time").addEventListener("change", (e) => {
      prefs.standupTime = e.target.value || "10:00";
      this.savePrefs(prefs);
    });

    backdrop.querySelector("#pref-lead-min").addEventListener("change", (e) => {
      prefs.leadMinutes = e.target.value || "10";
      this.savePrefs(prefs);
    });

    backdrop.querySelector("#test-notif-sound").addEventListener("click", () => {
      this.playSound("notification", statusEl);
    });

    backdrop.querySelector("#test-alarm-sound").addEventListener("click", () => {
      this.playSound("alarm", statusEl);
    });

    backdrop.querySelector("#test-stop-sound").addEventListener("click", () => {
      this.stopSound();
      if (statusEl) statusEl.textContent = "Stopped.";
    });

    backdrop.querySelector("#notif-prefs-done").onclick = () => {
      this.stopSound();
      AdibaModal.close();
    };
  },

  checkSchedule() {
    const prefs = this.getPrefs();
    const now = new Date();
    const todayISO = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const nowHHMM = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;

    // 1. Daily Standup Reminder
    if (prefs.standupEnabled && prefs.standupTime === nowHHMM) {
      const standupKey = `standup_${todayISO}_${prefs.standupTime}`;
      if (!this.hasFired(standupKey)) {
        this.markFired(standupKey);
        this.send("Daily Standup", "Time to update your Standup for today.", "notification");
      }
    }

    // 2. Calendar Events & Custom Alarms
    if (!prefs.calendar) return;
    let events = [];
    try {
      if (typeof AdibaCalendar !== "undefined" && typeof AdibaCalendar.getEvents === "function") {
        events = AdibaCalendar.getEvents() || [];
      } else {
        events = JSON.parse(localStorage.getItem("adibaos_calendar_events_v1") || "[]");
      }
    } catch {
      events = [];
    }

    events.forEach((ev) => {
      if (!ev || ev.date !== todayISO) return;
      const alertType = ev.alertType || (ev.alarm ? "alarm" : "none");
      if (alertType === "none") return;

      let triggerTime = "";
      if (ev.customAlertTime) {
        triggerTime = ev.customAlertTime;
      } else if (ev.time) {
        const [h, m] = ev.time.split(":").map(Number);
        const lead = typeof ev.remindBefore === "number" ? ev.remindBefore : parseInt(prefs.leadMinutes || "10", 10);
        const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m - lead, 0);
        triggerTime = `${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`;
      }

      if (triggerTime && triggerTime === nowHHMM) {
        const evKey = `ev_${ev.id || ev.title}_${todayISO}_${triggerTime}`;
        if (!this.hasFired(evKey)) {
          this.markFired(evKey);
          const timeLabel = ev.time ? ` (${ev.time})` : "";
          this.send(ev.title || "Event Reminder", `Scheduled for today${timeLabel}.`, alertType);
        }
      }
    });
  },

  init() {
    this.updateBellDot();
    this.checkSchedule();
    setInterval(() => this.checkSchedule(), 20000);
  },
};

document.addEventListener("DOMContentLoaded", () => {
  AdibaNotify.init();
});