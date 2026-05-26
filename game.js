const SAVE_KEY = "choromi-idle-camp-v1";

const resourceInfo = {
  wood: { label: "나무", icon: "🪵" },
  stone: { label: "돌", icon: "🪨" },
  food: { label: "식량", icon: "🍖" },
  ore: { label: "광석", icon: "⛏️" },
  coin: { label: "코인", icon: "🪙" },
};

const buildingDefs = {
  campfire: {
    name: "모닥불",
    desc: "직접 채집량과 일꾼 생산량을 조금 올린다.",
    cost: lvl => ({ wood: 25 + lvl * 35, stone: 10 + lvl * 18 }),
  },
  storehouse: {
    name: "창고",
    desc: "나무, 돌, 식량 저장 한도를 크게 늘린다.",
    cost: lvl => ({ wood: 55 + lvl * 65, stone: 25 + lvl * 35 }),
  },
  foragerHut: {
    name: "채집꾼 쉼터",
    desc: "식량 자동 생산 기반 시설. 채집꾼 효율도 좋아진다.",
    cost: lvl => ({ wood: 40 + lvl * 55, food: 18 + lvl * 18 }),
  },
  lumberCamp: {
    name: "벌목장",
    desc: "나무 자동 생산 기반 시설. 벌목꾼 효율도 좋아진다.",
    cost: lvl => ({ wood: 75 + lvl * 80, stone: 20 + lvl * 25 }),
  },
  quarry: {
    name: "채석장",
    desc: "돌과 광석 자동 생산 기반 시설. 광부 효율도 좋아진다.",
    cost: lvl => ({ wood: 110 + lvl * 95, stone: 55 + lvl * 55, food: 25 + lvl * 20 }),
  },
  market: {
    name: "교역소",
    desc: "남는 기본 자원을 코인으로 바꿀 수 있다.",
    cost: lvl => ({ wood: 120 + lvl * 120, stone: 80 + lvl * 80, ore: 10 + lvl * 12 }),
  },
};

const workerDefs = {
  forager: {
    name: "채집꾼",
    desc: "초당 식량을 생산한다.",
    cost: n => ({ food: 18 + n * 12, wood: 14 + n * 9 }),
    needs: "foragerHut",
  },
  lumberjack: {
    name: "벌목꾼",
    desc: "초당 나무를 생산한다.",
    cost: n => ({ wood: 32 + n * 18, food: 16 + n * 10 }),
    needs: "lumberCamp",
  },
  miner: {
    name: "광부",
    desc: "초당 돌과 광석을 생산한다.",
    cost: n => ({ wood: 48 + n * 22, stone: 32 + n * 18, food: 22 + n * 12 }),
    needs: "quarry",
  },
};

const upgradeDefs = {
  tools: {
    name: "좋은 도구",
    desc: "직접 행동 획득량 +35%",
    max: 12,
    cost: lvl => ({ coin: 12 + lvl * lvl * 8, wood: 22 + lvl * 18 }),
  },
  training: {
    name: "일꾼 훈련",
    desc: "모든 일꾼 생산량 +20%",
    max: 12,
    cost: lvl => ({ coin: 18 + lvl * lvl * 10, food: 25 + lvl * 18 }),
  },
  preservation: {
    name: "보존 기술",
    desc: "오프라인 보상 한도 +2시간, 저장 한도 +10%",
    max: 5,
    cost: lvl => ({ coin: 35 + lvl * lvl * 18, stone: 32 + lvl * 24, ore: 5 + lvl * 4 }),
  },
};

function freshState() {
  return {
    resources: { wood: 0, stone: 0, food: 0, ore: 0, coin: 0 },
    buildings: Object.fromEntries(Object.keys(buildingDefs).map(key => [key, 0])),
    workers: Object.fromEntries(Object.keys(workerDefs).map(key => [key, 0])),
    upgrades: Object.fromEntries(Object.keys(upgradeDefs).map(key => [key, 0])),
    expeditionCooldown: 0,
    logs: ["야영지가 만들어졌다. 우선 나무, 돌, 식량을 모아보자."],
    lastSave: Date.now(),
  };
}

let state = loadGame();
let lastTick = performance.now();

