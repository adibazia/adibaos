/* AdibaOS - Firebase Auth (Email/Password + Google), Winter Snow UI & Cloud Sync */
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAS0gc7U56teICs9caZbp1A0qSV6c9C_iw",
  authDomain: "adibaos.firebaseapp.com",
  projectId: "adibaos",
  storageBucket: "adibaos.firebasestorage.app",
  messagingSenderId: "1015856856331",
  appId: "1:1015856856331:web:e78e987cf5573893e9b60e",
  measurementId: "G-KLB4YHL44K",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();

let currentUser = null;

// Save all AdibaOS local data to the logged-in user's private cloud doc
async function syncToCloud() {
  if (!currentUser) return;
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.toLowerCase().includes("adiba")) {
      data[key] = localStorage.getItem(key);
    }
  }
  await setDoc(
    doc(db, "users", currentUser.uid),
    { data, updatedAt: new Date().toISOString() },
    { merge: true }
  );
}

// Load the logged-in user's private cloud data into localStorage
async function loadFromCloud(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  if (snap.exists() && snap.data().data) {
    const cloudData = snap.data().data;
    Object.keys(cloudData).forEach((key) => {
      localStorage.setItem(key, cloudData[key]);
    });
  } else {
    await syncToCloud();
  }
}

// Inject CSS for Winter Snow UI & Falling Snow Animation
function injectAuthStyles() {
  if (document.getElementById("adiba-auth-styles")) return;
  const style = document.createElement("style");
  style.id = "adiba-auth-styles";
  style.textContent = `
    #adiba-auth-overlay {
      position: fixed;
      inset: 0;
      z-index: 99999;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      overflow: hidden;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background: linear-gradient(160deg, #071A26 0%, #152f59 48%, #203C73 100%);
    }

    /* Falling Snow Layer */
    .adiba-snow-layer {
      position: absolute;
      inset: 0;
      pointer-events: none;
      overflow: hidden;
      z-index: 1;
    }
    .adiba-snowflake {
      position: absolute;
      top: -12px;
      color: #ffffff;
      user-select: none;
      opacity: 0.85;
      filter: drop-shadow(0 0 4px rgba(255, 255, 255, 0.8));
      animation: adibaSnowFall linear infinite;
    }
    @keyframes adibaSnowFall {
      0% {
        transform: translateY(-10vh) translateX(0px) rotate(0deg);
        opacity: 0;
      }
      10% {
        opacity: 0.9;
      }
      90% {
        opacity: 0.85;
      }
      100% {
        transform: translateY(110vh) translateX(35px) rotate(360deg);
        opacity: 0;
      }
    }

    /* Glass Login Card with Frost/Snow Border */
    .adiba-auth-card {
      position: relative;
      z-index: 2;
      width: 100%;
      max-width: 400px;
      border-radius: 24px;
      padding: 38px 28px 30px;
      background: rgba(255, 255, 255, 0.92);
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      text-align: center;
      color: #071A26;
      box-sizing: border-box;

      /* Bold icy snow edge border */
      border: 3px solid rgba(255, 255, 255, 0.95);
      box-shadow:
        0 0 0 4px rgba(186, 230, 253, 0.35),
        0 26px 65px rgba(7, 26, 38, 0.55),
        inset 0 2px 12px rgba(224, 242, 254, 0.85);
    }

    /* Top Snow Cap along the card edge */
    .adiba-auth-card::before {
      content: "";
      position: absolute;
      top: -11px;
      left: 16px;
      right: 16px;
      height: 16px;
      background: #ffffff;
      border-radius: 999px 999px 40% 40%;
      box-shadow:
        0 3px 10px rgba(186, 230, 253, 0.75),
        inset 0 -3px 5px rgba(224, 242, 254, 0.9);
      pointer-events: none;
    }

    .adiba-auth-card h1 {
      margin: 0 0 6px;
      font-size: 30px;
      font-weight: 800;
      letter-spacing: -0.6px;
      color: #071A26;
    }
    .adiba-subtitle {
      margin: 0 0 22px;
      font-size: 13.5px;
      color: #475569;
    }
    .adiba-tabs {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px;
      background: #e2e8f0;
      padding: 4px;
      border-radius: 12px;
      margin-bottom: 16px;
    }
    .adiba-tab-btn {
      border: none;
      background: transparent;
      padding: 8px;
      border-radius: 9px;
      font-size: 13px;
      font-weight: 600;
      color: #475569;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .adiba-tab-btn.active {
      background: #ffffff;
      color: #071A26;
      box-shadow: 0 2px 8px rgba(7, 26, 38, 0.12);
    }
    .adiba-input {
      width: 100%;
      padding: 12px 14px;
      margin-bottom: 10px;
      border-radius: 11px;
      border: 1.5px solid #cbd5e1;
      font-size: 14px;
      box-sizing: border-box;
      outline: none;
      background: #ffffff;
      color: #0f172a;
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }
    .adiba-input:focus {
      border-color: #2B65D9;
      box-shadow: 0 0 0 3px rgba(43, 101, 217, 0.16);
    }
    .adiba-primary-btn {
      width: 100%;
      padding: 12px;
      border: none;
      border-radius: 11px;
      font-size: 14.5px;
      font-weight: 700;
      cursor: pointer;
      margin-top: 4px;
      background: linear-gradient(135deg, #203C73 0%, #2B65D9 100%);
      color: #ffffff;
      box-shadow: 0 6px 16px rgba(32, 60, 115, 0.28);
      transition: transform 0.15s ease, box-shadow 0.2s ease;
    }
    .adiba-primary-btn:hover {
      transform: translateY(-1px);
      box-shadow: 0 8px 20px rgba(43, 101, 217, 0.35);
    }
    .adiba-divider {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 16px 0;
      font-size: 12px;
      color: #64748b;
      font-weight: 500;
    }
    .adiba-divider::before,
    .adiba-divider::after {
      content: "";
      flex: 1;
      height: 1px;
      background: #cbd5e1;
    }
    .adiba-google-btn {
      width: 100%;
      padding: 11px;
      border-radius: 11px;
      border: 1.5px solid #cbd5e1;
      background: #ffffff;
      color: #071A26;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      transition: background 0.2s ease, border-color 0.2s ease;
    }
    .adiba-google-btn:hover {
      background: #f1f5f9;
      border-color: #94a3b8;
    }
    #adiba-auth-error {
      margin: 12px 0 0;
      font-size: 12.5px;
      color: #dc2626;
      min-height: 16px;
    }
  `;
  document.head.appendChild(style);
}

