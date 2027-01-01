/* AdibaOS - Global Search (Centered In-App Modal, Clean English) */

function openSearchModal() {
  if (typeof AdibaModal === "undefined") return;

  const backdrop = AdibaModal.open({
    title: "Search AdibaOS",
    wide: true,
    bodyHtml: `
      <input id="global-search-input" class="modal-input" type="text" placeholder="Search tasks, events, or notes..." autocomplete="off" />
      <div id="global-search-results" style="margin-top:10px; max-height:300px; overflow-y:auto;">
        <p style="font-size:13px; color:#64748b; text-align:center; padding:12px 0;">Type to search across AdibaOS.</p>
      </div>
    `,
    actionsHtml: `
      <button class="icon-btn" id="global-search-close">Close</button>
    `,
  });

  const input = backdrop.querySelector("#global-search-input");
  const resultsEl = backdrop.querySelector("#global-search-results");
  const closeBtn = backdrop.querySelector("#global-search-close");

  input.focus();
  closeBtn.onclick = () => AdibaModal.close();

  const renderResults = () => {
    const q = input.value.trim().toLowerCase();
    if (!q) {
      resultsEl.innerHTML = `<p style="font-size:13px; color:#64748b; text-align:center; padding:12px 0;">Type to search across AdibaOS.</p>`;
      return;
    }

    let items = [];
    if (typeof AdibaStorage !== "undefined" && typeof AdibaStorage.getItems === "function") {
      items = items.concat(
        (AdibaStorage.getItems() || []).map((item) => ({
          title: item.title || "Untitled",
          subtitle: item.note || "",
          meta: `${item.workspace || "General"} • ${item.date || "No date"}`,
        }))
      );
    }

    if (typeof AdibaCalendar !== "undefined" && typeof AdibaCalendar.getEvents === "function") {
      items = items.concat(
        (AdibaCalendar.getEvents() || []).map((ev) => ({
          title: ev.title || "Event",
          subtitle: ev.time ? `Time: ${ev.time}` : "",
          meta: `Calendar • ${ev.date || "No date"}`,
        }))
      );
    }

    const matches = items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.meta.toLowerCase().includes(q)
    );

    if (matches.length === 0) {
      resultsEl.innerHTML = `
        <p style="font-size:13px; color:#64748b; text-align:center; padding:16px 0;">
          No results found for "<strong>${input.value.trim()}</strong>".
        </p>
      `;
      return;
    }

    resultsEl.innerHTML = matches
      .map(
        (item) => `
          <div class="shortcut-row" style="flex-direction:column; align-items:flex-start; gap:3px;">
            <strong style="color:#0f172a; font-size:13.5px;">${item.title}</strong>
            ${item.subtitle ? `<span style="font-size:12.5px; color:#334155;">${item.subtitle}</span>` : ""}
            <small style="font-size:11.5px; color:#64748b;">${item.meta}</small>
          </div>
        `
      )
      .join("");
  };

  input.addEventListener("input", renderResults);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Escape") AdibaModal.close();
  });
}

// Keep alias for compatibility
function openGlobalSearch() {
  openSearchModal();
}

// Keyboard shortcut: Ctrl + K
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    openSearchModal();
  }
});