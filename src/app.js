// SSStavJi Workspace v3.0 – Paměť (localStorage + Auto-Save 5 min + Auto-Cleanup), Hub & 3 barevné kalkulačky
const STORAGE_CURRENT_KEY = "ssstavji_workspace_current_v3";
const STORAGE_SNAPSHOTS_KEY = "ssstavji_workspace_snapshots_v3";
const MAX_SNAPSHOTS = 5;
const MAX_SNAPSHOT_AGE_MS = 24 * 60 * 60 * 1000; // 24 hodin

const DEFAULT_DATA = {
  version: "3.1.0",
  liveLoads: [
    { code: "A_byt", label: "A – Obytné plochy (byty, pokoje)", qk: 1.50 },
    { code: "A_schod", label: "A – Schodiště", qk: 3.00 },
    { code: "B_kanc", label: "B – Kancelářské plochy", qk: 2.50 },
    { code: "C1_skola", label: "C1 – Školy, kavárny, jídelny", qk: 3.00 },
    { code: "C2_sedadla", label: "C2 – Kina, přednáškové sály", qk: 4.00 },
    { code: "C3_pohyb", label: "C3 – Veřejné prostory, chodby", qk: 5.00 },
    { code: "D1_obchod", label: "D1/D2 – Obchodní plochy", qk: 5.00 },
    { code: "E1_sklad", label: "E1 – Skladovací plochy", qk: 7.50 }
  ],
  snowRegions: [
    { code: "I", label: "I. oblast (0,70 kN/m²)", sk: 0.70 },
    { code: "II", label: "II. oblast (1,00 kN/m²)", sk: 1.00 },
    { code: "III", label: "III. oblast – Jihlava (1,50 kN/m²)", sk: 1.50 },
    { code: "IV", label: "IV. oblast (2,00 kN/m²)", sk: 2.00 },
    { code: "V", label: "V. oblast (2,50 kN/m²)", sk: 2.50 },
    { code: "VI", label: "VI. oblast (3,00 kN/m²)", sk: 3.00 },
    { code: "VII", label: "VII. oblast (4,00 kN/m²)", sk: 4.00 }
  ],
  thermalLayers: [
    { name: "Vnitřní vápenocementová omítka", d: 0.015, lambda: 0.88 },
    { name: "Nosné zdivo VPC 240 mm", d: 0.240, lambda: 0.99 },
    { name: "Tepelná izolace EPS 70F (šedý)", d: 0.180, lambda: 0.032 },
    { name: "Vnější tenkovrstvá silikonová omítka", d: 0.005, lambda: 0.80 }
  ],
  presets: {
    B_podelna: {
      wallType: "Obvodová podélná nosná zeď (Pas B)",
      wallThickness: 0.45, wallHeight: 6.35, wallGamma: 7.40,
      footingWidth: 0.75, footingHeight: 0.60, footingGamma: 23.00,
      rdt: 250, kSafety: 1.10,
      roofWidth: 5.20, roofThickness: 0.40, roofGamma: 9.00, snowRegion: "III",
      floors: [
        { name: "1. NP (nad 1. PP)", slabWidth: 3.20, slabThick: 0.25, slabGamma: 14.0, floorWidth: 2.75, floorThick: 0.15, floorGamma: 12.0, liveCat: "A_byt" },
        { name: "2. NP", slabWidth: 3.20, slabThick: 0.25, slabGamma: 14.0, floorWidth: 2.75, floorThick: 0.10, floorGamma: 12.0, liveCat: "A_byt" }
      ]
    },
    A_podelna: {
      wallType: "Vnitřní podélná nosná zeď (Pas A)",
      wallThickness: 0.25, wallHeight: 6.35, wallGamma: 7.40,
      footingWidth: 0.85, footingHeight: 0.60, footingGamma: 23.00,
      rdt: 250, kSafety: 1.10,
      roofWidth: 4.125, roofThickness: 0.40, roofGamma: 9.00, snowRegion: "III",
      floors: [
        { name: "1. NP (nad 1. PP)", slabWidth: 4.125, slabThick: 0.25, slabGamma: 14.0, floorWidth: 4.125, floorThick: 0.15, floorGamma: 12.0, liveCat: "A_byt" },
        { name: "2. NP", slabWidth: 4.125, slabThick: 0.25, slabGamma: 14.0, floorWidth: 4.125, floorThick: 0.10, floorGamma: 12.0, liveCat: "A_byt" }
      ]
    },
    B_pricna: {
      wallType: "Obvodová příčná nosná zeď (Pas B)",
      wallThickness: 0.45, wallHeight: 6.35, wallGamma: 7.40,
      footingWidth: 0.60, footingHeight: 0.60, footingGamma: 23.00,
      rdt: 250, kSafety: 1.10,
      roofWidth: 3.20, roofThickness: 0.40, roofGamma: 9.00, snowRegion: "III",
      floors: [
        { name: "1. NP (nad 1. PP)", slabWidth: 3.20, slabThick: 0.25, slabGamma: 14.0, floorWidth: 2.75, floorThick: 0.15, floorGamma: 12.0, liveCat: "A_byt" },
        { name: "2. NP", slabWidth: 3.20, slabThick: 0.25, slabGamma: 14.0, floorWidth: 2.75, floorThick: 0.10, floorGamma: 12.0, liveCat: "A_byt" }
      ]
    }
  }
};

