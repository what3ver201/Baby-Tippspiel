import { SETTINGS, FIREBASE_CONFIG, ADMIN_UIDS } from "../config.js";

// ---------- Hilfsfunktionen für Datumsangaben (immer UTC, damit Sommerzeit keine Rolle spielt) ----------
const DAY = 86400000;
const parseISO = (s) => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d); };
const toISO = (t) => new Date(t).toISOString().slice(0, 10);
const fmt = (opts) => new Intl.DateTimeFormat("de-DE", { timeZone: "UTC", ...opts });
const fmtLong = fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
const fmtShort = fmt({ weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" });
const fmtMonth = fmt({ month: "long", year: "numeric" });
const euro = (n) => new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
const GENDER = { girl: "Mädchen", boy: "Junge" };
const GENDER_ICON = { girl: "👧", boy: "👦" };

const due = parseISO(SETTINGS.dueDate);
const rangeStart = due - SETTINGS.rangeDays * DAY;
const rangeEnd = due + SETTINGS.rangeDays * DAY;
const MIN_ISO = toISO(rangeStart);
const MAX_ISO = toISO(rangeEnd);

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  for (const c of children) if (c != null) node.append(c);
  return node;
};

// ---------- Zustand ----------
const state = { tips: [], result: null, isAdmin: false, selected: null, search: "" };

// ---------- Speicher wählen ----------
const useFirebase = Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId);
let store;
if (useFirebase) {
  const { createFirebaseStore } = await import("./store-firebase.js");
  store = createFirebaseStore(FIREBASE_CONFIG, ADMIN_UIDS);
} else {
  const { createDemoStore } = await import("./store-demo.js");
  store = createDemoStore();
  $("demo-banner").hidden = false;
}

// ---------- Statische Texte ----------
document.title = SETTINGS.title;
$("title").textContent = SETTINGS.title;
$("subtitle").textContent = SETTINGS.subtitle || "";
$("due-label").textContent = fmtLong.format(due);
$("price-label").textContent = euro(SETTINGS.pricePerTip);
$("date").min = MIN_ISO;
$("date").max = MAX_ISO;
$("result-date").min = toISO(due - 120 * DAY);
$("result-date").max = toISO(due + 60 * DAY);
const savedName = localStorage.getItem("babytipp-name");
if (savedName) $("name").value = savedName;

// ---------- Auswertung ----------
function computeWinners() {
  const r = state.result;
  if (!r || !r.date || !r.gender || state.tips.length === 0) return { ids: new Set(), list: [], genderMatch: false };
  const born = parseISO(r.date);
  const withDiff = state.tips.map((t) => ({ ...t, diff: Math.abs(parseISO(t.date) - born) / DAY }));
  let pool = withDiff.filter((t) => t.gender === r.gender);
  const genderMatch = pool.length > 0;
  if (!genderMatch) pool = withDiff;
  const best = Math.min(...pool.map((t) => t.diff));
  const list = pool.filter((t) => t.diff === best);
  return { ids: new Set(list.map((t) => t.id)), list, genderMatch, best };
}

const isClosed = () =>
  Boolean(state.result && state.result.date) ||
  (SETTINGS.closesAt && Date.now() > new Date(SETTINGS.closesAt).getTime());

// ---------- Rendern ----------
function render() {
  renderStats();
  renderResult();
  renderCalendar();
  renderDayDetail();
  renderTable();
  renderAdmin();
  renderFormState();
}

function renderStats() {
  const girls = state.tips.filter((t) => t.gender === "girl").length;
  const boys = state.tips.length - girls;
  $("stat-count").textContent = state.tips.length;
  $("stat-pot").textContent = euro(state.tips.length * SETTINGS.pricePerTip);
  $("stat-girl").textContent = girls;
  $("stat-boy").textContent = boys;
  const gPct = state.tips.length ? (girls / state.tips.length) * 100 : 50;
  $("split-girl").style.width = gPct + "%";
  $("split-boy").style.width = 100 - gPct + "%";
  $("split-bar").setAttribute("aria-label", `${girls} Tipps auf Mädchen, ${boys} Tipps auf Junge`);
}

