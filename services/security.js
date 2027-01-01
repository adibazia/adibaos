/* AdibaOS - Security & Auto-Lock Service */

const AdibaSecurity = {
  autoLockMinutes: 5, // 5 minute inactivity ke baad vault lock hoga
  timer: null,

  resetTimer() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      if (typeof vaultUnlocked !== "undefined" && vaultUnlocked) {
        vaultUnlocked = false;
        if (typeof renderPasswordVault === "function") {
          const titleEl = document.getElementById("page-title");
          if (titleEl && titleEl.textContent.includes("Passwords")) {
            renderPasswordVault();
          }
        }
      }
    }, this.autoLockMinutes * 60 * 1000);
  },

  init() {
    ["click", "keydown", "mousemove"].forEach((evt) => {
      document.addEventListener(evt, () => this.resetTimer());
    });
    this.resetTimer();
  },
};

document.addEventListener("DOMContentLoaded", () => AdibaSecurity.init());