let db = JSON.parse(JSON.stringify(DEFAULT_DATA));
let state = JSON.parse(JSON.stringify(db.presets.B_podelna));
let thermalState = JSON.parse(JSON.stringify(db.thermalLayers));
let stairsState = { height: 3000, flights: 2, stepH: 167, width: 1200, landing: 1300 };
let shaftState = { depth: 1200, s1: 200, s2: 200, sub: 100, dist: 1600, fh: 600 };
let activeView = "view-hub";
let isDarkMode = true;

function num(v, fallback = 0) {
  const n = parseFloat(v);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

// --- MEMORY & AUTO-SAVE ENGINE ---
function collectPayload() {
  return {
    savedAt: Date.now(),
    timeLabel: new Date().toLocaleTimeString("cs-CZ", { hour: "2-digit", minute: "2-digit" }),
    activeView,
    isDarkMode,
    meta: {
      author: document.getElementById("metaAuthor").value,
      cls: document.getElementById("metaClass").value,
      project: document.getElementById("metaProject").value,
      title: document.getElementById("metaTitle").value,
      date: document.getElementById("metaDate").value
    },
    state,
    thermalState,
    stairsState,
    shaftState
  };
}

function saveToMemory() {
  try {
    const payload = collectPayload();
    localStorage.setItem(STORAGE_CURRENT_KEY, JSON.stringify(payload));
    document.getElementById("lastSavedTime").textContent = payload.timeLabel;
  } catch (_) {}
}

function createAutoSnapshot(labelPrefix = "Auto") {
  try {
    const payload = collectPayload();
    payload.label = `${labelPrefix} (${payload.timeLabel})`;
    let list = JSON.parse(localStorage.getItem(STORAGE_SNAPSHOTS_KEY) || "[]");
    const now = Date.now();
    // Auto-cleanup: smaž zálohy starší než 24 hodin a drž max 5 nejnovějších
    list = list.filter(item => (now - item.savedAt) < MAX_SNAPSHOT_AGE_MS);
    list.unshift(payload);
    if (list.length > MAX_SNAPSHOTS) list = list.slice(0, MAX_SNAPSHOTS);
    localStorage.setItem(STORAGE_SNAPSHOTS_KEY, JSON.stringify(list));
    renderSnapshots();
  } catch (_) {}
}

function renderSnapshots() {
  const container = document.getElementById("snapshotList");
  let list = [];
  try {
    list = JSON.parse(localStorage.getItem(STORAGE_SNAPSHOTS_KEY) || "[]");
  } catch (_) {}
  if (!list.length) {
    container.innerHTML = `<div style="font-size:10.5px;color:var(--text-muted);padding:4px;">Zatím žádné zálohy</div>`;
    return;
  }
  container.innerHTML = list.map((s, i) => `
    <div class="snapshot-item">
      <span>${s.label}</span>
      <button onclick="restoreSnapshot(${i})">Obnovit</button>
    </div>
  `).join("");
}

window.restoreSnapshot = function(idx) {
  try {
    const list = JSON.parse(localStorage.getItem(STORAGE_SNAPSHOTS_KEY) || "[]");
    if (list[idx]) {
      applyPayload(list[idx]);
      saveToMemory();
    }
  } catch (_) {}
};

function applyPayload(p) {
  if (!p) return;
  if (p.state) state = p.state;
  if (p.thermalState) thermalState = p.thermalState;
  if (p.stairsState) stairsState = p.stairsState;
  if (p.shaftState) shaftState = p.shaftState;
  if (typeof p.isDarkMode === "boolean") {
    isDarkMode = p.isDarkMode;
    document.body.classList.toggle("dark-mode", isDarkMode);
    document.getElementById("btnTheme").textContent = isDarkMode ? "Light Mode" : "Dark Mode";
  }
  if (p.meta) {
    document.getElementById("metaAuthor").value = p.meta.author || "";
    document.getElementById("metaClass").value = p.meta.cls || "";
    document.getElementById("metaProject").value = p.meta.project || "";
    document.getElementById("metaTitle").value = p.meta.title || "";
    document.getElementById("metaDate").value = p.meta.date || new Date().toLocaleDateString("cs-CZ");
    syncStamp();
  }
  // Sync inputs
  document.getElementById("shDepth").value = shaftState.depth;
  document.getElementById("shSlab1").value = shaftState.s1;
  document.getElementById("shSlab2").value = shaftState.s2;
  document.getElementById("shSubbase").value = shaftState.sub;
  document.getElementById("shDist").value = shaftState.dist;
  document.getElementById("shFootingH").value = shaftState.fh;

  document.getElementById("stHeight").value = stairsState.height;
  document.getElementById("stType").value = String(stairsState.flights);
  document.getElementById("stStepH").value = stairsState.stepH;
  document.getElementById("stWidth").value = stairsState.width;
  document.getElementById("stLanding").value = stairsState.landing;

  buildTables();
  calcShaft();
  buildThermalTable();
  calcStairs();
  if (p.activeView) openModule(p.activeView, false);
}

// --- NAVIGATION & MODULE THEMING ---
window.openModule = function(viewId, shouldSave = true) {
  const navBtn = document.querySelector(`.nav-item[data-view="${viewId}"]`);
  if (!navBtn) return;

  activeView = viewId;
  document.querySelectorAll(".nav-item").forEach(b => b.classList.remove("active"));
  navBtn.classList.add("active");

  document.querySelectorAll(".view-section").forEach(s => s.classList.remove("active"));
  document.getElementById(viewId).classList.add("active");

  // Switch accent theme (Green / Red / Blue / Gray)
  document.body.classList.remove("theme-hub", "theme-foundations", "theme-thermal", "theme-stairs");
  document.body.classList.add(navBtn.dataset.theme || "theme-hub");

  document.getElementById("topbarHeading").textContent = navBtn.dataset.title || "Workspace";
  const badgeMap = {
    "view-hub": "WORKSPACE",
    "view-zaklady": "STATIKA • ČSN EN 1991",
    "view-teplo": "STAVEBNÍ FYZIKA • ČSN 73 0540-2",
    "view-schody": "KONSTRUKCE • ČSN 73 4130",
    "view-tabulky": "DATABÁZE NOREM"
  };
  document.getElementById("topbarBadge").textContent = badgeMap[viewId] || "MODUL";
  document.getElementById("globalMetaBar").style.display = (viewId === "view-hub" || viewId === "view-tabulky") ? "none" : "grid";

  if (shouldSave) saveToMemory();
};

document.querySelectorAll(".nav-item").forEach(btn => {
  btn.addEventListener("click", () => openModule(btn.dataset.view));
});

// --- CALCULATIONS ---
function syncStamp() {
  document.getElementById("stampAuthor").textContent = document.getElementById("metaAuthor").value;
  document.getElementById("stampClass").textContent = document.getElementById("metaClass").value;
  document.getElementById("stampProject").textContent = document.getElementById("metaProject").value;
  document.getElementById("stampTitle").textContent = document.getElementById("metaTitle").value;
  document.getElementById("stampDate").textContent = document.getElementById("metaDate").value;
}

function updateSpanPreview() {
  const l1 = num(document.getElementById("spanL1").value, 0);
  const l2 = num(document.getElementById("spanL2").value, 0);
  const w = num(document.getElementById("spanWall").value, 0);
  const bFloor = (l1 / 2) + (l2 / 2);
  const bSlab = bFloor + (l2 === 0 ? w : w / 2);
  document.getElementById("spanResultPreview").textContent = `b_strop = ${bSlab.toFixed(2)} m | b_podlaha = ${bFloor.toFixed(2)} m`;
  return { bSlab, bFloor, w };
}

function renderNormTables() {
  document.getElementById("tableNormLive").innerHTML = db.liveLoads
    .map(c => `<tr><td><strong>${c.code}</strong></td><td>${c.label}</td><td class="num">${c.qk.toFixed(2)}</td></tr>`).join("");
  document.getElementById("tableNormSnow").innerHTML = db.snowRegions
    .map(r => `<tr><td><strong>${r.code}</strong></td><td>${r.label}</td><td class="num">${r.sk.toFixed(2)}</td></tr>`).join("");
}

function buildTables() {
  document.getElementById("activeWallLabel").textContent = state.wallType;
  document.getElementById("inpRdt").value = state.rdt;
  document.getElementById("inpKSafety").value = state.kSafety;

  const permRows = [
    { key: "wall", label: "Svislé nosné zdivo", a: state.wallThickness, b: state.wallHeight, g: state.wallGamma },
    { key: "footing", label: "Základový pas (prostý beton)", a: state.footingWidth, b: state.footingHeight, g: state.footingGamma }
  ];
  state.floors.forEach((f, idx) => {
    permRows.push({ key: `slab_${idx}`, label: `Stropní kce – ${f.name}`, a: f.slabThick, b: f.slabWidth, g: f.slabGamma });
    permRows.push({ key: `floor_${idx}`, label: `Podlaha – ${f.name}`, a: f.floorThick, b: f.floorWidth, g: f.floorGamma });
  });
  permRows.push({ key: "roof", label: "Střešní konstrukce", a: state.roofThickness, b: state.roofWidth, g: state.roofGamma });

  document.getElementById("tbodyPermanent").innerHTML = permRows.map(r => `
    <tr>
      <td>${r.label}</td>
      <td><input type="number" step="0.01" data-p="${r.key}" data-f="a" value="${r.a}"></td>
      <td><input type="number" step="0.05" data-p="${r.key}" data-f="b" value="${r.b}"></td>
      <td><input type="number" step="0.1" data-p="${r.key}" data-f="g" value="${r.g}"></td>
      <td class="num" id="gk_${r.key}">0,00</td>
    </tr>
  `).join("");

  let vHtml = state.floors.map((f, idx) => {
    const opts = db.liveLoads.map(c => `<option value="${c.code}" ${c.code === f.liveCat ? "selected" : ""}>${c.label}</option>`).join("");
    const catObj = db.liveLoads.find(c => c.code === f.liveCat) || db.liveLoads[0];
    return `
      <tr>
        <td>Užitné – ${f.name}</td>
        <td><select data-v="floor_${idx}" data-f="cat">${opts}</select></td>
        <td><input type="number" step="0.05" data-v="floor_${idx}" data-f="w" value="${f.floorWidth}"></td>
        <td class="num" id="qk_unit_floor_${idx}">${catObj.qk.toFixed(2)}</td>
        <td class="num" id="qk_floor_${idx}">0,00</td>
      </tr>
    `;
  }).join("");

  const snowOpts = db.snowRegions.map(r => `<option value="${r.code}" ${r.code === state.snowRegion ? "selected" : ""}>${r.label}</option>`).join("");
  const snowObj = db.snowRegions.find(r => r.code === state.snowRegion) || db.snowRegions[2];
  vHtml += `
    <tr>
      <td>Sníh na střeše</td>
      <td><select data-v="snow" data-f="reg">${snowOpts}</select></td>
      <td><input type="number" step="0.05" data-v="snow" data-f="w" value="${state.roofWidth}"></td>
      <td class="num" id="qk_unit_snow">${snowObj.sk.toFixed(2)}</td>
      <td class="num" id="qk_snow">0,00</td>
    </tr>
  `;
  document.getElementById("tbodyVariable").innerHTML = vHtml;
  recalc();
}

function recalc() {
  state.rdt = Math.max(10, num(document.getElementById("inpRdt").value, 250));
  state.kSafety = Math.max(1, num(document.getElementById("inpKSafety").value, 1.1));

  let gkSum = 0;
  const gWall = state.wallThickness * state.wallHeight * state.wallGamma;
  document.getElementById("gk_wall").textContent = gWall.toFixed(2);
  gkSum += gWall;

  const gFoot = state.footingWidth * state.footingHeight * state.footingGamma;
  document.getElementById("gk_footing").textContent = gFoot.toFixed(2);
  gkSum += gFoot;

  state.floors.forEach((f, idx) => {
    const gSlab = f.slabThick * f.slabWidth * f.slabGamma;
    const gFloor = f.floorThick * f.floorWidth * f.floorGamma;
    document.getElementById(`gk_slab_${idx}`).textContent = gSlab.toFixed(2);
    document.getElementById(`gk_floor_${idx}`).textContent = gFloor.toFixed(2);
    gkSum += gSlab + gFloor;
  });

  const gRoof = state.roofThickness * state.roofWidth * state.roofGamma;
  document.getElementById("gk_roof").textContent = gRoof.toFixed(2);
  gkSum += gRoof;

  const gdSum = gkSum * 1.35;
  document.getElementById("sumGk").textContent = `${gkSum.toFixed(2)} kN`;
  document.getElementById("sumGd").textContent = `${gdSum.toFixed(2)} kN`;

  let qkSum = 0;
  state.floors.forEach((f, idx) => {
    const catObj = db.liveLoads.find(c => c.code === f.liveCat) || db.liveLoads[0];
    const qVal = f.floorWidth * catObj.qk;
    document.getElementById(`qk_unit_floor_${idx}`).textContent = catObj.qk.toFixed(2);
    document.getElementById(`qk_floor_${idx}`).textContent = qVal.toFixed(2);
    qkSum += qVal;
  });

  const snowObj = db.snowRegions.find(r => r.code === state.snowRegion) || db.snowRegions[2];
  const qSnow = state.roofWidth * snowObj.sk;
  document.getElementById("qk_unit_snow").textContent = snowObj.sk.toFixed(2);
  document.getElementById("qk_snow").textContent = qSnow.toFixed(2);
  qkSum += qSnow;

  const qdSum = qkSum * 1.50;
  document.getElementById("sumQk").textContent = `${qkSum.toFixed(2)} kN`;
  document.getElementById("sumQd").textContent = `${qdSum.toFixed(2)} kN`;

  const fd = gdSum + qdSum;
  const bMin = (state.kSafety * fd) / state.rdt;
  const bDesign = Math.max(0.4, Math.ceil(bMin * 20) / 20);

  document.getElementById("kpiFd").textContent = `${fd.toFixed(2)} kN`;
  document.getElementById("kpiBMin").textContent = `${bMin.toFixed(3)} m`;
  document.getElementById("kpiBDesign").textContent = `${bDesign.toFixed(2)} m`;

  drawBuildingSvg(bDesign);
}

function drawBuildingSvg(bDesign) {
  const svg = document.getElementById("svgSection");
  const nFloors = state.floors.length;
  const baseY = 215;
  const floorH = Math.min(38, 130 / Math.max(1, nFloors));
  const wallX = 140;
  const wallW = 22;
  const footW = Math.max(44, Math.min(105, bDesign * 80));

  let floorsSvg = "";
  for (let i = 0; i < nFloors; i++) {
    const y = baseY - 28 - (i + 1) * floorH;
    floorsSvg += `<rect x="${wallX}" y="${y}" width="200" height="7" fill="#76B82A" stroke="#1E3F1C"/><text x="${wallX + 206}" y="${y + 6}" font-size="9.5" fill="#76B82A" font-weight="bold">${state.floors[i].name}</text>`;
  }
  const roofY = baseY - 28 - nFloors * floorH;
  svg.innerHTML = `
    <rect x="${wallX - (footW - wallW)/2}" y="${baseY - 28}" width="${footW}" height="28" fill="#9AA0A6" stroke="#333537"/>
    <rect x="${wallX}" y="${roofY}" width="${wallW}" height="${baseY - 28 - roofY}" fill="#D7CCC8" stroke="#333537"/>
    ${floorsSvg}
    <polygon points="${wallX - 15},${roofY} ${wallX + 110},${roofY - 32} ${wallX + 225},${roofY}" fill="rgba(118,184,42,0.2)" stroke="#76B82A" stroke-width="1.5"/>
    <text x="${wallX + wallW/2}" y="${baseY + 16}" text-anchor="middle" font-size="11.5" font-weight="bold" fill="#76B82A">Návrh pasu b = ${bDesign.toFixed(2)} m</text>
  `;
}

function calcShaft() {
  shaftState.depth = num(document.getElementById("shDepth").value, 1200);
  shaftState.s1 = num(document.getElementById("shSlab1").value, 200);
  shaftState.s2 = num(document.getElementById("shSlab2").value, 200);
  shaftState.sub = num(document.getElementById("shSubbase").value, 100);
  shaftState.dist = num(document.getElementById("shDist").value, 1600);
  shaftState.fh = num(document.getElementById("shFootingH").value, 600);

  const totalShaftBottom = shaftState.depth + shaftState.s1 + shaftState.s2 + shaftState.sub;
  const diffH = totalShaftBottom - shaftState.fh;
  const box = document.getElementById("shaftStatusBox");

  if (diffH <= shaftState.dist) {
    box.className = "status-ok";
    box.innerHTML = `VYHOVUJE (Úhel ≤ 45°): Δh = ${diffH} mm ≤ vzdálenost a = ${shaftState.dist} mm.`;
  } else {
    box.className = "status-warn";
    box.innerHTML = `NEVYHOVUJE (Úhel > 45°): Δh = ${diffH} mm > ${shaftState.dist} mm. Prohloubit pas o min. ${diffH - shaftState.dist} mm!`;
  }
}

// --- THERMAL MODULE (RED) ---
function buildThermalTable() {
  document.getElementById("tbodyThermal").innerHTML = thermalState.map((l, idx) => `
    <tr>
      <td><input type="text" data-th="${idx}" data-f="name" value="${l.name}"></td>
      <td><input type="number" step="0.005" data-th="${idx}" data-f="d" value="${l.d}"></td>
      <td><input type="number" step="0.005" data-th="${idx}" data-f="lambda" value="${l.lambda}"></td>
      <td class="num" id="th_r_${idx}">0,000</td>
      <td class="no-print"><button class="btn" data-th-del="${idx}" style="padding:2px 7px;">×</button></td>
    </tr>
  `).join("");
  recalcThermal();
}

function recalcThermal() {
  let rLayers = 0;
  let totalD = 0;
  thermalState.forEach((l, idx) => {
    const r = l.lambda > 0 ? l.d / l.lambda : 0;
    const cell = document.getElementById(`th_r_${idx}`);
    if (cell) cell.textContent = r.toFixed(3);
    rLayers += r;
    totalD += l.d;
  });
  const rt = 0.17 + rLayers;
  const uVal = rt > 0 ? 1 / rt : 0;
  document.getElementById("sumRT").textContent = `${rt.toFixed(3)} m²·K/W`;
  document.getElementById("kpiUVal").textContent = uVal.toFixed(3);

  const box = document.getElementById("thermalStatusBox");
  if (uVal <= 0.25) {
    box.className = "status-ok";
    box.innerHTML = `VYHOVUJE S REZERVOU: U = ${uVal.toFixed(3)} W/(m²·K) ≤ Urec,20 = 0,250 W/(m²·K).`;
  } else if (uVal <= 0.30) {
    box.className = "status-ok";
    box.innerHTML = `VYHOVUJE NORME ČSN 73 0540-2: U = ${uVal.toFixed(3)} W/(m²·K) ≤ UN,20 = 0,300 W/(m²·K).`;
  } else {
    box.className = "status-warn";
    box.innerHTML = `NEVYHOVUJE: U = ${uVal.toFixed(3)} W/(m²·K) > UN,20 = 0,300 W/(m²·K). Zvětši tloušťku izolace!`;
  }

  // Draw wall layers SVG
  const svg = document.getElementById("svgThermal");
  let xCursor = 60;
  const maxW = 340;
  const scale = totalD > 0 ? maxW / totalD : 500;
  const colors = ["#9AA0A6", "#B0BEC5", "#F28B82", "#D93025", "#8AB4F8"];
  let rects = "";
  thermalState.forEach((l, i) => {
    const w = Math.max(8, l.d * scale);
    rects += `<rect x="${xCursor}" y="30" width="${w}" height="100" fill="${colors[i % colors.length]}" stroke="#1F1F1F" opacity="0.85"/>`;
    xCursor += w;
  });
  svg.innerHTML = `
    <text x="30" y="85" text-anchor="middle" font-size="10" fill="#F28B82" font-weight="bold">INT +21°C</text>
    ${rects}
    <text x="${xCursor + 30}" y="85" text-anchor="middle" font-size="10" fill="#8AB4F8" font-weight="bold">EXT −15°C</text>
    <text x="230" y="152" text-anchor="middle" font-size="11" fill="#F28B82" font-weight="bold">Celková tl. stěny = ${(totalD * 1000).toFixed(0)} mm</text>
  `;
}

// --- STAIRS MODULE (REVIT BLUE) ---
function calcStairs() {
  stairsState.height = Math.max(500, num(document.getElementById("stHeight").value, 3000));
  stairsState.flights = parseInt(document.getElementById("stType").value, 10) || 2;
  stairsState.stepH = Math.max(100, num(document.getElementById("stStepH").value, 167));
  stairsState.width = Math.max(600, num(document.getElementById("stWidth").value, 1200));
  stairsState.landing = Math.max(600, num(document.getElementById("stLanding").value, 1300));

  let n = Math.round(stairsState.height / stairsState.stepH);
  if (stairsState.flights === 2 && n % 2 !== 0) n += 1; // sudý počet pro symetrická ramena
  const hReal = stairsState.height / n;
  const bReal = Math.round(630 - 2 * hReal); // Lehmannův vzorec 2h + b = 630 mm
  const stepsPerFlight = stairsState.flights === 2 ? n / 2 : n;
  const flightRun = (stepsPerFlight - 1) * bReal;
  const angleDeg = (Math.atan(hReal / bReal) * 180) / Math.PI;
  const lehmann = 2 * hReal + bReal;

  document.getElementById("kpiStairN").textContent = `${n} st.`;
  document.getElementById("kpiStairSplit").textContent = stairsState.flights === 2 ? `2 ramena × ${stepsPerFlight} st.` : `1 rameno × ${n} st.`;
  document.getElementById("kpiStairHB").textContent = `${hReal.toFixed(1)} × ${bReal}`;
  document.getElementById("kpiStairLehmann").textContent = `2h + b = ${lehmann.toFixed(0)} mm`;
  document.getElementById("kpiStairLen").textContent = `${flightRun} mm`;
  document.getElementById("kpiStairAngle").textContent = `Sklon α = ${angleDeg.toFixed(1)}°`;

  const box = document.getElementById("stairsStatusBox");
  const okWidth = stairsState.width >= 1100 && stairsState.landing >= stairsState.width;
  const okStep = hReal >= 150 && hReal <= 180 && bReal >= 260;

  if (okWidth && okStep) {
    box.className = "status-ok";
    box.innerHTML = `VYHOVUJE ČSN 73 4130: Stupeň ${hReal.toFixed(1)} / ${bReal} mm, šířka ramene ${stairsState.width} mm, podesta ${stairsState.landing} mm.`;
  } else {
    box.className = "status-warn";
    box.innerHTML = `POZOR NA NORMATIVNÍ LIMITY: Zkontroluj šířku ramene (min. 1100 mm), podestu (≥ šířka ramene) nebo rozměry stupně (h 150–180 mm, b ≥ 260 mm).`;
  }

  // Draw Revit-blue stairs section SVG
  const svg = document.getElementById("svgStairs");
  const drawSteps = Math.min(12, stepsPerFlight);
  const dx = 220 / drawSteps;
  const dy = 135 / drawSteps;
  let pts = `50,185 `;
  let cx = 50, cy = 185;
  for (let i = 0; i < drawSteps; i++) {
    cy -= dy;
    pts += `${cx.toFixed(1)},${cy.toFixed(1)} `;
    if (i < drawSteps - 1) {
      cx += dx;
      pts += `${cx.toFixed(1)},${cy.toFixed(1)} `;
    }
  }
  pts += `${(cx + 85).toFixed(1)},${cy.toFixed(1)} ${(cx + 85).toFixed(1)},${(cy + 18).toFixed(1)} ${(cx).toFixed(1)},${(cy + 18).toFixed(1)} 75,185`;

  svg.innerHTML = `
    <polygon points="${pts}" fill="rgba(138, 180, 248, 0.22)" stroke="#8AB4F8" stroke-width="2"/>
    <line x1="50" y1="196" x2="${cx.toFixed(1)}" y2="196" stroke="#8AB4F8" stroke-width="1.5"/>
    <text x="${(50 + cx)/2}" y="211" text-anchor="middle" font-size="10.5" fill="#8AB4F8" font-weight="bold">Půdorysná délka L = ${flightRun} mm</text>
    <text x="${cx + 42}" y="${cy - 8}" text-anchor="middle" font-size="10" fill="#8AB4F8" font-weight="bold">Podesta ${stairsState.landing} mm</text>
  `;
}

// --- EVENT LISTENERS ---
document.getElementById("btnTheme").addEventListener("click", () => {
  isDarkMode = !isDarkMode;
  document.body.classList.toggle("dark-mode", isDarkMode);
  document.getElementById("btnTheme").textContent = isDarkMode ? "Light Mode" : "Dark Mode";
  saveToMemory();
});

document.getElementById("btnManualSnapshot").addEventListener("click", () => createAutoSnapshot("Ruční"));

document.getElementById("btnResetMemory").addEventListener("click", () => {
  localStorage.removeItem(STORAGE_CURRENT_KEY);
  localStorage.removeItem(STORAGE_SNAPSHOTS_KEY);
  location.reload();
});

document.querySelectorAll(".preset-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".preset-btn").forEach(b => b.classList.remove("btn-accent"));
    btn.classList.add("btn-accent");
    state = JSON.parse(JSON.stringify(db.presets[btn.dataset.preset]));
    buildTables();
    saveToMemory();
  });
});

