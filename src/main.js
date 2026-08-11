const STORAGE_KEY = "chronobound-life";
const API = "/api";

const els = {
  setup: document.querySelector("#setup"),
  game: document.querySelector("#game"),
  form: document.querySelector("#setup-form"),
  difficulty: document.querySelector("#difficulty"),
  locale: document.querySelector("#locale"),
  seed: document.querySelector("#seed"),
  lifeId: document.querySelector("#life-id"),
  locationTitle: document.querySelector("#location-title"),
  dateLine: document.querySelector("#date-line"),
  weatherLine: document.querySelector("#weather-line"),
  statusPill: document.querySelector("#status-pill"),
  meters: document.querySelector("#meters"),
  inventory: document.querySelector("#inventory-list"),
  knownWorld: document.querySelector("#known-world"),
  narrative: document.querySelector("#narrative"),
  actions: document.querySelector("#actions"),
  freeformInput: document.querySelector("#freeform-input"),
  freeformButton: document.querySelector("#freeform-button"),
  assessTab: document.querySelector("#assess-tab"),
  chronicleTab: document.querySelector("#chronicle-tab"),
  logTab: document.querySelector("#log-tab"),
  canvas: document.querySelector("#scene-canvas"),
  saveButton: document.querySelector("#save-button"),
  newLifeButton: document.querySelector("#new-life-button"),
  tabs: [...document.querySelectorAll(".tab")],
};

let state = null;

boot();

async function boot() {
  try {
    const sessionId = localStorage.getItem(STORAGE_KEY);
    const active = await apiGet(`/state${sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : ""}`);
    if (active.projection) {
      state = active.projection;
      showGame();
      render();
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }

  els.form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const result = await apiPost("/life", {
      difficulty: els.difficulty.value,
      locale: els.locale.value,
      seed: els.seed.value,
    });
    state = result.projection;
    localStorage.setItem(STORAGE_KEY, result.sessionId);
    showGame();
    render();
  });

  els.freeformButton.addEventListener("click", () => {
    act(null, els.freeformInput.value);
    els.freeformInput.value = "";
  });

  els.freeformInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      act(null, els.freeformInput.value);
      els.freeformInput.value = "";
    }
  });

  els.newLifeButton.addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY);
    state = null;
    els.game.classList.add("hidden");
    els.setup.classList.remove("hidden");
  });

  els.saveButton.addEventListener("click", () => {
    els.saveButton.textContent = "Saved";
    window.setTimeout(() => {
      els.saveButton.textContent = "Save";
    }, 900);
  });

  els.difficulty.addEventListener("change", async () => {
    if (!state) return;
    const result = await apiPost("/difficulty", {
      sessionId: localStorage.getItem(STORAGE_KEY),
      difficulty: els.difficulty.value,
    });
    state = result.projection;
    render();
  });

  els.tabs.forEach((tab) => {
    tab.addEventListener("click", () => selectTab(tab.dataset.tab));
  });
}

function showGame() {
  els.setup.classList.add("hidden");
  els.game.classList.remove("hidden");
}

async function act(actionKey, freeform = "") {
  if (!state) return;
  const result = await apiPost("/action", {
    sessionId: localStorage.getItem(STORAGE_KEY),
    actionKey,
    freeform,
  });
  state = result.projection;
  render();
}

function render() {
  const projection = state;
  els.difficulty.value = projection.difficulty;
  els.locale.value = projection.locale;
  els.lifeId.textContent = projection.lifeId;
  els.locationTitle.textContent = projection.locationName;
  els.dateLine.textContent = projection.dateLabel;
  els.weatherLine.textContent = projection.weatherLabel;
  els.statusPill.textContent = projection.alive ? (projection.mixedDifficulty ? "Mixed difficulty" : "Alive") : "Dead";
  els.statusPill.classList.toggle("dead", !projection.alive);

  renderScene(projection);
  renderMeters(projection.metrics);
  renderInventory(projection.inventory);
  renderKnownWorld(projection);
  renderNarrative(projection.lastResolution);
  renderActions(projection);
  renderAssess(projection);
  renderChronicle(projection);
  renderLog(projection);
}

