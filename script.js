"use strict";

const G = 9.81;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const f = (n, d = 3) => Number(n).toFixed(d);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const FIELDS = [
  ["d", "Pipe inner diameter (m)", "0.001"],
  ["X", "Horizontal jet distance X (m)", "0.01"],
  ["Y", "Vertical drop Y (m)", "0.01"],
  ["t", "Test duration (s)", "1"],
  ["fuel", "Fuel consumed (L)", "0.01"],
];
const DEMO = { d: 0.076, X: 0.45, Y: 0.2, t: 60, fuel: 0.25 };
const blank = () => ({ d: NaN, X: NaN, Y: NaN, t: NaN, fuel: NaN });
const KEY = "pumpparakh.realAssessments";
const COMPARE_KEY = "pumpparakh.realComparison";

const loadReal = () => {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(data) ? data : [];
  } catch (e) {
    return [];
  }
};
const saveReal = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(state.records.real));
    return true;
  } catch (e) {
    return false;
  }
};
const loadRealComparison = () => {
  try {
    const data = JSON.parse(localStorage.getItem(COMPARE_KEY));
    if (!data) return { before: blank(), after: blank() };
    const clean = (o) => Object.fromEntries(["d", "X", "Y", "t", "fuel"].map((k) => [k, o && o[k] !== null && o[k] !== undefined && o[k] !== "" ? Number(o[k]) : NaN]));
    return { before: clean(data.before), after: clean(data.after) };
  } catch (e) {
    return { before: blank(), after: blank() };
  }
};
const saveRealComparison = () => {
  try {
    localStorage.setItem(COMPARE_KEY, JSON.stringify({
      before: state.sets.real.before,
      after: state.sets.real.after
    }));
  } catch (e) {
    toast("Browser storage unavailable; comparison is saved for this session only.");
  }
};
const rec = (pump, date, d, X, Y, t, fuel) => ({ mode: "demo", pump, date, d, X, Y, t, fuel });
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);

const savedComparison = loadRealComparison();
const state = {
  mode: "demo",
  sets: {
    demo: {
      cur: { ...DEMO },
      before: { d: 0.076, X: 0.38, Y: 0.2, t: 60, fuel: 0.25 },
      after: { d: 0.076, X: 0.45, Y: 0.2, t: 60, fuel: 0.22 }
    },
    real: { cur: blank(), before: savedComparison.before, after: savedComparison.after },
  },
  records: {
    demo: [
      rec("DEMO-01 · 3-inch diesel", "2026-10-02", 0.076, 0.36, 0.2, 60, 0.26),
      rec("DEMO-02 · 3-inch diesel", "2026-10-09", 0.076, 0.4, 0.2, 60, 0.25),
      rec("DEMO-03 · 4-inch diesel", "2026-10-16", 0.102, 0.3, 0.18, 60, 0.4),
      rec("DEMO-04 · 3-inch diesel", "2026-10-23", 0.076, 0.45, 0.2, 60, 0.25),
      rec("DEMO-05 · 2-inch diesel", "2026-11-04", 0.051, 0.5, 0.22, 60, 0.12),
      rec("DEMO-06 · 3-inch diesel", "2026-11-18", 0.076, 0.42, 0.19, 90, 0.35),
    ],
    real: loadReal(),
  },
};
Object.assign(state, state.sets.demo);

const real = () => state.mode === "real";
const recs = () => state.records[state.mode];
const entered = (o) => Object.values(o).some((v) => Number.isFinite(v));
const label = (r) => r.pump + (r.name ? " · " + r.name : "");