document.getElementById("btnApplySpan").addEventListener("click", () => {
  const { bSlab, bFloor, w } = updateSpanPreview();
  state.wallThickness = w;
  state.floors.forEach(f => { f.slabWidth = +bSlab.toFixed(3); f.floorWidth = +bFloor.toFixed(3); });
  buildTables();
  saveToMemory();
});

document.getElementById("btnAddFloor").addEventListener("click", () => {
  const n = state.floors.length + 1;
  const last = state.floors[state.floors.length - 1] || { slabWidth: 3.2, slabThick: 0.25, slabGamma: 14, floorWidth: 2.75, floorThick: 0.1, floorGamma: 12, liveCat: "A_byt" };
  state.floors.push({ ...last, name: `${n}. NP` });
  state.wallHeight = +(state.wallHeight + 3.0).toFixed(2);
  buildTables();
  saveToMemory();
});

document.getElementById("btnRemoveFloor").addEventListener("click", () => {
  if (state.floors.length > 1) {
    state.floors.pop();
    state.wallHeight = Math.max(3.0, +(state.wallHeight - 3.0).toFixed(2));
    buildTables();
    saveToMemory();
  }
});

document.getElementById("btnAddLayer").addEventListener("click", () => {
  thermalState.push({ name: "Nová vrstva", d: 0.05, lambda: 0.04 });
  buildThermalTable();
  saveToMemory();
});

