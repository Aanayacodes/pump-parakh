"use strict";
const G = 9.81;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const f = (n, d = 3) => Number(n).toFixed(d);

const FIELDS = [
  ["d", "Pipe inner diameter (m)", "0.001"],
  ["X", "Horizontal jet distance X (m)", "0.01"],
  ["Y", "Vertical drop Y (m)", "0.01"],
  ["t", "Test duration (s)", "1"],
  ["fuel", "Fuel consumed (L)", "0.01"],
];
const DEMO = { d: 0.076, X: 0.45, Y: 0.2, t: 60, fuel: 0.25 };
const rec = (pump, date, d, X, Y, t, fuel) => ({ pump, date, d, X, Y, t, fuel, sim: true });
const state = {
  cur: { ...DEMO },
  before: { d: 0.076, X: 0.38, Y: 0.2, t: 60, fuel: 0.25 },
  after: { d: 0.076, X: 0.45, Y: 0.2, t: 60, fuel: 0.22 },
  records: [
    rec("DEMO-01 · 3-inch diesel", "2026-10-02", 0.076, 0.36, 0.2, 60, 0.26),
    rec("DEMO-02 · 3-inch diesel", "2026-10-09", 0.076, 0.4, 0.2, 60, 0.25),
    rec("DEMO-03 · 4-inch diesel", "2026-10-16", 0.102, 0.3, 0.18, 60, 0.4),
    rec("DEMO-04 · 3-inch diesel", "2026-10-23", 0.076, 0.45, 0.2, 60, 0.25),
    rec("DEMO-05 · 2-inch diesel", "2026-11-04", 0.051, 0.5, 0.22, 60, 0.12),
    rec("DEMO-06 · 3-inch diesel", "2026-11-18", 0.076, 0.42, 0.19, 90, 0.35),
  ],
  sel: 0,
};

/* ---------- maths ---------- */
function calc(p) {
  const v = p.X * Math.sqrt(G / (2 * p.Y)); // m/s
  const A = (Math.PI * p.d * p.d) / 4; // m²
  const Q = A * v; // m³/s
  const V = Q * p.t; // m³
  return { v, A, Q, V, perf: V / p.fuel }; // m³/L
}
function validate(p) {
  const e = [];
  if (!(p.d > 0 && p.d <= 0.5)) e.push("Pipe inner diameter must be above 0 and at most 0.5 m.");
  if (!(p.X > 0 && p.X <= 5)) e.push("Horizontal distance X must be above 0 and at most 5 m.");
  if (!(p.Y > 0 && p.Y <= 3)) e.push("Vertical drop Y must be above 0 and at most 3 m.");
  if (!(p.t >= 10 && p.t <= 3600)) e.push("Test duration must be between 10 and 3600 s.");
  if (!(p.fuel > 0 && p.fuel <= 50)) e.push("Fuel consumed must be above 0 and at most 50 L.");
  return e;
}
const safe = (p) => (validate(p).length ? null : calc(p));

/* ---------- inputs ---------- */
$$("[data-fields]").forEach((box) => {
  const g = box.dataset.fields;
  box.innerHTML = FIELDS.map(
    ([k, label, step]) =>
      `<label>${label}<input type="number" inputmode="decimal" step="${step}" data-g="${g}" data-k="${k}" value="${state[g][k]}"></label>`
  ).join("");
});
document.addEventListener("input", (e) => {
  const el = e.target;
  if (!el.dataset || !el.dataset.g) return;
  const { g, k } = el.dataset;
  state[g][k] = parseFloat(el.value);
  if (g === "cur") $$(`input[data-g="cur"][data-k="${k}"]`).forEach((o) => o !== el && (o.value = el.value));
  renderAll();
});
function markBad() {
  $$("input[data-g]").forEach((el) => {
    const p = state[el.dataset.g];
    const one = { d: 0.1, X: 0.1, Y: 0.1, t: 60, fuel: 1, [el.dataset.k]: p[el.dataset.k] };
    el.classList.toggle("bad", validate(one).length > 0);
  });
}