const $ = selector => document.querySelector(selector);
const resourcesEl = $("#resources");
const buildingsEl = $("#buildings");
const workersEl = $("#workers");
const upgradesEl = $("#upgrades");
const logEl = $("#log");
const toastEl = $("#toast");
const saveStatusEl = $("#saveStatus");

function loadGame() {
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) return freshState();

  try {
    const saved = JSON.parse(raw);
    const base = freshState();
    const merged = {
      ...base,
      ...saved,
      resources: { ...base.resources, ...saved.resources },
      buildings: { ...base.buildings, ...saved.buildings },
      workers: { ...base.workers, ...saved.workers },
      upgrades: { ...base.upgrades, ...saved.upgrades },
    };

    const secondsAway = Math.max(0, (Date.now() - (merged.lastSave || Date.now())) / 1000);
    const capped = Math.min(secondsAway, getOfflineCapSeconds(merged));
    if (capped >= 10) {
      applyProduction(merged, capped);
      addLog(merged, `오프라인 ${formatTime(capped)} 보상 적용 완료.`);
    }
    merged.lastSave = Date.now();
    return merged;
  } catch {
    return freshState();
  }
}

function saveGame() {
  state.lastSave = Date.now();
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  saveStatusEl.textContent = `저장됨 ${new Date().toLocaleTimeString("ko-KR")}`;
}

function getCapacity(s = state) {
  const base = 100 + s.buildings.storehouse * 150;
  const bonus = 1 + s.upgrades.preservation * 0.1;
  return Math.floor(base * bonus);
}

function getOfflineCapSeconds(s = state) {
  return (4 + s.upgrades.preservation * 2) * 60 * 60;
}

function getManualAmount() {
  return (1 + state.upgrades.tools * 0.35) * (1 + state.buildings.campfire * 0.1);
}

function getWorkerMultiplier(s = state) {
  return (1 + s.upgrades.training * 0.2) * (1 + s.buildings.campfire * 0.05);
}

function getRates(s = state) {
  const mult = getWorkerMultiplier(s);
  return {
    wood: (s.workers.lumberjack * 0.22 + s.buildings.lumberCamp * 0.08) * (1 + s.buildings.lumberCamp * 0.08) * mult,
    stone: (s.workers.miner * 0.18 + s.buildings.quarry * 0.08) * (1 + s.buildings.quarry * 0.08) * mult,
    food: (s.workers.forager * 0.25 + s.buildings.foragerHut * 0.1) * (1 + s.buildings.foragerHut * 0.08) * mult,
    ore: (s.workers.miner * 0.025 + s.buildings.quarry * 0.015) * (1 + s.buildings.quarry * 0.05) * mult,
    coin: 0,
  };
}

function addResource(key, amount, s = state) {
  const cappedResources = ["wood", "stone", "food"];
  if (cappedResources.includes(key)) {
    s.resources[key] = Math.min(getCapacity(s), s.resources[key] + amount);
  } else {
    s.resources[key] += amount;
  }
}

function applyProduction(s, seconds) {
  const rates = getRates(s);
  for (const [key, rate] of Object.entries(rates)) {
    addResource(key, rate * seconds, s);
  }
  s.expeditionCooldown = Math.max(0, s.expeditionCooldown - seconds);
}

function canAfford(cost) {
  return Object.entries(cost).every(([key, value]) => state.resources[key] >= value);
}

function spend(cost) {
  if (!canAfford(cost)) return false;
  for (const [key, value] of Object.entries(cost)) state.resources[key] -= value;
  return true;
}

function formatCost(cost) {
  return Object.entries(cost)
    .map(([key, value]) => `${resourceInfo[key].icon} ${resourceInfo[key].label} <strong>${Math.ceil(value)}</strong>`)
    .join(" · ");
}

function formatNumber(value) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 10_000) return `${(value / 1_000).toFixed(1)}K`;
  return Math.floor(value).toLocaleString("ko-KR");
}

function formatRate(value) {
  if (value <= 0) return "+0 /초";
  return `+${value.toFixed(value < 1 ? 2 : 1)} /초`;
}