document.addEventListener("click", e => {
  if (e.target.dataset.thDel !== undefined) {
    const idx = +e.target.dataset.thDel;
    if (thermalState.length > 1) {
      thermalState.splice(idx, 1);
      buildThermalTable();
      saveToMemory();
    }
  }
});

document.addEventListener("input", e => {
  const t = e.target;
  if (t.id && t.id.startsWith("meta")) { syncStamp(); saveToMemory(); return; }
  if (t.id && t.id.startsWith("span")) { updateSpanPreview(); return; }

  if (t.dataset.p) {
    const val = num(t.value, 0);
    const k = t.dataset.p, f = t.dataset.f;
    if (k === "wall") { if (f === "a") state.wallThickness = val; if (f === "b") state.wallHeight = val; if (f === "g") state.wallGamma = val; }
    else if (k === "footing") { if (f === "a") state.footingWidth = val; if (f === "b") state.footingHeight = val; if (f === "g") state.footingGamma = val; }
    else if (k === "roof") { if (f === "a") state.roofThickness = val; if (f === "b") state.roofWidth = val; if (f === "g") state.roofGamma = val; }
    else if (k.startsWith("slab_")) { const i = +k.split("_")[1]; if (f === "a") state.floors[i].slabThick = val; if (f === "b") state.floors[i].slabWidth = val; if (f === "g") state.floors[i].slabGamma = val; }
    else if (k.startsWith("floor_")) { const i = +k.split("_")[1]; if (f === "a") state.floors[i].floorThick = val; if (f === "b") state.floors[i].floorWidth = val; if (f === "g") state.floors[i].floorGamma = val; }
    recalc();
  } else if (t.dataset.v) {
    const k = t.dataset.v, f = t.dataset.f;
    if (k === "snow") { if (f === "reg") state.snowRegion = t.value; if (f === "w") state.roofWidth = num(t.value, 0); }
    else if (k.startsWith("floor_")) { const i = +k.split("_")[1]; if (f === "cat") state.floors[i].liveCat = t.value; if (f === "w") state.floors[i].floorWidth = num(t.value, 0); }
    recalc();
  } else if (t.dataset.th !== undefined) {
    const i = +t.dataset.th, f = t.dataset.f;
    if (f === "name") thermalState[i].name = t.value;
    else thermalState[i][f] = num(t.value, 0);
    recalcThermal();
  } else if (t.id === "inpRdt" || t.id === "inpKSafety") {
    recalc();
  } else if (t.id && t.id.startsWith("sh")) {
    calcShaft();
  } else if (t.id && t.id.startsWith("st")) {
    calcStairs();
  }
  saveToMemory();
});

