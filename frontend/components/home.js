/* AdibaOS - Home Page (Theme-Aware + Slow Left-to-Right Animation + 12 Rotating Font Styles every 14s) */

let homeClockTimer = null;
let homeFontTimer = null;
let homeFontIndex = 0;

const HOME_FONT_STYLES = [
  { family: "'Inter', 'Segoe UI', sans-serif", style: "normal", weight: "900", spacing: "0.04em" },
  { family: "'Georgia', serif", style: "italic", weight: "700", spacing: "0.06em" },
  { family: "'Trebuchet MS', sans-serif", style: "normal", weight: "800", spacing: "0.08em" },
  { family: "'Times New Roman', serif", style: "normal", weight: "700", spacing: "0.05em" },
  { family: "'Palatino Linotype', 'Book Antiqua', serif", style: "italic", weight: "700", spacing: "0.04em" },
  { family: "'Verdana', sans-serif", style: "normal", weight: "900", spacing: "0.06em" },
  { family: "'Courier New', monospace", style: "normal", weight: "700", spacing: "0.05em" },
  { family: "'Garamond', 'Georgia', serif", style: "italic", weight: "700", spacing: "0.07em" },
  { family: "'Tahoma', sans-serif", style: "normal", weight: "800", spacing: "0.04em" },
  { family: "'Lucida Sans', sans-serif", style: "italic", weight: "700", spacing: "0.06em" },
  { family: "'Impact', 'Arial Black', sans-serif", style: "normal", weight: "900", spacing: "0.05em" },
  { family: "'Segoe UI', system-ui, sans-serif", style: "italic", weight: "900", spacing: "0.07em" },
];

function getPakistanGreetingWord() {
  const now = new Date();
  const hourStr = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Karachi",
    hour: "2-digit",
    hour12: false,
  }).format(now);
  const hour = parseInt(hourStr, 10) % 24;

  if (hour >= 5 && hour < 12) return "Good Morning";
  if (hour >= 12 && hour < 17) return "Good Afternoon";
  if (hour >= 17 && hour < 21) return "Good Evening";
  return "Good Night";
}

function getCurrentHomeTheme() {
  if (typeof AdibaThemes !== "undefined" && typeof AdibaThemes.getActive === "function") {
    return AdibaThemes.getActive();
  }
  return localStorage.getItem("adibaos_theme_v1") || "winter";
}

function applyHomeFontCycle() {
  const greetEl = document.getElementById("home-pk-greeting");
  const nameEl = document.getElementById("home-pk-name");
  if (!greetEl || !nameEl) return;

  const f = HOME_FONT_STYLES[homeFontIndex % HOME_FONT_STYLES.length];
  homeFontIndex = (homeFontIndex + 1) % HOME_FONT_STYLES.length;

  greetEl.style.fontFamily = f.family;
  greetEl.style.fontStyle = f.style;
  greetEl.style.letterSpacing = f.spacing;

  nameEl.style.fontFamily = f.family;
  nameEl.style.fontStyle = f.style;
  nameEl.style.fontWeight = f.weight;
  nameEl.style.letterSpacing = f.spacing;

  greetEl.classList.remove("home-anim-run");
  nameEl.classList.remove("home-anim-run");
  void greetEl.offsetWidth;
  void nameEl.offsetWidth;
  greetEl.classList.add("home-anim-run");
  nameEl.classList.add("home-anim-run");
}

function renderHomeView() {
  const contentArea = document.querySelector(".content-area");
  if (!contentArea) return;
  contentArea.classList.add("is-home");

  const greetingWord = getPakistanGreetingWord();
  const isSummer = getCurrentHomeTheme() === "custom";
  const workspace =
    typeof AdibaSidebar !== "undefined" ? AdibaSidebar.getWorkspace() : "ATLANTIQS";

  if (isSummer) {
    contentArea.innerHTML = `
      <div class="summer-home-full">
        <div class="summer-home-content">
          <div class="summer-home-badge">${workspace}</div>
          <div class="summer-home-greeting-line home-anim-run" id="home-pk-greeting">${greetingWord}</div>
          <div class="summer-home-name home-anim-run" id="home-pk-name">Adiba</div>
          <div class="summer-home-actions">
            <button class="primary-btn home-action-btn" onclick="AdibaQuickAdd.open()">+ Quick Task</button>
            <button class="icon-btn home-action-btn" onclick="AdibaRouter.go('Calendar')">Calendar</button>
            <button class="icon-btn home-action-btn" onclick="AdibaRouter.go('Today')">Today</button>
          </div>
        </div>
      </div>
    `;
  } else {
    contentArea.innerHTML = `
      <div class="winter-home-full">
        <img
          src="../assets/images/winter%201.png"
          alt="Winter Snowmen Background"
          class="winter-home-bg-img"
        />
        <div class="winter-home-content">
          <div class="winter-home-greeting-line home-anim-run" id="home-pk-greeting">${greetingWord}</div>
          <div class="winter-home-name home-anim-run" id="home-pk-name">Adiba</div>
          <div class="winter-home-actions">
            <button class="primary-btn home-action-btn" onclick="AdibaQuickAdd.open()">+ Quick Task</button>
            <button class="icon-btn home-action-btn" onclick="AdibaRouter.go('Calendar')">Calendar</button>
          </div>
        </div>
      </div>
    `;
  }

  if (homeClockTimer) clearInterval(homeClockTimer);
  homeClockTimer = setInterval(() => {
    const gEl = document.getElementById("home-pk-greeting");
    if (!gEl) {
      clearInterval(homeClockTimer);
      return;
    }
    gEl.textContent = getPakistanGreetingWord();
  }, 30000);

  if (homeFontTimer) clearInterval(homeFontTimer);
  applyHomeFontCycle();
  homeFontTimer = setInterval(() => {
    if (!document.getElementById("home-pk-greeting")) {
      clearInterval(homeFontTimer);
      return;
    }
    applyHomeFontCycle();
  }, 14000);
}