const { JSDOM } = require("jsdom");
const assert = require("assert");
const fs = require("fs");
const dom = new JSDOM(`<!doctype html><body></body>`, { runScripts: "outside-only" });
const w = dom.window;
w.eval(fs.readFileSync(process.argv[2], "utf8"));
const models = [
  { id: "jour", name: "Journée", abbr: "J", color: "#1e88e5", label: "Journée (J) 08:00-17:00", worked_minutes: 450 },
  { id: "rtt", name: "RTT", abbr: "R", color: "#43a047", label: "RTT (R)", worked_minutes: 0 },
  // Hostile texts: must be shown as text, never parsed as HTML.
  { id: "y", name: "Short color", abbr: "S", color: "#fff", label: "S", worked_minutes: 0 },
  { id: "x", name: "<img src=x onerror=alert(1)>", abbr: "<b>", color: "red;background:url(x)", label: "<i>l</i>", worked_minutes: 0 },
];
const calls = [];
const days = { "2026-12-03": "jour" };
let fetched = null;
w.URL.createObjectURL = () => "blob:x";
w.URL.revokeObjectURL = () => {};
const hass = {
  fetchWithAuth: async (url) => {
    fetched = url;
    return { ok: true, blob: async () => new w.Blob(["%PDF"]) };
  },
  locale: { language: "fr" },
  callWS: async (msg) => {
    calls.push(msg);
    if (msg.type === "shift_ledger/list") return [{ entry_id: "e1", title: "Alex", models }];
    if (msg.type === "shift_ledger/month") return { days: { ...days }, holidays: { "2026-12-25": "Noël", "2026-12-26": "<script>alert(2)</script>", "2026-12-27": "x\" onmouseover=\"alert(3)" }, models };
    if (msg.type === "shift_ledger/set_days") return null;
    if (msg.type === "shift_ledger/apply_cycle") return { days: 31 };
  },
};
(async () => {
  const card = w.document.createElement("shift-ledger-card");
  w.document.body.appendChild(card);
  card.setConfig({});
  card._year = 2026; card._month = 12;
  card.hass = hass;
  await new Promise((r) => setTimeout(r, 50));
  const root = card.shadowRoot;
  const q = (s) => root.querySelector(s);
  console.log("title:", q(".title").textContent, "| month:", q(".month").textContent);
  assert.strictEqual(q(".title").textContent, "Alex");
  assert.strictEqual(root.querySelectorAll("img, script, i").length, 0, "no injected element");
  const hostile = q('[data-tool="x"]');
  assert.strictEqual(hostile.querySelector("span").textContent, "<img src=x onerror=alert(1)>");
  assert.strictEqual(hostile.querySelector("b").textContent, "<b>");
  assert.strictEqual(hostile.style.getPropertyValue("--c"), "#3f51b5", "unsafe color replaced");
  assert.strictEqual(q('[data-date="2026-12-26"]').title, "<script>alert(2)</script>");
  const quoted = q('[data-date="2026-12-27"]');
  assert.strictEqual(quoted.title, 'x" onmouseover="alert(3)');
  assert.strictEqual(quoted.getAttribute("onmouseover"), null, "no attribute breakout");
  assert.strictEqual(q('[data-tool="y"]').style.getPropertyValue("--c"), "#3f51b5", "only #rrggbb");
  assert.strictEqual(root.querySelectorAll(".cell[data-date]").length, 31);
  console.log("cells:", root.querySelectorAll(".cell[data-date]").length);
  console.log("3 dec badge:", q('[data-date="2026-12-03"] .badge').textContent);
  assert.strictEqual(q('[data-date="2026-12-03"] .badge').textContent, "J");
  assert.ok(q('[data-date="2026-12-25"] .badge').classList.contains("holiday"));
  console.log("25 dec holiday:", q('[data-date="2026-12-25"] .badge').className, q('[data-date="2026-12-25"]').title);
  // tap 4 dec with selected 'jour'
  q('[data-date="2026-12-04"]').click();
  await new Promise((r) => setTimeout(r, 20));
  console.log("set_days:", JSON.stringify(calls.find((c) => c.type === "shift_ledger/set_days")));
  console.log("4 dec badge:", q('[data-date="2026-12-04"] .badge').textContent, "| worked:", q(".foot b").textContent);
  assert.strictEqual(q(".foot b").textContent, "15h");
  // tap again clears
  q('[data-date="2026-12-04"]').click();
  await new Promise((r) => setTimeout(r, 20));
  console.log("clear:", JSON.stringify(calls.filter((c) => c.type === "shift_ledger/set_days")[1].model_id));
  // cycle mode
  q('[data-mode="cycle"]').click();
  q('[data-tool="jour"]').click(); q('[data-tool="jour"]').click(); q('[data-tool="__empty__"]').click(); q('[data-tool="rtt"]').click();
  console.log("seq:", [...root.querySelectorAll(".step")].map((e) => e.textContent).join(","));
  assert.strictEqual([...root.querySelectorAll(".step")].map((e) => e.textContent).join(","), "J,J,·,R");
  const s = q('input[data-field="start"]'); s.value = "2026-12-01"; s.dispatchEvent(new w.Event("change"));
  const e = q('input[data-field="end"]'); e.value = "2026-12-31"; e.dispatchEvent(new w.Event("change"));
  q('[data-act="apply"]').click();
  console.log("confirm btn:", q('[data-act="apply"]').textContent);
  assert.strictEqual(q('[data-act="apply"]').textContent, "Confirmer : remplace 31 jours");
  q('[data-act="apply"]').click();
  await new Promise((r) => setTimeout(r, 30));
  console.log("anchor (1/12 = mardi → lundi 30/11):", calls.find((c) => c.type === "shift_ledger/apply_cycle").anchor);
  assert.strictEqual(calls.find((c) => c.type === "shift_ledger/apply_cycle").anchor, "2026-11-30");
  console.log("cycle call:", JSON.stringify(calls.find((c) => c.type === "shift_ledger/apply_cycle")));
  console.log("msg:", q(".ok")?.textContent);
  console.log("tap in cycle mode ignored:", (q('[data-date="2026-12-10"]').click(), calls.filter((c) => c.type === "shift_ledger/set_days").length === 2));
  q('[data-act="pdf"]').click();
  await new Promise((r) => setTimeout(r, 20));
  console.log("pdf fetch:", fetched);
  assert.strictEqual(fetched, "/api/shift_ledger/export/e1/2026-12.pdf");
  card._showError("<img src=x onerror=alert(4)>");
  assert.strictEqual(root.querySelectorAll("img").length, 0, "error text shown as text");
  assert.ok(q(".msg").textContent.endsWith("<img src=x onerror=alert(4)>"));
  console.log("OK");
  process.exit(0);
})();