// File export/import (.ssj & JSON)
function downloadJsonFile(dataObj, filename) {
  const dataUri = "data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(dataObj, null, 2));
  const a = document.createElement("a");
  a.setAttribute("href", dataUri);
  a.setAttribute("download", filename);
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

document.getElementById("btnSaveProj").addEventListener("click", () => {
  const payload = collectPayload();
  const safeAuthor = (payload.meta.author || "vypocet").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "_");
  downloadJsonFile(payload, `projekt_ssstavji_${safeAuthor}.ssj`);
});

document.getElementById("inputLoadProj").addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      applyPayload(JSON.parse(ev.target.result));
      saveToMemory();
    } catch (_) {
      alert("Neplatný soubor projektu (.ssj).");
    }
  };
  reader.readAsText(file);
});

document.getElementById("btnExportJson").addEventListener("click", () => {
  downloadJsonFile(db, `ssstavji_tabulky_v${db.version}.json`);
});

document.getElementById("inputImportJson").addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      const parsed = JSON.parse(ev.target.result);
      if (parsed.liveLoads && parsed.snowRegions) {
        db = parsed;
        renderNormTables();
        buildTables();
      }
    } catch (_) {
      alert("Chyba při načítání JSON souboru.");
    }
  };
  reader.readAsText(file);
});