/* ---------- maths ---------- */
function calc(p) {
  const v = p.X * Math.sqrt(G / (2 * p.Y));
  const A = (Math.PI * p.d * p.d) / 4;
  const Q = A * v;
  const V = Q * p.t;
  return { v, A, Q, V, perf: V / p.fuel };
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
const tag = () => real()
  ? '<span class="tag real">IDEALISED ESTIMATE · NOT FIELD-VALIDATED</span>'
  : '<span class="tag">SIMULATED / IDEALISED</span>';

/* ---------- inputs ---------- */
$$("[data-fields]").forEach((box) => {
  const g = box.dataset.fields;
  box.innerHTML = FIELDS.map(([k, lab, step]) =>
    `<label>${lab}<input type="number" inputmode="decimal" step="${step}" data-g="${g}" data-k="${k}" value="${Number.isFinite(state[g][k]) ? state[g][k] : ""}"></label>`
  ).join("");
});

document.addEventListener("input", (e) => {
  const el = e.target;
  if (!el.dataset || !el.dataset.g) return;
  const { g, k } = el.dataset;
  state[g][k] = el.value.trim() === "" ? NaN : parseFloat(el.value);

  if (g === "cur") {
    $$(`input[data-g="cur"][data-k="${k}"]`).forEach((o) => {
      if (o !== el) {
        o.value = el.value;
        o.dataset.t = 1;
      }
    });
  }
  if (real() && (g === "before" || g === "after")) saveRealComparison();
  renderAll();
});

function markBad() {
  $$("input[data-g]").forEach((el) => {
    const p = state[el.dataset.g];
    const untouched = el.value === "" && !el.dataset.t && real();
    const test = { d: 0.1, X: 0.1, Y: 0.1, t: 60, fuel: 1, [el.dataset.k]: p[el.dataset.k] };
    el.classList.toggle("bad", !untouched && validate(test).length > 0);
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
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true, title: { display: true, text: title } } }
  });
  dashChart = new Chart($("#dashChart"), {
    type: "bar",
    data: { labels: [], datasets: [{ data: [], backgroundColor: LIGHT, borderColor: GREEN, borderWidth: 1 }] },
    options: opts("m³ per litre")
  });
  cmpChart = new Chart($("#cmpChart"), {
    type: "bar",
    data: { labels: ["Before repair", "After repair"], datasets: [{ data: [0, 0], backgroundColor: ["#b8d0be", GREEN] }] },
    options: opts("m³ per litre")
  });
}

/* ---------- renderers ---------- */
function renderLive() {
  const c = state.cur;
  const empty = real() && !entered(c);
  const errors = empty ? [] : validate(c);
  $("#errA").innerHTML = $("#errC").innerHTML = errors.join("<br>");
  if (empty || errors.length) {
    $("#liveA").innerHTML = $("#steps").innerHTML =
      `<p class="note">${empty ? "Enter all five measurements to see the calculated performance." : "Fix the highlighted inputs to see a result."}</p>`;
    return;
  }
  const r = calc(c);
  $("#liveA").innerHTML = `<div class="big">${f(r.perf)} m³/L</div>
    <div class="kv"><span>Jet velocity</span><span>${f(r.v)} m/s</span><span>Water flow</span><span>${f(r.Q, 5)} m³/s (${f(r.Q * 3600, 2)} m³/h)</span><span>Water delivered</span><span>${f(r.V)} m³ in ${c.t} s</span></div><p>${tag()}</p>`;
  $("#steps").innerHTML = `<div class="kv">
    <span>Jet velocity</span><span>v = X × √(g / 2Y) = ${c.X} × √(${G} / ${f(2 * c.Y, 2)}) = <b>${f(r.v)} m/s</b></span>
    <span>Pipe area</span><span>A = π × d² / 4 = π × ${c.d}² / 4 = <b>${f(r.A, 6)} m²</b></span>
    <span>Water flow</span><span>Q = A × v = <b>${f(r.Q, 6)} m³/s</b></span>
    <span>Water delivered</span><span>Volume = Q × t = ${f(r.Q, 6)} × ${c.t} = <b>${f(r.V, 4)} m³</b></span>
    <span>Per litre of fuel</span><span>Performance = Volume / fuel = ${f(r.V, 4)} / ${c.fuel} = <b>${f(r.perf)} m³/L</b></span></div>`;
}

function cmp() {
  const b = safe(state.before);
  const a = safe(state.after);
  return { b, a, pct: b && a ? ((a.perf - b.perf) / b.perf) * 100 : null };
}

function renderCompare() {
  const quiet = (o) => real() && !entered(o);
  $("#errB").textContent = quiet(state.before) ? "" : validate(state.before).join(" ");
  $("#errAf").textContent = quiet(state.after) ? "" : validate(state.after).join(" ");
  const { b, a, pct } = cmp();

  if (!b || !a) {
    $("#cmpOut").innerHTML = `<p class="note">${real() ? "Enter valid before-repair and after-repair readings to compare. Your entries will be saved on this device." : "Fix the highlighted inputs to compare."}</p>`;
  } else {
    $("#cmpOut").innerHTML = `<div class="kv"><span>Before</span><b>${f(b.perf)} m³/L</b><span>After</span><b>${f(a.perf)} m³/L</b><span>Difference</span><b class="${pct >= 0 ? "up" : "down"}">${pct >= 0 ? "+" : ""}${f(pct, 1)}%</b></div><p>${real() ? '<span class="tag real">FROM YOUR ENTRIES · IDEALISED, NOT FIELD-VALIDATED</span>' : '<span class="tag">SIMULATED, NOT EXPERIMENTALLY VERIFIED</span>'}</p>`;
  }
  if (cmpChart) {
    cmpChart.data.datasets[0].data = [b ? +f(b.perf) : 0, a ? +f(a.perf) : 0];
    cmpChart.update();
  }
}

