/*
 * Shift Ledger card — pick a shift model, tap the days.
 * Served by the shift_ledger integration, no build step, no dependency.
 */
const CARD_VERSION = "0.8.1";

const I18N = {
  fr: {
    eraser: "Gomme",
    worked: "Travail effectif du mois",
    noPlanning: "Aucun planning Shift Ledger chargé.",
    noModel: "Aucun modèle : ajoutez-en dans les options de l'intégration.",
    error: "Écriture impossible",
    hint: "Choisissez un modèle puis touchez les jours. Toucher à nouveau un jour l'efface.",
    today: "Aujourd'hui",
    modeDays: "Jour par jour",
    modeCycle: "Cycle",
    cycleHint: "Touchez les modèles dans l'ordre du cycle (« Vide » = jour sans poste), puis choisissez la période.",
    empty: "Vide",
    removeLast: "Retirer le dernier",
    clearPattern: "Tout effacer",
    from: "Du",
    to: "Au",
    apply: "Appliquer le cycle",
    confirm: "Confirmer : remplace {n} jours",
    applied: "Cycle appliqué sur {n} jours.",
    patternEmpty: "Cycle vide.",
    alignMonday: "Le cycle commence un lundi (1er élément = lundi, quel que soit le jour de début)",
    pdf: "Relevé PDF",
    holidayAbbr: "F",
    holidayHint: "Jour férié en pointillés : posez un modèle de travail dessus pour le déclarer travaillé.",
  },
  en: {
    eraser: "Eraser",
    worked: "Worked this month",
    noPlanning: "No Shift Ledger planning loaded.",
    noModel: "No model yet: add some in the integration options.",
    error: "Could not save",
    hint: "Pick a model, then tap the days. Tap a day again to clear it.",
    today: "Today",
    modeDays: "Day by day",
    modeCycle: "Cycle",
    cycleHint: "Tap the models in cycle order (\"Empty\" = no shift), then pick the period.",
    empty: "Empty",
    removeLast: "Remove last",
    clearPattern: "Clear all",
    from: "From",
    to: "To",
    apply: "Apply cycle",
    confirm: "Confirm: replaces {n} days",
    applied: "Cycle applied to {n} days.",
    patternEmpty: "Empty cycle.",
    alignMonday: "The cycle starts on a Monday (1st element = Monday, whatever the start day)",
    pdf: "PDF statement",
    holidayAbbr: "H",
    holidayHint: "Dashed days are public holidays: put a work model on one to mark it worked.",
  },
};

const pad = (n) => String(n).padStart(2, "0");
const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;

function textColor(hex) {
  const v = safeColor(hex).replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(v.substr(i, 2), 16) / 255);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.6 ? "#000" : "#fff";
}

