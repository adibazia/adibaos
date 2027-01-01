/* AdibaOS - Modular Theme Switcher (Auto Snow Control + Live Home Sync) */

const THEME_STORAGE_KEY = "adibaos_theme_v1";

const AdibaThemes = {
  available: [
    { id: "winter", name: "Winter Cloudy", file: "../ui-themes/winter-cloudy.css" },
    { id: "custom", name: "Custom / Seasonal", file: "../ui-themes/custom-theme.css" },
  ],

  getActive() {
    return (
      localStorage.getItem(THEME_STORAGE_KEY) ||
      localStorage.getItem("adibaos_active_theme_v1") ||
      "winter"
    );
  },

  apply(themeId) {
    const selected =
      this.available.find((t) => t.id === themeId) || this.available[0];
    const linkEl = document.getElementById("theme-stylesheet");
    if (linkEl) {
      linkEl.setAttribute("href", selected.file);
    }

    localStorage.setItem(THEME_STORAGE_KEY, selected.id);
    document.body.dataset.theme = selected.id;

    // Auto stop snow in Summer, restore in Winter if user kept it ON
    if (typeof AdibaSnow !== "undefined") {
      if (selected.id === "custom") {
        AdibaSnow.stop();
      } else {
        const snowPref = localStorage.getItem("adibaos_snow_enabled_v1");
        if (snowPref === null || snowPref === "true") {
          AdibaSnow.start();
        }
      }
    }

    // Refresh Home or Settings live so image / button colors update immediately
    if (window.AdibaCurrentView === "Home" && typeof renderHomeView === "function") {
      renderHomeView();
    } else if (
      window.AdibaCurrentView === "Settings" &&
      typeof AdibaRouter !== "undefined" &&
      typeof AdibaRouter.renderSettings === "function"
    ) {
      AdibaRouter.renderSettings();
    }
  },

  init() {
    this.apply(this.getActive());
  },
};

document.addEventListener("DOMContentLoaded", () => AdibaThemes.init());