function renderMeters(metrics) {
  const order = [
    ["hydration", "Hydration", false],
    ["hunger", "Hunger", false],
    ["warmth", "Warmth", false],
    ["fatigue", "Fatigue", true],
    ["wounds", "Wounds", true],
    ["trust", "Trust", false],
    ["language", "Language", false],
    ["foothold", "Foothold", false],
  ];

  els.meters.replaceChildren(...order.map(([key, label, inverse]) => {
    const value = Math.round(metrics[key]);
    const dangerValue = inverse ? 100 - value : value;
    const row = document.createElement("div");
    row.className = "meter";
    row.innerHTML = `
      <div class="meter-label"><span>${label}</span><span>${value}</span></div>
      <div class="meter-track"><div class="meter-fill"></div></div>
    `;
    const fill = row.querySelector(".meter-fill");
    fill.style.width = `${value}%`;
    fill.classList.toggle("warning", dangerValue < 42);
    fill.classList.toggle("danger", dangerValue < 24);
    return row;
  }));
}

function renderInventory(inventory) {
  els.inventory.replaceChildren(...inventory.map((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    return li;
  }));
}

function renderKnownWorld(projection) {
  const facts = [
    ["Terrain", projection.facts.terrain],
    ["Language", projection.facts.language],
    ["Power", projection.facts.polity],
    ["Threat", projection.facts.threat],
  ];
  const nodes = [];
  facts.forEach(([label, value]) => {
    const dt = document.createElement("dt");
    dt.textContent = label;
    const dd = document.createElement("dd");
    dd.textContent = value;
    nodes.push(dt, dd);
  });
  els.knownWorld.replaceChildren(...nodes);
}

function renderNarrative(resolution) {
  const title = document.createElement("h3");
  title.textContent = resolution.title;
  const paragraphs = resolution.paragraphs.map((text) => {
    const p = document.createElement("p");
    p.textContent = text;
    return p;
  });
  const mechanical = document.createElement("ul");
  mechanical.className = "plain-list";
  resolution.mechanical.slice(0, 5).forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    mechanical.append(li);
  });
  els.narrative.replaceChildren(title, ...paragraphs, mechanical);
}

function renderActions(projection) {
  const buttons = projection.availableActions.map((action) => {
    const button = document.createElement("button");
    button.className = "action-card";
    button.type = "button";
    button.innerHTML = `<strong>${action.label}</strong><span>${action.detail}</span>`;
    button.addEventListener("click", () => act(action.key));
    return button;
  });

  if (!projection.alive) {
    const button = document.createElement("button");
    button.className = "action-card";
    button.type = "button";
    button.innerHTML = "<strong>Begin New Life</strong><span>Generate a fresh seed and a different opening.</span>";
    button.addEventListener("click", () => els.newLifeButton.click());
    buttons.push(button);
  }

  els.actions.replaceChildren(...buttons);
  els.freeformInput.disabled = !projection.alive;
  els.freeformButton.disabled = !projection.alive;
}

function renderAssess(projection) {
  const items = projection.assessment.map(([title, body]) => {
    const item = document.createElement("div");
    item.className = "assessment-item";
    item.innerHTML = `<strong>${title}</strong><span>${body}</span>`;
    return item;
  });
  const wrap = document.createElement("div");
  wrap.className = "assessment";
  wrap.append(...items);
  els.assessTab.replaceChildren(wrap);
}

function renderChronicle(projection) {
  const entries = projection.chronicle.length ? projection.chronicle : [{ day: 1, hour: 0, text: "No major events recorded yet." }];
  els.chronicleTab.replaceChildren(...entries.map((entry) => {
    const li = document.createElement("li");
    li.textContent = `Day ${entry.day}: ${entry.text}`;
    return li;
  }));
}

function renderLog(projection) {
  els.logTab.replaceChildren(...projection.eventLog.map((event) => {
    const li = document.createElement("li");
    li.textContent = `${event.id} ${event.type} D${event.day} H${event.hour}`;
    return li;
  }));
}