function fmtMinutes(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h${pad(m)}` : `${h}h`;
}

const STYLE = `
  ha-card { padding: 12px; }
  .title { font-size: 1.2em; font-weight: 500; margin: 0 4px 8px; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
  .chip { display: flex; align-items: center; gap: 6px; border: 2px solid transparent;
    border-radius: 16px; padding: 3px 10px 3px 3px; background: var(--secondary-background-color);
    color: var(--primary-text-color); font: inherit; cursor: pointer; }
  .chip b { background: var(--c, #777); color: var(--t, #fff); border-radius: 12px;
    min-width: 24px; padding: 2px 6px; text-align: center; font-size: .85em; }
  .chip.eraser b { background: var(--disabled-text-color); color: #fff; }
  .chip.sel { border-color: var(--primary-color); }
  .nav { display: flex; align-items: center; justify-content: space-between; margin: 4px 0 6px; }
  .month { font-weight: 500; text-transform: capitalize; }
  .arrow { font-size: 1.6em; background: none; border: none; color: var(--primary-color);
    cursor: pointer; padding: 0 12px; }
  .grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 3px; }
  .wd { text-align: center; font-size: .75em; color: var(--secondary-text-color); padding-bottom: 2px; }
  .cell { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 4px 0;
    border: 1px solid var(--divider-color); border-radius: 6px; background: none;
    color: var(--primary-text-color); font: inherit; cursor: pointer; min-height: 48px; }
  .cell.empty { border: none; cursor: default; }
  .cell.today { border: 2px solid var(--primary-color); }
  .cell.pending { opacity: .45; }
  .num { font-size: .8em; }
  .badge { border-radius: 4px; font-size: .75em; font-weight: 600; min-width: 26px;
    padding: 1px 3px; text-align: center; }
  .badge.holiday { border: 1px dashed var(--error-color); color: var(--error-color); }
  .cell.is-holiday .num { color: var(--error-color); font-weight: 600; }
  .badge.none { border: 1px dashed var(--divider-color); height: 1.2em; }
  .foot { margin-top: 10px; font-size: .9em; display: flex; align-items: center; gap: 8px; }
  .foot .pdf { margin-left: auto; }
  .hint { margin-top: 4px; font-size: .75em; color: var(--secondary-text-color); }
  .tabs { display: flex; gap: 4px; margin-bottom: 8px; }
  .tab { flex: 1; padding: 6px; border: 1px solid var(--divider-color); border-radius: 8px;
    background: none; color: var(--primary-text-color); font: inherit; cursor: pointer; }
  .tab.on { background: var(--primary-color); color: var(--text-primary-color, #fff); border-color: var(--primary-color); }
  .seq { display: flex; flex-wrap: wrap; gap: 3px; min-height: 28px; margin: 6px 0;
    padding: 4px; border: 1px dashed var(--divider-color); border-radius: 6px; }
  .step { min-width: 22px; padding: 2px 4px; border-radius: 4px; text-align: center;
    font-size: .8em; font-weight: 600; border: 1px solid var(--divider-color); }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 6px 0; font-size: .9em; }
  .stepwrap { display: inline-flex; flex-direction: column; align-items: center; gap: 1px; }
  .wdl { font-size: .65em; color: var(--secondary-text-color); }
  .check { font-size: .8em; color: var(--secondary-text-color); gap: 6px; flex-wrap: nowrap; }
  .check input { margin: 0; }
  .row input { font: inherit; color: var(--primary-text-color); background: var(--secondary-background-color);
    border: 1px solid var(--divider-color); border-radius: 4px; padding: 2px 4px; }
  .count { margin-left: auto; color: var(--secondary-text-color); }
  .small { font: inherit; font-size: .85em; background: none; border: 1px solid var(--divider-color);
    border-radius: 6px; padding: 3px 8px; color: var(--primary-text-color); cursor: pointer; }
  .apply { width: 100%; margin: 4px 0 10px; padding: 8px; border: none; border-radius: 8px;
    background: var(--primary-color); color: var(--text-primary-color, #fff); font: inherit; cursor: pointer; }
  .apply.warn { background: var(--warning-color, #ff9800); }
  .apply[disabled] { opacity: .5; cursor: default; }
  .ok { margin-top: 8px; color: var(--success-color, green); font-size: .85em; }
  .info { padding: 12px 4px; color: var(--secondary-text-color); }
  .msg { margin-top: 8px; color: var(--error-color); font-size: .85em; }

`;

/** Build an element; children are nodes or plain text (never parsed as HTML). */
function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    el.append(typeof c === "string" ? document.createTextNode(c) : c);
  }
  return el;
}

/** Only #rrggbb colors reach a style (anything else: default color). */
function safeColor(value, fallback = "#3f51b5") {
  return /^#[0-9a-fA-F]{6}$/.test(value || "") ? value : fallback;
}

class ShiftLedgerCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    const now = new Date();
    this._year = now.getFullYear();
    this._month = now.getMonth() + 1;
    this._days = {};
    this._holidays = {};
    this._models = [];
    this._tool = null; // model id, or "__erase__"
    this._entry = null;
    this._pending = new Set();
    this._message = "";
    this._loaded = false;
    this._mode = "days"; // or "cycle"
    this._pattern = []; // model ids, null = empty day
    const start = new Date();
    const end = new Date(start.getFullYear(), start.getMonth() + 3, start.getDate());
    this._cycleStart = iso(start.getFullYear(), start.getMonth() + 1, start.getDate());
    this._cycleEnd = iso(end.getFullYear(), end.getMonth() + 1, end.getDate());
    this._confirming = false;
    this._busy = false;
    this._alignMonday = true;
  }

  static getStubConfig() {
    return {};
  }

  static getConfigElement() {
    return undefined;
  }

  setConfig(config) {
    this._config = { first_day: 1, ...(config || {}) };
    this._render();
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (first) this._init();
  }

  getCardSize() {
    return 9;
  }

  get _t() {
    const lang = (this._hass?.locale?.language || this._hass?.language || "en").slice(0, 2);
    return I18N[lang] || I18N.en;
  }

  async _init() {
    try {
      const plannings = await this._hass.callWS({ type: "shift_ledger/list" });
      const wanted = this._config.entry_id;
      this._entry =
        plannings.find((p) => p.entry_id === wanted || p.title === wanted) ||
        (wanted ? null : plannings[0]) ||
        null;
      if (this._entry) {
        this._models = this._entry.models;
        this._tool = this._models[0]?.id || null;
        await this._loadMonth();
      }
    } catch (err) {
      this._message = String(err?.message || err);
    }
    this._loaded = true;
    this._render();
  }

  async _loadMonth() {
    if (!this._entry) return;
    const res = await this._hass.callWS({
      type: "shift_ledger/month",
      entry_id: this._entry.entry_id,
      year: this._year,
      month: this._month,
    });
    this._days = res.days;
    this._holidays = res.holidays || {};
    this._models = res.models;
    this._render();
  }

  _shiftMonth(delta) {
    this._month += delta;
    if (this._month < 1) {
      this._month = 12;
      this._year -= 1;
    } else if (this._month > 12) {
      this._month = 1;
      this._year += 1;
    }
    this._days = {};
    this._render();
    this._loadMonth().catch((e) => this._showError(e));
  }

  _showError(err) {
    this._message = `${this._t.error} : ${err?.message || err}`;
    this._render();
    setTimeout(() => {
      this._message = "";
      this._render();
    }, 5000);
  }

  async _tapDay(date) {
    if (this._mode !== "days" || !this._entry || !this._tool || this._pending.has(date)) return;
    const previous = this._days[date];
    let target = this._tool === "__erase__" ? null : this._tool;
    if (target && previous === target) target = null; // tap again = clear
    if (!target && !previous) return;

    if (target) this._days[date] = target;
    else delete this._days[date];
    this._pending.add(date);
    this._render();
    try {
      await this._hass.callWS({
        type: "shift_ledger/set_days",
        entry_id: this._entry.entry_id,
        dates: [date],
        model_id: target,
      });
    } catch (err) {
      if (previous) this._days[date] = previous;
      else delete this._days[date];
      this._showError(err);
    } finally {
      this._pending.delete(date);
      this._render();
    }
  }

  _cycleAnchor() {
    if (!this._alignMonday) return this._cycleStart;
    const [y, m, d] = this._cycleStart.split("-").map(Number);
    const start = new Date(y, m - 1, d);
    const back = (start.getDay() + 6) % 7; // days since Monday
    const monday = new Date(y, m - 1, d - back);
    return iso(monday.getFullYear(), monday.getMonth() + 1, monday.getDate());
  }

  _cycleDays() {
    const a = new Date(this._cycleStart);
    const b = new Date(this._cycleEnd);
    return Math.round((b - a) / 86400000) + 1;
  }

  async _applyCycle() {
    const t = this._t;
    if (!this._pattern.length) {
      this._showError(t.patternEmpty);
      return;
    }
    if (!this._confirming) {
      this._confirming = true;
      this._render();
      return;
    }
    this._confirming = false;
    this._busy = true;
    this._render();
    try {
      const res = await this._hass.callWS({
        type: "shift_ledger/apply_cycle",
        entry_id: this._entry.entry_id,
        pattern: this._pattern,
        start: this._cycleStart,
        end: this._cycleEnd,
        anchor: this._cycleAnchor(),
      });
      this._message = t.applied.replace("{n}", res.days);
      setTimeout(() => {
        this._message = "";
        this._render();
      }, 5000);
      await this._loadMonth();
    } catch (err) {
      this._showError(err);
    } finally {
      this._busy = false;
      this._render();
    }
  }

  _renderCycle(byId) {
    const t = this._t;
    const lang = this._hass?.locale?.language || "fr";
    const steps = this._pattern.map((id, i) => {
      const m = id ? byId[id] : null;
      const wd = this._alignMonday
        ? new Date(2024, 0, 1 + (i % 7)).toLocaleDateString(lang, { weekday: "narrow" })
        : String(i + 1);
      const step = h("span", { class: "step" }, m ? m.abbr : "·");
      step.style.background = m ? safeColor(m.color) : "transparent";
      step.style.color = m ? textColor(m.color) : "inherit";
      return h("span", { class: "stepwrap" }, step, h("span", { class: "wdl" }, wd));
    });
    const n = this._cycleDays();
    const align = h("input", { type: "checkbox", "data-field": "align" });
    align.checked = this._alignMonday;
    const startInput = h("input", { type: "date", "data-field": "start" });
    startInput.value = this._cycleStart;
    const endInput = h("input", { type: "date", "data-field": "end" });
    endInput.value = this._cycleEnd;
    const apply = h(
      "button",
      { class: `apply${this._confirming ? " warn" : ""}`, "data-act": "apply" },
      this._busy ? "…" : this._confirming ? t.confirm.replace("{n}", n) : t.apply
    );
    apply.disabled = this._busy || !this._pattern.length || n < 1;
    return [
      h("div", { class: "hint" }, t.cycleHint),
      h("div", { class: "seq" }, ...(steps.length ? steps : ["\u00a0"])),
      h(
        "div",
        { class: "row" },
        h("button", { class: "small", "data-act": "pop" }, t.removeLast),
        h("button", { class: "small", "data-act": "reset" }, t.clearPattern),
        h("span", { class: "count" }, String(this._pattern.length))
      ),
      h("label", { class: "row check" }, align, ` ${t.alignMonday}`),
      h(
        "div",
        { class: "row" },
        h("label", {}, `${t.from} `, startInput),
        h("label", {}, `${t.to} `, endInput)
      ),
      apply,
    ];
  }

  async _downloadPdf() {
    const period = `${this._year}-${pad(this._month)}`;
    try {
      const resp = await this._hass.fetchWithAuth(
        `/api/shift_ledger/export/${this._entry.entry_id}/${period}.pdf`
      );
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const url = URL.createObjectURL(await resp.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = `releve_${period}.pdf`;
      a.target = "_blank";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      this._showError(err);
    }
  }

  _monthWorked() {
    const byId = Object.fromEntries(this._models.map((m) => [m.id, m]));
    return Object.values(this._days).reduce(
      (sum, id) => sum + (byId[id]?.worked_minutes || 0),
      0
    );
  }

  _render() {
    if (!this._config) return;
    const t = this._t;
    const lang = this._hass?.locale?.language || "fr";
    const byId = Object.fromEntries(this._models.map((m) => [m.id, m]));
    const firstDay = Number(this._config.first_day) % 7; // 1 = Monday
    const monthName = new Date(this._year, this._month - 1, 1).toLocaleDateString(lang, {
      month: "long",
      year: "numeric",
    });
    const weekdays = [...Array(7)].map((_, i) =>
      new Date(2024, 0, 7 + ((firstDay + i) % 7)).toLocaleDateString(lang, { weekday: "short" })
    );
    const daysInMonth = new Date(this._year, this._month, 0).getDate();
    const offset = (new Date(this._year, this._month - 1, 1).getDay() - firstDay + 7) % 7;
    const now = new Date();
    const todayIso = iso(now.getFullYear(), now.getMonth() + 1, now.getDate());

    const cells = [];
    for (let i = 0; i < offset; i++) cells.push(h("div", { class: "cell empty" }));
    for (let d = 1; d <= daysInMonth; d++) {
      const date = iso(this._year, this._month, d);
      const id = this._days[date];
      const model = id ? byId[id] : null;
      const holiday = this._holidays[date];
      let badge;
      if (id) {
        badge = h("span", { class: "badge" }, model ? model.abbr : "?");
        badge.style.background = safeColor(model?.color, "#777777");
        badge.style.color = textColor(model?.color);
      } else if (holiday) {
        badge = h("span", { class: "badge holiday" }, t.holidayAbbr);
      } else {
        badge = h("span", { class: "badge none" });
      }
      const classes = ["cell"];
      if (date === todayIso) classes.push("today");
      if (this._pending.has(date)) classes.push("pending");
      if (holiday) classes.push("is-holiday");
      const cell = h(
        "button",
        { class: classes.join(" "), "data-date": date },
        h("span", { class: "num" }, String(d)),
        badge
      );
      cell.title = [holiday, model?.label].filter(Boolean).join(" — ");
      cells.push(cell);
    }

    const chips = this._models.map((m) => {
      const chip = h(
        "button",
        {
          class: `chip${this._mode === "days" && this._tool === m.id ? " sel" : ""}`,
          "data-tool": m.id,
        },
        h("b", {}, m.abbr),
        h("span", {}, m.name)
      );
      chip.title = m.label || m.name;
      chip.style.setProperty("--c", safeColor(m.color));
      chip.style.setProperty("--t", textColor(m.color));
      return chip;
    });
    if (this._mode === "cycle") {
      chips.push(
        h("button", { class: "chip", "data-tool": "__empty__" }, h("b", {}, "·"), h("span", {}, t.empty))
      );
    } else {
      chips.push(
        h(
          "button",
          { class: `chip eraser${this._tool === "__erase__" ? " sel" : ""}`, "data-tool": "__erase__" },
          h("b", {}, "⌫"),
          h("span", {}, t.eraser)
        )
      );
    }

    let body;
    if (!this._loaded) body = [h("div", { class: "info" }, "…")];
    else if (!this._entry) body = [h("div", { class: "info" }, t.noPlanning)];
    else if (!this._models.length) body = [h("div", { class: "info" }, t.noModel)];
    else {
      const hint = h("div", { class: "hint" }, t.hint);
      if (Object.keys(this._holidays).length) hint.append(h("br"), t.holidayHint);
      body = [
        h(
          "div",
          { class: "tabs" },
          h("button", { class: `tab${this._mode === "days" ? " on" : ""}`, "data-mode": "days" }, t.modeDays),
          h("button", { class: `tab${this._mode === "cycle" ? " on" : ""}`, "data-mode": "cycle" }, t.modeCycle)
        ),
        h("div", { class: "chips" }, ...chips),
        ...(this._mode === "cycle" ? this._renderCycle(byId) : []),
        h(
          "div",
          { class: "nav" },
          h("button", { class: "arrow", "data-nav": "-1" }, "‹"),
          h("span", { class: "month" }, monthName),
          h("button", { class: "arrow", "data-nav": "1" }, "›")
        ),
        h("div", { class: "grid" }, ...weekdays.map((w) => h("div", { class: "wd" }, w)), ...cells),
        h(
          "div",
          { class: "foot" },
          `${t.worked} : `,
          h("b", {}, fmtMinutes(this._monthWorked())),
          h("button", { class: "small pdf", "data-act": "pdf" }, `📄 ${t.pdf}`)
        ),
        hint,
      ];
    }

    const title = this._config.title ?? this._entry?.title ?? "Planning";
    const card = h("ha-card", {}, h("div", { class: "title" }, String(title)), ...body);
    if (this._message) {
      card.append(
        h("div", { class: this._message.startsWith(t.error) ? "msg" : "ok" }, this._message)
      );
    }
    const style = document.createElement("style");
    style.textContent = STYLE;
    this.shadowRoot.replaceChildren(style, card);

    this.shadowRoot.querySelectorAll("[data-tool]").forEach((el) =>
      el.addEventListener("click", () => {
        if (this._mode === "cycle") {
          this._pattern.push(el.dataset.tool === "__empty__" ? null : el.dataset.tool);
          this._confirming = false;
        } else {
          this._tool = el.dataset.tool;
        }
        this._render();
      })
    );
    this.shadowRoot.querySelectorAll("[data-mode]").forEach((el) =>
      el.addEventListener("click", () => {
        this._mode = el.dataset.mode;
        this._confirming = false;
        this._render();
      })
    );
    this.shadowRoot.querySelectorAll("[data-act]").forEach((el) =>
      el.addEventListener("click", () => {
        const act = el.dataset.act;
        if (act === "pop") this._pattern.pop();
        if (act === "reset") this._pattern = [];
        if (act === "apply") return this._applyCycle();
        if (act === "pdf") return this._downloadPdf();
        this._confirming = false;
        this._render();
      })
    );
    this.shadowRoot.querySelectorAll("input[data-field]").forEach((el) =>
      el.addEventListener("change", () => {
        if (el.dataset.field === "align") this._alignMonday = el.checked;
        else if (el.dataset.field === "start") this._cycleStart = el.value;
        else this._cycleEnd = el.value;
        this._confirming = false;
        this._render();
      })
    );
    this.shadowRoot.querySelectorAll("[data-nav]").forEach((el) =>
      el.addEventListener("click", () => this._shiftMonth(Number(el.dataset.nav)))
    );
    this.shadowRoot.querySelectorAll(".cell[data-date]").forEach((el) =>
      el.addEventListener("click", () => this._tapDay(el.dataset.date))
    );
  }
}

if (!customElements.get("shift-ledger-card")) {
  customElements.define("shift-ledger-card", ShiftLedgerCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "shift-ledger-card",
    name: "Shift Ledger",
    description: "Planning de travail : choisir un modèle, toucher les jours.",
    preview: false,
  });
  console.info(`%c SHIFT-LEDGER-CARD %c ${CARD_VERSION} `, "background:#1e88e5;color:#fff", "");
}