function renderResult() {
  const banner = $("result-banner");
  const r = state.result;
  if (!r || !r.date || !r.gender) { banner.hidden = true; return; }
  banner.hidden = false;
  banner.className = "result-banner " + r.gender;
  const w = computeWinners();
  banner.replaceChildren(
    el("h2", { textContent: `🎉 Es ist ein ${GENDER[r.gender]}! ${GENDER_ICON[r.gender]}` }),
    el("p", { textContent: `Geboren am ${fmtLong.format(parseISO(r.date))}.` }),
  );
  if (w.list.length) {
    const diffText = w.best === 0 ? "auf den Tag genau" : `${w.best} ${w.best === 1 ? "Tag" : "Tage"} daneben`;
    const names = w.list.map((t) => t.name).join(", ");
    banner.append(el("p", {
      className: "winner-line",
      textContent: `Am nächsten dran${w.genderMatch ? "" : " (Datum, niemand hatte das richtige Geschlecht)"}: ${names} (${diffText})`,
    }));
  }
}

function renderCalendar() {
  const byDate = new Map();
  for (const t of state.tips) {
    if (!byDate.has(t.date)) byDate.set(t.date, []);
    byDate.get(t.date).push(t);
  }
  const winners = computeWinners().ids;
  const bornISO = state.result && state.result.date;
  const container = $("calendar");
  container.replaceChildren();

  const startD = new Date(rangeStart);
  const endD = new Date(rangeEnd);
  let y = startD.getUTCFullYear(), m = startD.getUTCMonth();
  while (y < endD.getUTCFullYear() || (y === endD.getUTCFullYear() && m <= endD.getUTCMonth())) {
    const first = Date.UTC(y, m, 1);
    const daysInMonth = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    const offset = (new Date(first).getUTCDay() + 6) % 7; // Montag = 0

    const grid = el("div", { className: "cal-grid", role: "grid" });
    for (const wd of ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"]) grid.append(el("div", { className: "cal-weekday", textContent: wd }));
    for (let i = 0; i < offset; i++) grid.append(el("div", { className: "cal-empty" }));

    for (let d = 1; d <= daysInMonth; d++) {
      const t = Date.UTC(y, m, d);
      const iso = toISO(t);
      const inRange = t >= rangeStart && t <= rangeEnd;
      const tips = byDate.get(iso) || [];
      const cell = el("button", { type: "button", className: "cal-day", disabled: !inRange });
      cell.dataset.date = iso;
      if (!inRange) cell.classList.add("out");
      if (t === due) cell.classList.add("due");
      if (iso === state.selected) cell.classList.add("selected");
      if (iso === bornISO) cell.classList.add("born");
      if (tips.length) cell.classList.add("has-tips");
      const girls = tips.filter((x) => x.gender === "girl").length;
      cell.setAttribute("aria-label",
        `${fmtLong.format(t)}${t === due ? ", errechneter Termin" : ""}: ${tips.length ? `${tips.length} Tipps (${girls} Mädchen, ${tips.length - girls} Junge)` : "noch keine Tipps"}`);

      cell.append(el("span", { className: "day-num", textContent: d }));
      if (tips.length) {
        const chips = el("span", { className: "chips" });
        const MAX = 3;
        for (const tip of tips.slice(0, MAX)) {
          chips.append(el("span", { className: `chip ${tip.gender}${winners.has(tip.id) ? " winner" : ""}`, textContent: tip.name }));
        }
        if (tips.length > MAX) chips.append(el("span", { className: "chip more", textContent: `+${tips.length - MAX}` }));
        cell.append(chips);
        cell.append(el("span", { className: "count-badge", textContent: tips.length }));
      }
      cell.addEventListener("click", () => selectDay(iso));
      grid.append(cell);
    }

    container.append(el("div", { className: "cal-month" }, el("h3", { textContent: fmtMonth.format(first) }), grid));
    m++; if (m > 11) { m = 0; y++; }
  }
}

function selectDay(iso) {
  state.selected = iso;
  if (!isClosed()) $("date").value = iso;
  renderCalendar();
  renderDayDetail();
}

function renderDayDetail() {
  const box = $("day-detail");
  if (!state.selected) { box.hidden = true; return; }
  const tips = state.tips.filter((t) => t.date === state.selected);
  const winners = computeWinners().ids;
  box.hidden = false;
  const list = el("ul", { className: "day-list" });
  for (const t of tips) {
    list.append(el("li", { className: t.gender + (winners.has(t.id) ? " winner" : "") },
      `${GENDER_ICON[t.gender]} `, el("span", { textContent: t.name }), ` (${GENDER[t.gender]})`));
  }
  const children = [
    el("h3", { textContent: fmtLong.format(parseISO(state.selected)) }),
    tips.length ? list : el("p", { className: "hint", textContent: "An diesem Tag hat noch niemand getippt." }),
  ];
  if (!isClosed()) {
    const btn = el("button", { type: "button", className: "btn-secondary", textContent: "Für diesen Tag tippen →" });
    btn.addEventListener("click", () => {
      $("date").value = state.selected;
      $("form-heading").scrollIntoView({ behavior: "smooth", block: "start" });
      $("name").value ? document.querySelector('input[name="gender"]').focus() : $("name").focus();
    });
    children.push(btn);
  }
  box.replaceChildren(...children);
}

function renderTable() {
  const body = $("tips-body");
  const q = state.search.trim().toLowerCase();
  const winners = computeWinners().ids;
  const rows = [...state.tips]
    .filter((t) => !q || t.name.toLowerCase().includes(q))
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt);

  document.querySelectorAll(".admin-only").forEach((n) => (n.hidden = !state.isAdmin));
  $("empty-list").hidden = state.tips.length > 0;

  body.replaceChildren(...rows.map((t) => {
    const tr = el("tr", { className: winners.has(t.id) ? "winner" : "" });
    tr.append(
      el("td", {}, winners.has(t.id) ? "🏆 " : "", el("span", { textContent: t.name })),
      el("td", { className: t.gender + "-text", textContent: `${GENDER_ICON[t.gender]} ${GENDER[t.gender]}` }),
      el("td", { textContent: fmtShort.format(parseISO(t.date)) }),
    );
    const paidCell = el("td");
    if (state.isAdmin) {
      const cb = el("input", { type: "checkbox", checked: t.paid, title: "Bezahlt?" });
      cb.setAttribute("aria-label", `${t.name}: bezahlt`);
      cb.addEventListener("change", () => store.setPaid(t.id, cb.checked).catch(showError));
      paidCell.append(cb);
    } else {
      paidCell.append(el("span", { className: t.paid ? "paid yes" : "paid no", textContent: t.paid ? "✓ bezahlt" : "offen" }));
    }
    tr.append(paidCell);
    if (state.isAdmin) {
      const del = el("button", { type: "button", className: "btn-danger", textContent: "Löschen" });
      del.addEventListener("click", () => {
        if (confirm(`Tipp von „${t.name}“ (${fmtShort.format(parseISO(t.date))}, ${GENDER[t.gender]}) wirklich löschen?`)) {
          store.deleteTip(t.id).catch(showError);
        }
      });
      tr.append(el("td", {}, del));
    }
    return tr;
  }));
}