function formatTime(seconds) {
  seconds = Math.ceil(seconds);
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}시간 ${m}분`;
  if (m > 0) return `${m}분 ${s}초`;
  return `${s}초`;
}

function addLog(targetState, text) {
  targetState.logs.unshift(text);
  targetState.logs = targetState.logs.slice(0, 9);
}

function toast(text) {
  toastEl.textContent = text;
  toastEl.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => toastEl.classList.remove("show"), 1300);
}

function gather(key, label) {
  const amount = getManualAmount();
  addResource(key, amount);

  if (Math.random() < 0.04) {
    addResource("coin", 1);
    toast(`${label} ${amount.toFixed(1)} 획득! 작은 코인도 발견했다.`);
  } else {
    toast(`${label} ${amount.toFixed(1)} 획득!`);
  }
  render();
}

function buyBuilding(key) {
  const def = buildingDefs[key];
  const lvl = state.buildings[key];
  const cost = def.cost(lvl);
  if (!spend(cost)) return toast("자원이 부족해.");
  state.buildings[key] += 1;
  addLog(state, `${def.name} Lv.${state.buildings[key]} 완성.`);
  toast(`${def.name} 건설 완료!`);
  render();
}

function hireWorker(key) {
  const def = workerDefs[key];
  if (state.buildings[def.needs] <= 0) return toast(`${buildingDefs[def.needs].name}이 먼저 필요해.`);
  const cost = def.cost(state.workers[key]);
  if (!spend(cost)) return toast("자원이 부족해.");
  state.workers[key] += 1;
  addLog(state, `${def.name} ${state.workers[key]}명째 고용.`);
  toast(`${def.name} 고용 완료!`);
  render();
}

function buyUpgrade(key) {
  const def = upgradeDefs[key];
  const lvl = state.upgrades[key];
  if (lvl >= def.max) return toast("이미 최대 레벨이야.");
  const cost = def.cost(lvl);
  if (!spend(cost)) return toast("자원이 부족해.");
  state.upgrades[key] += 1;
  addLog(state, `${def.name} Lv.${state.upgrades[key]} 연구 완료.`);
  toast(`${def.name} 업그레이드!`);
  render();
}

function sendExpedition() {
  const cost = { food: 30, wood: 30 };
  if (state.expeditionCooldown > 0) return toast("탐사대가 아직 복귀하지 않았어.");
  if (!spend(cost)) return toast("탐사 비용이 부족해.");

  state.expeditionCooldown = 60;
  const coin = 18 + Math.floor(Math.random() * 28) + state.buildings.market * 3;
  const ore = 4 + Math.floor(Math.random() * 10) + state.buildings.quarry;
  const stone = 10 + Math.floor(Math.random() * 18);
  addResource("coin", coin);
  addResource("ore", ore);
  addResource("stone", stone);
  addLog(state, `탐사 성공: 코인 ${coin}, 광석 ${ore}, 돌 ${stone} 획득.`);
  toast("탐사 성공!");
  render();
}

function sellBundle() {
  if (state.buildings.market <= 0) return toast("교역소가 먼저 필요해.");
  const cost = { wood: 20, stone: 20, food: 20 };
  if (!spend(cost)) return toast("판매할 기본 자원이 부족해.");
  const gain = 10 + state.buildings.market * 2;
  addResource("coin", gain);
  addLog(state, `교역으로 코인 ${gain} 획득.`);
  toast(`코인 ${gain} 획득!`);
  render();
}

function renderResources() {
  const capacity = getCapacity();
  const rates = getRates();
  resourcesEl.innerHTML = Object.keys(resourceInfo).map(key => {
    const cappedText = ["wood", "stone", "food"].includes(key) ? ` / ${formatNumber(capacity)}` : "";
    return `
      <article class="resource-card">
        <div class="name"><span>${resourceInfo[key].icon} ${resourceInfo[key].label}</span><span>${cappedText}</span></div>
        <div class="amount">${formatNumber(state.resources[key])}</div>
        <div class="rate">${formatRate(rates[key])}</div>
      </article>
    `;
  }).join("");
}

function renderBuildings() {
  buildingsEl.innerHTML = Object.entries(buildingDefs).map(([key, def]) => {
    const lvl = state.buildings[key];
    const cost = def.cost(lvl);
    return `
      <article class="item">
        <div class="item-head">
          <div class="item-title">${def.name}</div>
          <div class="item-level">Lv.${lvl}</div>
        </div>
        <div class="item-desc">${def.desc}</div>
        <div class="item-cost">필요: ${formatCost(cost)}</div>
        <button data-buy-building="${key}" ${canAfford(cost) ? "" : "disabled"}>건설/강화</button>
      </article>
    `;
  }).join("");
}

function renderWorkers() {
  workersEl.innerHTML = Object.entries(workerDefs).map(([key, def]) => {
    const count = state.workers[key];
    const cost = def.cost(count);
    const locked = state.buildings[def.needs] <= 0;
    return `
      <article class="item">
        <div class="item-head">
          <div class="item-title">${def.name}</div>
          <div class="item-level">${count}명</div>
        </div>
        <div class="item-desc">${locked ? `${buildingDefs[def.needs].name} 필요.` : def.desc}</div>
        <div class="item-cost">필요: ${formatCost(cost)}</div>
        <button data-hire-worker="${key}" ${!locked && canAfford(cost) ? "" : "disabled"}>고용</button>
      </article>
    `;
  }).join("");
}

function renderUpgrades() {
  const marketAction = state.buildings.market > 0
    ? `<article class="item"><div class="item-title">교역</div><div class="item-desc">나무 20, 돌 20, 식량 20을 코인으로 교환한다.</div><button data-sell-bundle>교역하기</button></article>`
    : "";

  upgradesEl.innerHTML = Object.entries(upgradeDefs).map(([key, def]) => {
    const lvl = state.upgrades[key];
    const done = lvl >= def.max;
    const cost = done ? {} : def.cost(lvl);
    return `
      <article class="item">
        <div class="item-head">
          <div class="item-title">${def.name}</div>
          <div class="item-level">Lv.${lvl}/${def.max}</div>
        </div>
        <div class="item-desc">${def.desc}</div>
        <div class="item-cost">${done ? "최대 레벨" : `필요: ${formatCost(cost)}`}</div>
        <button data-buy-upgrade="${key}" ${!done && canAfford(cost) ? "" : "disabled"}>연구</button>
      </article>
    `;
  }).join("") + marketAction;
}

function renderLog() {
  logEl.innerHTML = state.logs.map(item => `<li>${item}</li>`).join("");
}

function renderExpedition() {
  const btn = $("#expeditionBtn");
  const timer = $("#expeditionTimer");
  btn.disabled = state.expeditionCooldown > 0 || !canAfford({ food: 30, wood: 30 });
  timer.textContent = state.expeditionCooldown > 0
    ? `다음 탐사 가능: ${formatTime(state.expeditionCooldown)}`
    : "탐사 가능";
}

function render() {
  renderResources();
  renderBuildings();
  renderWorkers();
  renderUpgrades();
  renderLog();
  renderExpedition();
}

function tick(now) {
  const delta = Math.min(1, (now - lastTick) / 1000);
  lastTick = now;
  applyProduction(state, delta);
  renderResources();
  renderExpedition();
  requestAnimationFrame(tick);
}

document.body.addEventListener("click", event => {
  const target = event.target.closest("button");
  if (!target) return;

  const action = target.dataset.action;
  if (action === "gatherWood") gather("wood", "나무");
  if (action === "gatherStone") gather("stone", "돌");
  if (action === "gatherFood") gather("food", "식량");

  if (target.dataset.buyBuilding) buyBuilding(target.dataset.buyBuilding);
  if (target.dataset.hireWorker) hireWorker(target.dataset.hireWorker);
  if (target.dataset.buyUpgrade) buyUpgrade(target.dataset.buyUpgrade);
  if (target.dataset.sellBundle !== undefined) sellBundle();
});

$("#expeditionBtn").addEventListener("click", sendExpedition);
$("#saveBtn").addEventListener("click", () => { saveGame(); toast("저장 완료!"); });
$("#resetBtn").addEventListener("click", () => {
  if (!confirm("정말 초기화할까? 저장된 진행도가 삭제돼.")) return;
  localStorage.removeItem(SAVE_KEY);
  state = freshState();
  saveGame();
  render();
  toast("초기화 완료");
});

window.addEventListener("beforeunload", saveGame);
setInterval(saveGame, 5000);
render();
requestAnimationFrame(tick);