function runBootSplash() {
  const splash = document.getElementById("cad-splash");
  const s1 = document.getElementById("splash-stage-1");
  const s2 = document.getElementById("splash-stage-2");
  if (!splash || !s1 || !s2) return;

  // 1. Černo -> Fade in logo školy (po 150 ms)
  setTimeout(() => s1.classList.add("visible"), 150);

  // 2. Fade out logo školy (po 1450 ms)
  setTimeout(() => s1.classList.remove("visible"), 1450);

  // 3. Fade in "Powered by Gemini" + logo Gemini (po 2050 ms)
  setTimeout(() => s2.classList.add("visible"), 2050);

  // 4. Fade out Gemini & odhalení pracovního prostředí (po 3350 ms)
  setTimeout(() => s2.classList.remove("visible"), 3350);
  setTimeout(() => splash.classList.add("hidden"), 3900);
}

(async function init() {
  runBootSplash();
  document.getElementById("metaDate").value = new Date().toLocaleDateString("cs-CZ");
  syncStamp();

  // Restore last session from localStorage memory
  try {
    const saved = localStorage.getItem(STORAGE_CURRENT_KEY);
    if (saved) {
      applyPayload(JSON.parse(saved));
    } else {
      renderNormTables();
      buildTables();
      calcShaft();
      buildThermalTable();
      calcStairs();
    }
  } catch (_) {
    renderNormTables();
    buildTables();
    calcShaft();
    buildThermalTable();
    calcStairs();
  }

  renderNormTables();
  updateSpanPreview();
  renderSnapshots();

  // Auto-save snapshot every 5 minutes (300 000 ms) with auto-cleanup
  setInterval(() => createAutoSnapshot("Auto 5m"), 5 * 60 * 1000);
})();