function selectTab(name) {
  els.tabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.tab === name));
  for (const tabName of ["assess", "chronicle", "log"]) {
    document.querySelector(`#${tabName}-tab`).classList.toggle("hidden", tabName !== name);
  }
}

function renderScene(projection) {
  const ctx = els.canvas.getContext("2d");
  const width = els.canvas.width;
  const height = els.canvas.height;
  const key = projection.facts.terrain + projection.weatherLabel;
  const hue = hash(key) % 360;
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, `hsl(${(hue + 185) % 360} 42% 68%)`);
  sky.addColorStop(0.58, `hsl(${(hue + 150) % 360} 36% 78%)`);
  sky.addColorStop(1, `hsl(${(hue + 70) % 360} 28% 56%)`);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  drawSun(ctx, width, projection.dateLabel.includes("night") ? 0.16 : 0.78);
  drawHills(ctx, width, height, hue);
  drawGround(ctx, width, height, hue);
  drawHuman(ctx, width * 0.18, height * 0.72, projection.alive);
  drawSettlement(ctx, width * 0.72, height * 0.62, projection.metrics.trust);
}

async function apiGet(path) {
  const response = await fetch(`${API}${path}`);
  if (!response.ok) throw new Error(`Request failed: ${response.status}`);
  return response.json();
}

async function apiPost(path, body) {
  const response = await fetch(`${API}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`Request failed: ${response.status}`);
  return response.json();
}

function drawSun(ctx, width, light) {
  ctx.fillStyle = light < 0.3 ? "rgba(235, 242, 238, 0.62)" : "rgba(246, 197, 96, 0.85)";
  ctx.beginPath();
  ctx.arc(width * 0.82, 78, 42, 0, Math.PI * 2);
  ctx.fill();
}

function drawHills(ctx, width, height, hue) {
  ctx.fillStyle = `hsl(${(hue + 34) % 360} 28% 38%)`;
  ctx.beginPath();
  ctx.moveTo(0, height * 0.52);
  for (let x = 0; x <= width; x += 90) {
    ctx.lineTo(x, height * (0.45 + 0.08 * Math.sin(x * 0.013)));
  }
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = `hsl(${(hue + 88) % 360} 24% 31%)`;
  ctx.beginPath();
  ctx.moveTo(0, height * 0.64);
  for (let x = 0; x <= width; x += 70) {
    ctx.lineTo(x, height * (0.58 + 0.05 * Math.cos(x * 0.018)));
  }
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();
}

function drawGround(ctx, width, height, hue) {
  ctx.fillStyle = `hsl(${(hue + 112) % 360} 25% 27%)`;
  ctx.fillRect(0, height * 0.68, width, height * 0.32);
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 9; i += 1) {
    const y = height * (0.72 + i * 0.035);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(width * 0.3, y - 32, width * 0.62, y + 22, width, y - 8);
    ctx.stroke();
  }
}

function drawHuman(ctx, x, y, alive) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = alive ? "#1f2b2d" : "#5a322d";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, -62, 17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -44);
  ctx.lineTo(0, 8);
  ctx.moveTo(0, -28);
  ctx.lineTo(-28, -8);
  ctx.moveTo(0, -28);
  ctx.lineTo(24, -10);
  ctx.moveTo(0, 8);
  ctx.lineTo(-22, 48);
  ctx.moveTo(0, 8);
  ctx.lineTo(24, 48);
  ctx.stroke();
  ctx.restore();
}

function drawSettlement(ctx, x, y, trust) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = trust > 20 ? "rgba(255,250,230,0.82)" : "rgba(45,36,30,0.58)";
  for (let i = 0; i < 4; i += 1) {
    const bx = i * 54;
    ctx.fillRect(bx, 0, 42, 54);
    ctx.beginPath();
    ctx.moveTo(bx - 4, 0);
    ctx.lineTo(bx + 21, -24);
    ctx.lineTo(bx + 46, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function hash(input) {
  let h = 0;
  for (let i = 0; i < input.length; i += 1) {
    h = Math.imul(31, h) + input.charCodeAt(i) | 0;
  }
  return Math.abs(h);
}