function renderDash() {
  const R = recs().filter((r) => r && validate(r).length === 0).map((r) => ({ ...r, perf: calc(r).perf }));
  const pct = cmp().pct;
  $("#k1").textContent = new Set(R.map((r) => r.pump)).size;
  $("#k2").textContent = R.length ? f(R.reduce((s, r) => s + r.perf, 0) / R.length, 2) : "–";
  $("#k3").textContent = R.length;
  $("#k4").textContent = pct === null ? "n/a" : (pct >= 0 ? "+" : "") + f(pct, 1) + "%";
  $("#k4l").textContent = real() ? "Estimated improvement (your before/after entries)" : "Estimated improvement (simulated)";
  $("#hist").innerHTML = R.length
    ? "<tr><th>Date</th><th>Pump</th><th>Location</th><th>m³/L</th><th></th></tr>" +
      R.slice().reverse().slice(0, 6).map((r) => `<tr><td>${esc(r.date)}</td><td>${esc(label(r))}</td><td>${esc(r.loc || "–")}</td><td>${f(r.perf)}</td><td><span class="tag ${real() ? "real" : ""}">${real() ? "FIELD" : "SIM"}</span></td></tr>`).join("")
    : "<tr><td>No assessments saved in this mode yet. Open New assessment, enter your readings and click Save assessment.</td></tr>";

  if (dashChart) {
    dashChart.data.labels = R.map((r) => (real() ? r.pump : r.pump.split(" ")[0]));
    dashChart.data.datasets[0].data = R.map((r) => +f(r.perf));
    dashChart.update();
  }

  const sel = $("#repSel");
  const keep = sel.value;
  sel.innerHTML = R.map((r, i) => `<option value="${i}">${esc(r.date)} · ${esc(label(r))}</option>`).join("");
  if (R.length) {
    sel.value = keep !== "" && Number(keep) < R.length ? keep : String(R.length - 1);
  }
}

function moneyINR(value) {
  return "₹" + Number(value).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function renderReport() {
  const validRecords = recs().filter((r) => r && validate(r).length === 0);
  const r = validRecords[Number($("#repSel").value)];
  if (!r) {
    $("#reportBody").innerHTML = "<p class='note'>No assessment is saved in this mode yet. Save one from New assessment to build a report.</p>";
    return;
  }

  const x = calc(r);
  const { b, a, pct } = cmp();
  const price = Number($("#price").value);
  let savings = "<p>Enter a valid before/after pair and a diesel price to estimate savings.</p>";

  if (b && a && Number.isFinite(price) && price >= 0 && a.perf > b.perf) {
    // Use the unrounded diesel difference for the money calculation.
    const dieselSavedExact = (1000 / b.perf) - (1000 / a.perf);
    const dieselSavedDisplay = f(dieselSavedExact, 2);
    const estimatedSavings = dieselSavedExact * price;
    savings = `<p>Pumping 1,000 m³ of water would need about <b>${dieselSavedDisplay} L less diesel</b> after the repair: ${dieselSavedDisplay} L × ₹${price.toLocaleString("en-IN")}/L = <b>${moneyINR(estimatedSavings)}</b>. This is an illustration from ${real() ? "your before/after entries" : "simulated values"} and an assumed price, not a guaranteed saving.</p>`;
  } else if (b && a && a.perf <= b.perf) {
    savings = "<p>No fuel saving is estimated because the after-repair performance is not higher than the before-repair performance.</p>";
  }

  $("#reportBody").innerHTML = `<h2>PumpParakh assessment report ${real() ? '<span class="tag real">FIELD DATA · IDEALISED ESTIMATE</span>' : '<span class="tag">DEMO · SIMULATED DATA</span>'}</h2>
    <div class="kv">
    <span>Assessment date</span><span>${esc(r.date)}</span>
    <span>Pump</span><span>${esc(r.pump)}</span>
    ${r.name ? `<span>Pump name / type</span><span>${esc(r.name)}</span>` : ""}
    ${r.loc ? `<span>Location</span><span>${esc(r.loc)}</span>` : ""}
    <span>Inputs</span><span>d ${f(r.d, 3)} m, X ${f(r.X, 3)} m, Y ${f(r.Y, 3)} m, ${f(r.t, 0)} s, ${f(r.fuel, 2)} L fuel</span>
    <span>Calculated water flow</span><span>${f(x.Q, 5)} m³/s</span>
    <span>Water per litre of fuel</span><b>${f(x.perf)} m³/L</b>
    <span>Before / after</span><span>${b ? f(b.perf) : "n/a"} → ${a ? f(a.perf) : "n/a"} m³/L${pct === null ? "" : " (" + (pct >= 0 ? "+" : "") + f(pct, 1) + "%)"}</span>
    </div>
    <h2 style="margin-top:1rem">Estimated savings</h2>${savings}
    <p class="note">Method: idealised jet-trajectory calculation assuming a horizontal, freely discharging outlet. Not field-validated. Fuel measurement and testing must be done by a qualified adult mechanic. Report generated ${new Date().toLocaleDateString()}.</p>`;
}

function renderAll() {
  markBad();
  renderLive();
  renderCompare();
  renderDash();
  renderReport();
}

/* ---------- mode ---------- */
function setMode(m) {
  state.mode = m;
  Object.assign(state, state.sets[m]);
  document.body.className = "mode-" + m;
  $$(".modebar button").forEach((b) => b.classList.toggle("on", b.dataset.mode === m));

  $$("input[data-g]").forEach((i) => {
    const v = state[i.dataset.g][i.dataset.k];
    i.value = Number.isFinite(v) ? v : "";
    delete i.dataset.t;
  });

  $("#banner").className = "banner" + (real() ? " real" : "");
  $("#banner").textContent = real()
    ? "REAL FIELD DATA: results come from the readings you enter and are idealised estimates, not field-validated. Saved on this device only."
    : "DEMO MODE: every record and result here is simulated for demonstration. Nothing is experimentally verified.";
  $("#badge").classList.toggle("real", real());
  $("#badgeT").textContent = real() ? "FIELD DATA MODE" : "DEMO MODE";
  $("#badgeS").textContent = real() ? "Your own readings" : "Simulated data only";
  $("#errA").innerHTML = "";
  renderAll();
}

$(".modebar").addEventListener("click", (e) => {
  const button = e.target.closest("button[data-mode]");
  if (button) setMode(button.dataset.mode);
});

/* ---------- actions ---------- */
function toast(message) {
  const t = $("#toast");
  t.textContent = message;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2600);
}
function show(id) {
  if (!$("#" + id)) id = "dashboard";
  $$(".view").forEach((v) => v.classList.toggle("on", v.id === id));
  $$("#nav button").forEach((b) => b.classList.toggle("on", b.dataset.nav === id));
  history.replaceState(null, "", "#" + id);
  window.scrollTo(0, 0);
  [dashChart, cmpChart].forEach((c) => c && c.resize());
}
$("#nav").addEventListener("click", (e) => {
  const button = e.target.closest("button[data-nav]");
  if (button) show(button.dataset.nav);
});