/* ---------- charts ---------- */
let dashChart, cmpChart;
const GREEN = "#14532d", LIGHT = "#8cc9a0";
function makeCharts() {
  if (typeof Chart === "undefined") {
    $$(".chartbox").forEach((b) => (b.innerHTML = "<p class='note'>Charts need the Chart.js script (internet connection on first load).</p>"));
    return;
  }
  const opts = (title) => ({
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true, title: { display: true, text: title } } },
  });
  dashChart = new Chart($("#dashChart"), { type: "bar", data: { labels: [], datasets: [{ data: [], backgroundColor: LIGHT, borderColor: GREEN, borderWidth: 1 }] }, options: opts("m³ per litre") });
  cmpChart = new Chart($("#cmpChart"), { type: "bar", data: { labels: ["Before repair", "After repair"], datasets: [{ data: [0, 0], backgroundColor: ["#b8d0be", GREEN] }] }, options: opts("m³ per litre") });
}

/* ---------- renderers ---------- */
function renderLive() {
  const e = validate(state.cur);
  $("#errA").innerHTML = $("#errC").innerHTML = e.join("<br>");
  const r = safe(state.cur);
  if (!r) {
    $("#liveA").innerHTML = $("#steps").innerHTML = "<p class='note'>Fix the highlighted inputs to see a result.</p>";
    return;
  }
  const c = state.cur;
  $("#liveA").innerHTML = `<div class="big">${f(r.perf)} m³/L</div>
    <div class="kv"><span>Jet velocity</span><span>${f(r.v)} m/s</span><span>Water flow</span><span>${f(r.Q, 5)} m³/s (${f(r.Q * 3600, 2)} m³/h)</span><span>Water delivered</span><span>${f(r.V)} m³ in ${c.t} s</span></div>
    <p><span class="tag">SIMULATED / IDEALISED</span></p>`;
  $("#steps").innerHTML = `<div class="kv">
    <span>Jet velocity</span><span>v = X × √(g / 2Y) = ${c.X} × √(${G} / ${f(2 * c.Y, 2)}) = <b>${f(r.v)} m/s</b></span>
    <span>Pipe area</span><span>A = π × d² / 4 = π × ${c.d}² / 4 = <b>${f(r.A, 6)} m²</b></span>
    <span>Water flow</span><span>Q = A × v = <b>${f(r.Q, 6)} m³/s</b></span>
    <span>Water delivered</span><span>Volume = Q × t = ${f(r.Q, 6)} × ${c.t} = <b>${f(r.V, 4)} m³</b></span>
    <span>Per litre of fuel</span><span>Performance = Volume / fuel = ${f(r.V, 4)} / ${c.fuel} = <b>${f(r.perf)} m³/L</b></span></div>`;
}
function cmp() {
  const b = safe(state.before), a = safe(state.after);
  return { b, a, pct: b && a ? ((a.perf - b.perf) / b.perf) * 100 : null };
}
function renderCompare() {
  $("#errB").textContent = validate(state.before).join(" ");
  $("#errAf").textContent = validate(state.after).join(" ");
  const { b, a, pct } = cmp();
  if (!b || !a) $("#cmpOut").innerHTML = "<p class='note'>Fix the highlighted inputs to compare.</p>";
  else
    $("#cmpOut").innerHTML = `<div class="kv"><span>Before</span><b>${f(b.perf)} m³/L</b><span>After</span><b>${f(a.perf)} m³/L</b><span>Difference</span><b class="${pct >= 0 ? "up" : "down"}">${pct >= 0 ? "+" : ""}${f(pct, 1)}%</b></div><p><span class="tag">SIMULATED, NOT EXPERIMENTALLY VERIFIED</span></p>`;
  if (cmpChart) {
    cmpChart.data.datasets[0].data = [b ? +f(b.perf) : 0, a ? +f(a.perf) : 0];
    cmpChart.update();
  }
}
function renderDash() {
  const R = state.records.map((r) => ({ ...r, perf: calc(r).perf }));
  const avg = R.reduce((s, r) => s + r.perf, 0) / R.length;
  const pct = cmp().pct;
  $("#k1").textContent = new Set(R.map((r) => r.pump)).size;
  $("#k2").textContent = f(avg, 2);
  $("#k3").textContent = R.length;
  $("#k4").textContent = pct === null ? "n/a" : (pct >= 0 ? "+" : "") + f(pct, 1) + "%";
  $("#hist").innerHTML = "<tr><th>Date</th><th>Pump</th><th>m³/L</th><th></th></tr>" +
    R.slice().reverse().slice(0, 6).map((r) => `<tr><td>${r.date}</td><td>${esc(r.pump)}</td><td>${f(r.perf)}</td><td><span class="tag">SIM</span></td></tr>`).join("");
  if (dashChart) {
    dashChart.data.labels = R.map((r) => r.pump.split(" ")[0]);
    dashChart.data.datasets[0].data = R.map((r) => +f(r.perf));
    dashChart.update();
  }
  const sel = $("#repSel"), keep = sel.value;
  sel.innerHTML = R.map((r, i) => `<option value="${i}">${r.date} · ${esc(r.pump)}</option>`).join("");
  sel.value = keep !== "" && keep < R.length ? keep : R.length - 1;
}
function renderReport() {
  const r = state.records[+$("#repSel").value];
  if (!r) return;
  const x = calc(r), { b, a, pct } = cmp();
  const price = parseFloat($("#price").value);
  let sav = "<p>Enter a valid before/after pair and diesel price to estimate savings.</p>";
  if (b && a && price >= 0 && a.perf > b.perf) {
    const L = 1000 / b.perf - 1000 / a.perf;
    sav = `<p>Pumping 1,000 m³ of water would need about <b>${f(L, 0)} L less diesel</b> after the repair, roughly <b>₹${f(L * price, 0)}</b> at ₹${price}/L. This is an illustration from simulated values and an assumed price.</p>`;
  } else if (b && a) sav = "<p>No saving estimated: the after-repair value is not higher than the before-repair value.</p>";
  $("#reportBody").innerHTML = `<h2>PumpParakh assessment report <span class="tag">DEMO · SIMULATED DATA</span></h2>
    <div class="kv"><span>Assessment date</span><span>${r.date}</span><span>Pump</span><span>${esc(r.pump)}</span>
    <span>Inputs</span><span>d ${r.d} m, X ${r.X} m, Y ${r.Y} m, ${r.t} s, ${r.fuel} L fuel</span>
    <span>Calculated water flow</span><span>${f(x.Q, 5)} m³/s</span>
    <span>Water per litre of fuel</span><b>${f(x.perf)} m³/L</b>
    <span>Before / after</span><span>${b ? f(b.perf) : "n/a"} → ${a ? f(a.perf) : "n/a"} m³/L${pct === null ? "" : " (" + (pct >= 0 ? "+" : "") + f(pct, 1) + "%)"}</span></div>
    <h2 style="margin-top:1rem">Estimated savings</h2>${sav}
    <p class="note">Method: idealised jet-trajectory calculation assuming a horizontal, freely discharging outlet. Not field-validated. Fuel measurement and testing must be done by a qualified adult mechanic. Report generated ${new Date().toLocaleDateString()}.</p>`;
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function renderAll() { markBad(); renderLive(); renderCompare(); renderDash(); renderReport(); }

/* ---------- actions ---------- */
function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 2200); }
function show(id) {
  if (!$("#" + id)) id = "dashboard";
  $$(".view").forEach((v) => v.classList.toggle("on", v.id === id));
  $$("#nav button").forEach((b) => b.classList.toggle("on", b.dataset.nav === id));
  history.replaceState(null, "", "#" + id);
  window.scrollTo(0, 0);
  [dashChart, cmpChart].forEach((c) => c && c.resize());
}
$("#nav").addEventListener("click", (e) => e.target.dataset.nav && show(e.target.dataset.nav));
$("#save").onclick = () => {
  const e = validate(state.cur), name = $("#pumpId").value.trim();
  if (!name) e.push("Enter a pump identification.");
  if (e.length) return ($("#errA").innerHTML = e.join("<br>"));
  state.records.push({ ...rec(name, new Date().toISOString().slice(0, 10), ...Object.values(state.cur)), sim: true });
  $("#repSel").value = state.records.length - 1;
  renderAll();
  $("#repSel").value = state.records.length - 1;
  renderReport();
  toast("Assessment saved to this session");
};
$("#resetIn").onclick = () => {
  Object.assign(state.cur, DEMO);
  $$('input[data-g="cur"]').forEach((i) => (i.value = DEMO[i.dataset.k]));
  renderAll();
  toast("Demo inputs loaded");
};
$("#repSel").onchange = renderReport;
$("#price").oninput = renderReport;
$("#print").onclick = () => window.print();

makeCharts();
renderAll();
show(location.hash.slice(1) || "dashboard");
