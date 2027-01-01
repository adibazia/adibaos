/* AdibaOS - Quick Add (+) Modal Logic (Synced with Modal, Calendar, Home & Today) */

const AdibaQuickAdd = {
  open(defaultDate) {
    const activeWorkspace =
      typeof AdibaSidebar !== "undefined"
        ? AdibaSidebar.getWorkspace()
        : document.querySelector(".switch-btn.active")?.textContent.trim() || "ATLANTIQS";

    const today = defaultDate || new Date().toISOString().slice(0, 10);

    const saveEntry = (data) => {
      const title = (data.title || "").trim();
      if (!title) return;

      const entry = {
        id: "t_" + Date.now(),
        workspace: activeWorkspace,
        title,
        note: data.note || "",
        date: data.date || today,
        time: data.time || "",
        category: data.category || "task",
        alarm: Boolean(data.alarm),
        alertType: data.alertType || (data.alarm ? "alarm" : "none"),
        remindBefore: typeof data.remindBefore === "number" ? data.remindBefore : 10,
        customAlertTime: data.customAlertTime || "",
      };

      // Save to AdibaStorage (for Search & global items)
      if (typeof AdibaStorage !== "undefined" && typeof AdibaStorage.addItem === "function") {
        AdibaStorage.addItem(entry);
      }

      // Sync with Calendar events (so it shows in Calendar & Today)
      if (typeof AdibaCalendar !== "undefined" && typeof AdibaCalendar.addEvent === "function") {
        AdibaCalendar.addEvent(entry);
      } else {
        try {
          const calKey = "adibaos_calendar_events_v1";
          const list = JSON.parse(localStorage.getItem(calKey) || "[]");
          list.push(entry);
          localStorage.setItem(calKey, JSON.stringify(list));
        } catch {
          // ignore storage error
        }
      }

      // Refresh active view cleanly
      const view = window.AdibaCurrentView || "Home";
      if (view === "Calendar" && typeof AdibaCalendar !== "undefined") {
        AdibaCalendar.render();
      } else if (view === "Today" && typeof renderTodayView === "function") {
        renderTodayView();
      } else if (view === "Home" && typeof renderHomeView === "function") {
        renderHomeView();
      }
    };

    if (typeof AdibaModal !== "undefined" && typeof AdibaModal.openAddTaskModal === "function") {
      AdibaModal.openAddTaskModal(today, saveEntry);
    } else if (typeof AdibaModal !== "undefined") {
      AdibaModal.promptText({
        title: "Quick Add Task",
        label: "Enter task title:",
        placeholder: "e.g., Follow up with client",
        onConfirm: (title) => saveEntry({ title, date: today, category: "task" }),
      });
    }
  },
};

// Keep global aliases so existing buttons keep working seamlessly
function openQuickAdd(defaultDate) {
  AdibaQuickAdd.open(defaultDate);
}

const AdibaTasks = {
  openAdd(defaultDate) {
    AdibaQuickAdd.open(defaultDate);
  },
};