function renderAdmin() {
  $("admin-panel").hidden = !state.isAdmin;
  $("admin-toggle").textContent = state.isAdmin ? "Admin abmelden" : "Admin-Login";
  if (!state.isAdmin) return;
  const paid = state.tips.filter((t) => t.paid).length;
  const open = state.tips.length - paid;
  $("paid-summary").textContent =
    `${paid} von ${state.tips.length} Tipps bezahlt: ${euro(paid * SETTINGS.pricePerTip)} eingegangen, ${euro(open * SETTINGS.pricePerTip)} offen.`;
  if (state.result && state.result.date && document.activeElement !== $("result-date")) {
    $("result-date").value = state.result.date;
    $("result-gender").value = state.result.gender || "";
  }
}

function renderFormState() {
  const closed = isClosed();
  for (const n of $("tip-form").elements) n.disabled = closed;
  const msg = $("form-message");
  if (!closed && msg.dataset.closed) { msg.textContent = ""; delete msg.dataset.closed; }
  if (closed) {
    msg.className = "form-message";
    msg.dataset.closed = "1";
    msg.textContent = state.result && state.result.date
      ? "Das Baby ist da, das Tippspiel ist beendet. Danke fürs Mitmachen!"
      : "Der Tippschluss ist erreicht, es können keine neuen Tipps mehr abgegeben werden.";
  }
}