// Create falling snowflakes
function buildSnowflakes(container) {
  const symbols = ["❄", "❅", "❆", "•"];
  const count = 42;
  for (let i = 0; i < count; i++) {
    const flake = document.createElement("span");
    flake.className = "adiba-snowflake";
    flake.textContent = symbols[Math.floor(Math.random() * symbols.length)];
    flake.style.left = Math.random() * 100 + "%";
    flake.style.fontSize = 8 + Math.random() * 16 + "px";
    flake.style.animationDuration = 6 + Math.random() * 10 + "s";
    flake.style.animationDelay = Math.random() * -12 + "s";
    flake.style.opacity = (0.35 + Math.random() * 0.6).toFixed(2);
    container.appendChild(flake);
  }
}

// Render Login / Sign Up Overlay
function showLoginScreen() {
  injectAuthStyles();
  let overlay = document.getElementById("adiba-auth-overlay");
  let mode = "login"; // "login" or "signup"

  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "adiba-auth-overlay";
    overlay.innerHTML = `
      <div class="adiba-snow-layer" id="adiba-snow-layer"></div>

      <div class="adiba-auth-card">
        <h1>AdibaOS</h1>
        <p class="adiba-subtitle">Sign in to access your private cloud workspace</p>

        <div class="adiba-tabs">
          <button type="button" class="adiba-tab-btn active" id="adiba-tab-login">Sign In</button>
          <button type="button" class="adiba-tab-btn" id="adiba-tab-signup">Create Account</button>
        </div>

        <form id="adiba-email-form">
          <input type="email" id="adiba-email-input" class="adiba-input" placeholder="Email address" required />
          <input type="password" id="adiba-password-input" class="adiba-input" placeholder="Password (min 6 characters)" required minlength="6" />
          <button type="submit" class="adiba-primary-btn" id="adiba-submit-btn">Sign In</button>
        </form>

        <div class="adiba-divider">OR</div>

        <button type="button" id="adiba-google-signin-btn" class="adiba-google-btn">
          <span>Continue with Google</span>
        </button>

        <p id="adiba-auth-error"></p>
      </div>
    `;
    document.body.appendChild(overlay);

    buildSnowflakes(document.getElementById("adiba-snow-layer"));

    const tabLogin = document.getElementById("adiba-tab-login");
    const tabSignup = document.getElementById("adiba-tab-signup");
    const submitBtn = document.getElementById("adiba-submit-btn");
    const errEl = document.getElementById("adiba-auth-error");

    tabLogin.addEventListener("click", () => {
      mode = "login";
      tabLogin.classList.add("active");
      tabSignup.classList.remove("active");
      submitBtn.textContent = "Sign In";
      errEl.textContent = "";
    });

    tabSignup.addEventListener("click", () => {
      mode = "signup";
      tabSignup.classList.add("active");
      tabLogin.classList.remove("active");
      submitBtn.textContent = "Create Account";
      errEl.textContent = "";
    });

    document.getElementById("adiba-email-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      errEl.textContent = "";
      const email = document.getElementById("adiba-email-input").value.trim();
      const password = document.getElementById("adiba-password-input").value;
      try {
        if (mode === "login") {
          await signInWithEmailAndPassword(auth, email, password);
        } else {
          await createUserWithEmailAndPassword(auth, email, password);
        }
      } catch (err) {
        errEl.textContent = err.message.replace("Firebase: ", "");
      }
    });

    document.getElementById("adiba-google-signin-btn").addEventListener("click", async () => {
      errEl.textContent = "";
      try {
        await signInWithPopup(auth, provider);
      } catch (err) {
        errEl.textContent = err.message.replace("Firebase: ", "");
      }
    });
  }
  overlay.style.display = "flex";
}

function hideLoginScreen() {
  const overlay = document.getElementById("adiba-auth-overlay");
  if (overlay) overlay.style.display = "none";
}

// Auto-sync whenever data changes in localStorage
const originalSetItem = localStorage.setItem.bind(localStorage);
let syncTimer = null;
localStorage.setItem = function (key, value) {
  originalSetItem(key, value);
  if (currentUser && key && key.toLowerCase().includes("adiba")) {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(syncToCloud, 800);
  }
};

// Expose logout helper globally
window.AdibaAuth = {
  logout: async () => {
    await signOut(auth);
    location.reload();
  },
  syncNow: syncToCloud,
  getUser: () => currentUser,
};

onAuthStateChanged(auth, async (user) => {
  if (user) {
    currentUser = user;
    hideLoginScreen();
    await loadFromCloud(user.uid);
    if (typeof AdibaRouter !== "undefined" && AdibaRouter.current) {
      AdibaRouter.go(AdibaRouter.current);
    }
  } else {
    currentUser = null;
    showLoginScreen();
  }
});