$("#save").onclick = () => {
  const c = state.cur;
  const errors = validate(c);
  let meta;

  if (real()) {
    meta = {
      id: $("#rId").value.trim(),
      name: $("#rName").value.trim(),
      date: $("#rDate").value,
      loc: $("#rLoc").value.trim()
    };
    if (!meta.id) errors.unshift("Enter a Pump ID.");
    if (!meta.name) errors.unshift("Enter the pump name or type.");
    if (!meta.date) errors.unshift("Enter the test date.");
    else if (meta.date > today()) errors.unshift("Test date cannot be in the future.");
    if (!meta.loc) errors.unshift("Enter the location.");
  } else {
    meta = { id: $("#pumpId").value.trim(), date: today() };
    if (!meta.id) errors.unshift("Enter a pump identification.");
  }

  if (errors.length) {
    $$("input[data-g]").forEach((i) => (i.dataset.t = 1));
    markBad();
    $("#errA").innerHTML = errors.join("<br>");
    return;
  }

  const record = {
    mode: state.mode,
    pump: meta.id,
    date: meta.date,
    ...(real() ? { name: meta.name, loc: meta.loc } : {}),
    ...c,
    ...calc(c),
    savedAt: new Date().toISOString()
  };

  recs().push(record);
  const stored = real() ? saveReal() : true;
  renderAll();
  $("#repSel").value = String(recs().length - 1);
  renderReport();
  toast(real()
    ? (stored ? "Assessment saved on this device." : "Saved for this session only; browser storage is unavailable.")
    : "Demo assessment saved for this session.");
};

$("#resetIn").onclick = () => {
  Object.assign(state.cur, DEMO);
  $$('input[data-g="cur"]').forEach((i) => (i.value = DEMO[i.dataset.k]));
  renderAll();
  toast("Demo inputs loaded.");
};

$("#clearIn").onclick = () => {
  Object.assign(state.cur, blank());
  $$('input[data-g="cur"]').forEach((i) => {
    i.value = "";
    delete i.dataset.t;
  });
  ["#rId", "#rName", "#rDate", "#rLoc"].forEach((s) => ($(s).value = ""));
  renderAll();
};

$("#repSel").onchange = renderReport;
$("#price").oninput = renderReport;
$("#print").onclick = () => window.print();

$("#rDate").max = today();
makeCharts();
setMode("demo");
show(location.hash.slice(1) || "dashboard");