function showError(err) {
  console.error(err);
  const msg = $("form-message");
  msg.className = "form-message error";
  msg.textContent = "Das hat leider nicht geklappt. Bitte versuche es noch einmal." +
    (err && err.code === "permission-denied" ? " (Keine Berechtigung)" : "");
}

// ---------- Formular: Tipp abgeben ----------
$("tip-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const msg = $("form-message");
  const name = $("name").value.trim().replace(/\s+/g, " ");
  const genderInput = document.querySelector('input[name="gender"]:checked');
  const date = $("date").value;
  const errors = [];
  if (!name) errors.push("deinen Namen");
  if (!genderInput) errors.push("ein Geschlecht");
  if (!date) errors.push("einen Geburtstag");
  if (errors.length) {
    msg.className = "form-message error";
    msg.textContent = `Bitte gib noch ${errors.join(", ").replace(/, ([^,]*)$/, " und $1")} an.`;
    return;
  }
  if (date < MIN_ISO || date > MAX_ISO) {
    msg.className = "form-message error";
    msg.textContent = `Bitte wähle einen Tag zwischen ${fmtShort.format(rangeStart)} und ${fmtShort.format(rangeEnd)}.`;
    return;
  }
  if (isClosed()) return;

  const btn = $("submit-btn");
  btn.disabled = true;
  btn.textContent = "Wird gespeichert …";
  try {
    await store.addTip({ name, gender: genderInput.value, date });
    localStorage.setItem("babytipp-name", name);
    msg.className = "form-message success";
    msg.textContent = `Danke, ${name}! Dein Tipp (${GENDER[genderInput.value]}, ${fmtLong.format(parseISO(date))}) ist gespeichert. ${SETTINGS.paymentHint} Du kannst gerne noch einen Tipp abgeben.`;
    genderInput.checked = false;
    $("date").value = "";
    state.selected = date;
    render();
  } catch (err) {
    showError(err);
  } finally {
    btn.disabled = isClosed();
    btn.textContent = "Tipp abgeben";
  }
});

$("search").addEventListener("input", (e) => { state.search = e.target.value; renderTable(); });

// ---------- Admin ----------
const dialog = $("login-dialog");
$("admin-toggle").addEventListener("click", () => {
  if (state.isAdmin) { store.logout(); return; }
  $("login-message").textContent = "";
  dialog.showModal();
});
$("login-cancel").addEventListener("click", () => dialog.close());
$("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  try {
    await store.login($("login-email").value.trim(), $("login-password").value);
    $("login-password").value = "";
    dialog.close();
  } catch (err) {
    console.error(err);
    $("login-message").textContent = "Anmeldung fehlgeschlagen. E-Mail oder Passwort prüfen.";
  }
});
$("result-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const date = $("result-date").value;
  const gender = $("result-gender").value;
  if (!date || !gender) return;
  store.setResult({ date, gender }).catch(showError);
});
$("result-clear").addEventListener("click", () => {
  if (confirm("Ergebnis wirklich entfernen? Danach kann wieder getippt werden.")) {
    $("result-date").value = "";
    $("result-gender").value = "";
    store.setResult(null).catch(showError);
  }
});

// ---------- Live-Daten abonnieren ----------
store.onAdminChange((isAdmin) => { state.isAdmin = isAdmin; render(); });
store.subscribeTips((tips) => { state.tips = tips; render(); }, (err) => {
  showError(err);
  $("form-message").textContent = "Die Tipps konnten nicht geladen werden. Ist Firebase richtig eingerichtet?";
});
store.subscribeResult((result) => { state.result = result; render(); });
render();
