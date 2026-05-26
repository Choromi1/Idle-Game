const SAVE_KEY = "moon-bunny-idle-save-v1";

const fmt = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 0 });
const shortFmt = new Intl.NumberFormat("ko-KR", { notation: "compact", maximumFractionDigits: 1 });

const zones = [
  { min: 1, name: "달빛 숲", enemies: ["🦇 밤박쥐", "🦊 그림자 여우", "🍄 몽환 버섯"] },
  { min: 21, name: "별가루 언덕", enemies: ["🦉 별부엉이", "🦂 수정 전갈", "🦌 은빛 사슴"] },
  { min: 51, name: "운석 황야", enemies: ["🪨 운석 골렘", "🐺 공허 늑대", "🧿 떠도는 눈"] },
  { min: 91, name: "월식 성채", enemies: ["🛡️ 달그림자 기사", "🐉 월식룡", "👑 검은 왕관"] },
];

const bosses = ["🌘 초승달 파수꾼", "🌗 반달 수문장", "🌕 만월의 거인", "☄️ 별추락 야수", "👑 월식 여왕"];

const grades = [
  { name: "일반", mult: 1, color: "grade-0", chance: 0.56 },
  { name: "희귀", mult: 2, color: "grade-1", chance: 0.28 },
  { name: "영웅", mult: 4, color: "grade-2", chance: 0.12 },
  { name: "전설", mult: 8, color: "grade-3", chance: 0.035 },
  { name: "신화", mult: 15, color: "grade-4", chance: 0.005 },
];

const defaultState = () => ({
  version: 1,
  createdAt: Date.now(),
  lastSaved: Date.now(),
  gold: 120,
  moonStone: 60,
  starDust: 0,
  level: 1,
  xp: 0,
  hp: 100,
  stage: 1,
  bestStage: 1,
  kills: 0,
  bossKills: 0,
  manualHits: 0,
  skillCasts: 0,
  gearDraws: 0,
  upgradeBuys: 0,
  deaths: 0,
  shield: 0,
  cooldowns: { arc: 0, rain: 0, shield: 0 },
  autoSkill: true,
  upgrades: { blade: 0, training: 0, vitality: 0, crit: 0, greed: 0, recovery: 0 },
  skills: { arc: 1, rain: 1, shield: 1 },
  gear: { weapon: { grade: 0, level: 1 }, armor: { grade: 0, level: 1 }, charm: { grade: 0, level: 1 } },
  questsClaimed: {},
});

let state = load();
let enemy = createEnemy(state.stage);
let attackTimer = 0;
let enemyAttackTimer = 0;
let saveTimer = 0;
let renderTimer = 0;
let gpmSamples = [];
let lastTick = performance.now();

const $ = (id) => document.getElementById(id);
const els = {
  gold: $("gold"), moonStone: $("moonStone"), starDust: $("starDust"), bestStage: $("bestStage"),
  heroHpFill: $("heroHpFill"), heroHpText: $("heroHpText"), heroSubtitle: $("heroSubtitle"),
  attackStat: $("attackStat"), speedStat: $("speedStat"), critStat: $("critStat"), goldBonusStat: $("goldBonusStat"),
  zoneName: $("zoneName"), stageTitle: $("stageTitle"), enemySprite: $("enemySprite"), enemyName: $("enemyName"),
  enemyHpFill: $("enemyHpFill"), enemyHpText: $("enemyHpText"), killsText: $("killsText"), bossKillsText: $("bossKillsText"),
  gpmText: $("gpmText"), growthList: $("growthList"), skillList: $("skillList"), gearGrid: $("gearGrid"), questList: $("questList"),
  combatLog: $("combatLog"), damageFloats: $("damageFloats"), heroSprite: $("heroSprite"), autoSkillToggle: $("autoSkillToggle"),
  saveStatus: $("saveStatus"), bossToggleBtn: $("bossToggleBtn"),
};

function load() {
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) return defaultState();
  try { return deepMerge(defaultState(), JSON.parse(raw)); }
  catch { return defaultState(); }
}

function deepMerge(base, patch) {
  for (const [key, value] of Object.entries(patch || {})) {
    if (value && typeof value === "object" && !Array.isArray(value)) base[key] = deepMerge(base[key] ?? {}, value);
    else base[key] = value;
  }
  return base;
}

function save(manual = false) {
  state.lastSaved = Date.now();
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  els.saveStatus.textContent = manual ? "수동 저장 완료" : "자동 저장 완료";
}

function getZone(stage) { return [...zones].reverse().find((zone) => stage >= zone.min) || zones[0]; }
function isBossStage(stage) { return stage % 10 === 0; }

function createEnemy(stage) {
  const boss = isBossStage(stage);
  const zone = getZone(stage);
  const enemyLabel = boss ? bosses[Math.floor(stage / 10) % bosses.length] : zone.enemies[stage % zone.enemies.length];
  const hp = Math.round(42 * Math.pow(stage, 1.52) * (boss ? 5.2 : 1));
  const atk = Math.round(3 + Math.pow(stage, 1.18) * (boss ? 1.9 : 1));
  const [emoji, ...nameParts] = enemyLabel.split(" ");
  return { stage, boss, emoji, name: nameParts.join(" "), maxHp: hp, hp, attack: atk };
}

function totalStats() {
  const weapon = state.gear.weapon, armor = state.gear.armor, charm = state.gear.charm;
  const weaponPower = grades[weapon.grade].mult * weapon.level * 9;
  const armorPower = grades[armor.grade].mult * armor.level * 58;
  const charmPower = grades[charm.grade].mult * charm.level;
  const attack = Math.round(10 + state.level * 2.8 + state.upgrades.blade * 7 + weaponPower);
  const maxHp = Math.round(120 + state.level * 24 + state.upgrades.vitality * 42 + armorPower);
  const speed = Math.min(3.4, 1 + state.upgrades.training * 0.035 + charmPower * 0.012);
  const critChance = Math.min(0.72, 0.06 + state.upgrades.crit * 0.014 + charmPower * 0.004);
  const critDamage = 1.65 + state.upgrades.crit * 0.018;
  const goldBonus = 1 + state.upgrades.greed * 0.13 + charmPower * 0.035;
  const regen = 1.5 + state.upgrades.recovery * 1.1 + state.level * 0.08;
  const dps = attack * speed * (1 + critChance * (critDamage - 1));
  return { attack, maxHp, speed, critChance, critDamage, goldBonus, regen, dps };
}

function xpNeed() { return Math.round(80 * Math.pow(state.level, 1.42)); }
function gainXp(amount) {
  state.xp += amount;
  let leveled = false;
  while (state.xp >= xpNeed()) { state.xp -= xpNeed(); state.level += 1; state.hp = totalStats().maxHp; leveled = true; }
  if (leveled) addLog(`레벨 업! Lv.${state.level} 달성`);
}

function rewardFor(stage, boss = false) {
  const stats = totalStats();
  const gold = Math.round((14 * Math.pow(stage, 1.22) + 5) * stats.goldBonus * (boss ? 4.2 : 1));
  const xp = Math.round((10 + stage * 4.5) * (boss ? 2.4 : 1));
  const dust = boss ? Math.max(2, Math.floor(stage / 7)) : Math.random() < 0.18 ? 1 : 0;
  const stone = boss ? Math.max(3, Math.floor(stage / 10) + 2) : Math.random() < 0.035 ? 1 : 0;
  return { gold, xp, dust, stone };
}

function damageEnemy(baseMult = 1, source = "attack") {
  if (enemy.hp <= 0 || state.hp <= 0) return;
  const stats = totalStats();
  const variance = 0.88 + Math.random() * 0.24;
  const crit = Math.random() < stats.critChance;
  const damage = Math.max(1, Math.round(stats.attack * baseMult * variance * (crit ? stats.critDamage : 1)));
  enemy.hp = Math.max(0, enemy.hp - damage);
  showDamage(damage, crit); pulseEnemy();
  if (source === "manual") { state.manualHits += 1; pulseHero(); }
  if (enemy.hp <= 0) defeatEnemy();
}

function enemyAttack() {
  if (enemy.hp <= 0 || state.hp <= 0) return;
  const stats = totalStats();
  let incoming = enemy.attack;
  if (state.shield > 0) { const blocked = Math.min(state.shield, incoming); state.shield -= blocked; incoming -= blocked; }
  if (incoming > 0) state.hp = Math.max(0, state.hp - incoming);
  if (state.hp <= 0) {
    state.deaths += 1;
    state.hp = Math.ceil(stats.maxHp * 0.55);
    state.stage = Math.max(1, state.stage - 1);
    enemy = createEnemy(state.stage);
    addLog("토끼가 쓰러져 한 스테이지 뒤에서 재정비합니다.");
  }
}

function defeatEnemy() {
  const reward = rewardFor(enemy.stage, enemy.boss);
  state.gold += reward.gold; state.starDust += reward.dust; state.moonStone += reward.stone; state.kills += 1;
  if (enemy.boss) { state.bossKills += 1; addLog(`보스 격파! 골드 ${fmt.format(reward.gold)}, 월석 ${reward.stone} 획득`); }
  gainXp(reward.xp); showReward(`+${shortFmt.format(reward.gold)} 골드`);
  const previousStage = state.stage;
  state.stage += 1; state.bestStage = Math.max(state.bestStage, state.stage); enemy = createEnemy(state.stage);
  gpmSamples.push({ t: Date.now(), gold: reward.gold });
  gpmSamples = gpmSamples.filter((sample) => Date.now() - sample.t < 60000);
  if (Math.floor(previousStage / 10) !== Math.floor(state.stage / 10)) addLog(`새 구역 진입: ${getZone(state.stage).name}`);
}

function castSkill(skillKey, manual = false) {
  if (state.cooldowns[skillKey] > 0 || state.hp <= 0) return false;
  const stats = totalStats();
  if (skillKey === "arc") { damageEnemy(2.2 + state.skills.arc * 0.34, "skill"); state.cooldowns.arc = Math.max(1.2, 6.5 - state.skills.arc * 0.08); addLog("초승달 참격!"); }
  if (skillKey === "rain") {
    const hits = 3 + Math.floor(state.skills.rain / 5);
    for (let i = 0; i < hits; i += 1) setTimeout(() => damageEnemy(0.82 + state.skills.rain * 0.065, "skill"), i * 115);
    state.cooldowns.rain = Math.max(2.2, 10 - state.skills.rain * 0.11); addLog("별비가 쏟아집니다.");
  }
  if (skillKey === "shield") { const shieldAmount = Math.round(stats.maxHp * (0.18 + state.skills.shield * 0.018)); state.shield = Math.max(state.shield, shieldAmount); state.hp = Math.min(stats.maxHp, state.hp + Math.round(stats.maxHp * 0.08)); state.cooldowns.shield = Math.max(5, 14 - state.skills.shield * 0.12); addLog(`보호막 ${fmt.format(shieldAmount)} 생성`); }
  state.skillCasts += 1; if (manual) pulseHero(); return true;
}

function doAutoSkills() {
  if (!state.autoSkill || state.hp <= 0) return;
  if (state.hp / totalStats().maxHp < 0.45) castSkill("shield");
  if (enemy.boss && enemy.hp / enemy.maxHp > 0.18) castSkill("rain");
  castSkill("arc");
}

const growthUpgrades = [
  { key: "blade", title: "달빛 검술", desc: (level) => `공격력 증가 · 현재 Lv.${level}`, cost: (level) => Math.round(65 * Math.pow(1.19, level)) },
  { key: "training", title: "토끼식 연타 수련", desc: (level) => `공격 속도 증가 · 현재 Lv.${level}`, cost: (level) => Math.round(90 * Math.pow(1.22, level)) },
  { key: "vitality", title: "달떡 체력단련", desc: (level) => `최대 HP 증가 · 현재 Lv.${level}`, cost: (level) => Math.round(75 * Math.pow(1.2, level)) },
  { key: "crit", title: "별빛 급소 노리기", desc: (level) => `치명타 확률/피해 증가 · 현재 Lv.${level}`, cost: (level) => Math.round(120 * Math.pow(1.24, level)) },
  { key: "greed", title: "황금 당근 부적", desc: (level) => `골드 획득량 증가 · 현재 Lv.${level}`, cost: (level) => Math.round(100 * Math.pow(1.23, level)) },
  { key: "recovery", title: "달샘 회복술", desc: (level) => `초당 HP 회복 증가 · 현재 Lv.${level}`, cost: (level) => Math.round(110 * Math.pow(1.21, level)) },
];

const skillMeta = [
  { key: "arc", title: "초승달 참격", desc: (level) => `강한 단일 피해 · 현재 Lv.${level}` },
  { key: "rain", title: "별비", desc: (level) => `연속 타격 스킬 · 현재 Lv.${level}` },
  { key: "shield", title: "달빛 보호막", desc: (level) => `보호막과 회복 · 현재 Lv.${level}` },
];
function skillCost(level) { return Math.round(18 * Math.pow(1.27, level - 1)); }

function buyUpgrade(key) {
  const item = growthUpgrades.find((upgrade) => upgrade.key === key);
  if (!item) return;
  const cost = item.cost(state.upgrades[key]);
  if (state.gold < cost) { addLog("골드가 부족합니다."); return; }
  state.gold -= cost; state.upgrades[key] += 1; state.upgradeBuys += 1; state.hp = Math.min(state.hp, totalStats().maxHp); renderAll();
}
function buySkill(key) {
  const cost = skillCost(state.skills[key]);
  if (state.starDust < cost) { addLog("별가루가 부족합니다."); return; }
  state.starDust -= cost; state.skills[key] += 1; state.upgradeBuys += 1; renderAll();
}

function drawGear() {
  if (state.moonStone < 30) { addLog("월석이 부족합니다. 보스를 잡거나 임무 보상을 받으세요."); return; }
  state.moonStone -= 30; state.gearDraws += 1;
  const type = ["weapon", "armor", "charm"][Math.floor(Math.random() * 3)];
  const gradeIndex = rollGrade(); const current = state.gear[type]; const typeName = gearTypeName(type); const grade = grades[gradeIndex];
  if (gradeIndex > current.grade) { state.gear[type] = { grade: gradeIndex, level: 1 }; addLog(`${grade.name} ${typeName} 획득! 장비가 교체되었습니다.`); }
  else if (gradeIndex === current.grade) { current.level += 1; addLog(`${grade.name} ${typeName} 중복 획득! Lv.${current.level}`); }
  else { const dust = (gradeIndex + 1) * 6; state.starDust += dust; addLog(`낮은 등급 ${typeName} 분해: 별가루 ${dust} 획득`); }
  renderAll();
}
function rollGrade() { const r = Math.random(); let acc = 0; for (let i = 0; i < grades.length; i += 1) { acc += grades[i].chance; if (r <= acc) return i; } return 0; }

function quests() {
  return [
    { id: "stage10", title: "첫 번째 보스에게 도전", desc: "스테이지 10에 도달하기", current: Math.min(state.bestStage, 10), target: 10, reward: { moonStone: 80, starDust: 25 } },
    { id: "kill50", title: "밤의 몬스터 사냥꾼", desc: "몬스터 50마리 처치", current: state.kills, target: 50, reward: { gold: 1800, starDust: 30 } },
    { id: "boss5", title: "보스 러시 입문", desc: "보스 5마리 처치", current: state.bossKills, target: 5, reward: { moonStone: 160, starDust: 80 } },
    { id: "manual100", title: "직접 베기의 맛", desc: "달빛 베기 100회 사용", current: state.manualHits, target: 100, reward: { gold: 2200, moonStone: 45 } },
    { id: "skill40", title: "달빛 마법 숙련", desc: "스킬 40회 사용", current: state.skillCasts, target: 40, reward: { starDust: 120 } },
    { id: "draw10", title: "장비 소환 맛보기", desc: "장비 10회 소환", current: state.gearDraws, target: 10, reward: { moonStone: 100, starDust: 70 } },
  ];
}
function claimQuest(id) {
  const quest = quests().find((item) => item.id === id);
  if (!quest || state.questsClaimed[id] || quest.current < quest.target) return;
  state.questsClaimed[id] = true; state.gold += quest.reward.gold || 0; state.moonStone += quest.reward.moonStone || 0; state.starDust += quest.reward.starDust || 0;
  addLog(`임무 완료: ${quest.title}`); renderAll();
}

function applyOfflineRewards() {
  const elapsed = Math.max(0, Math.floor((Date.now() - state.lastSaved) / 1000));
  const capped = Math.min(elapsed, 8 * 60 * 60);
  if (capped < 45) return;
  const stats = totalStats(); const killSeconds = Math.max(2.5, enemy.maxHp / Math.max(1, stats.dps)); const estimatedKills = Math.floor(capped / killSeconds * 0.72);
  if (estimatedKills <= 0) return;
  let gold = 0, xp = 0, dust = 0, stone = 0, simulatedStage = state.stage;
  for (let i = 0; i < Math.min(estimatedKills, 5000); i += 1) { const boss = isBossStage(simulatedStage); const reward = rewardFor(simulatedStage, boss); gold += reward.gold; xp += reward.xp; dust += reward.dust; stone += reward.stone; simulatedStage += 1; }
  state.gold += gold; state.starDust += dust; state.moonStone += stone; state.kills += estimatedKills; state.stage += estimatedKills; state.bestStage = Math.max(state.bestStage, state.stage); gainXp(xp); enemy = createEnemy(state.stage);
  addLog(`오프라인 ${Math.floor(capped / 60)}분 보상: ${shortFmt.format(gold)} 골드, ${estimatedKills}킬`);
}

function renderAll() { renderResources(); renderHero(); renderEnemy(); renderGrowth(); renderSkills(); renderGear(); renderQuests(); }
function renderResources() {
  els.gold.textContent = shortFmt.format(state.gold); els.moonStone.textContent = shortFmt.format(state.moonStone); els.starDust.textContent = shortFmt.format(state.starDust); els.bestStage.textContent = fmt.format(state.bestStage);
  els.killsText.textContent = shortFmt.format(state.kills); els.bossKillsText.textContent = fmt.format(state.bossKills);
  els.gpmText.textContent = shortFmt.format(gpmSamples.reduce((sum, sample) => sum + sample.gold, 0));
}
function renderHero() {
  const stats = totalStats(); state.hp = Math.min(state.hp, stats.maxHp);
  els.heroHpFill.style.width = `${Math.max(0, state.hp / stats.maxHp) * 100}%`; els.heroHpText.textContent = `${fmt.format(Math.ceil(state.hp))} / ${fmt.format(stats.maxHp)}`;
  els.heroSubtitle.textContent = `Lv. ${state.level} · 경험치 ${Math.floor((state.xp / xpNeed()) * 100)}%`;
  els.attackStat.textContent = fmt.format(stats.attack); els.speedStat.textContent = `${stats.speed.toFixed(2)}/s`; els.critStat.textContent = `${Math.round(stats.critChance * 100)}%`; els.goldBonusStat.textContent = `+${Math.round((stats.goldBonus - 1) * 100)}%`;
  els.autoSkillToggle.checked = state.autoSkill;
  for (const key of Object.keys(state.cooldowns)) { const cdEl = $(`${key}Cd`); if (cdEl) cdEl.textContent = state.cooldowns[key] <= 0 ? "준비됨" : `${state.cooldowns[key].toFixed(1)}s`; }
}
function renderEnemy() {
  els.zoneName.textContent = getZone(state.stage).name; els.stageTitle.textContent = `Stage ${fmt.format(state.stage)}${enemy.boss ? " · BOSS" : ""}`;
  els.enemySprite.textContent = enemy.emoji; els.enemySprite.classList.toggle("boss", enemy.boss); els.enemyName.textContent = enemy.name;
  els.enemyHpFill.style.width = `${Math.max(0, enemy.hp / enemy.maxHp) * 100}%`; els.enemyHpText.textContent = `${fmt.format(Math.ceil(enemy.hp))} / ${fmt.format(enemy.maxHp)}`;
  els.bossToggleBtn.textContent = state.stage < state.bestStage ? "최고 스테이지 복귀" : "현재 진행 중";
}
function renderGrowth() {
  els.growthList.innerHTML = growthUpgrades.map((item) => { const level = state.upgrades[item.key]; const cost = item.cost(level); return `<article class="upgrade"><div><h3>${item.title}</h3><p>${item.desc(level)}</p></div><button class="primary" data-buy="${item.key}" ${state.gold < cost ? "disabled" : ""}>${shortFmt.format(cost)} 골드</button></article>`; }).join("");
}
function renderSkills() {
  els.skillList.innerHTML = skillMeta.map((item) => { const level = state.skills[item.key]; const cost = skillCost(level); return `<article class="upgrade"><div><h3>${item.title}</h3><p>${item.desc(level)}</p></div><button class="primary" data-skill-up="${item.key}" ${state.starDust < cost ? "disabled" : ""}>${shortFmt.format(cost)} 별가루</button></article>`; }).join("");
}
function renderGear() {
  els.gearGrid.innerHTML = ["weapon", "armor", "charm"].map((type) => { const item = state.gear[type]; const grade = grades[item.grade]; return `<article class="gear-card"><h3><span>${gearTypeName(type)}</span><strong class="${grade.color}">${grade.name} Lv.${item.level}</strong></h3><span>${gearEffectText(type, item)}</span></article>`; }).join("");
  $("drawGearBtn").disabled = state.moonStone < 30;
}
function renderQuests() {
  els.questList.innerHTML = quests().map((quest) => { const done = quest.current >= quest.target; const claimed = state.questsClaimed[quest.id]; const ratio = Math.min(100, (quest.current / quest.target) * 100); const rewardText = [quest.reward.gold ? `${shortFmt.format(quest.reward.gold)} 골드` : "", quest.reward.moonStone ? `${shortFmt.format(quest.reward.moonStone)} 월석` : "", quest.reward.starDust ? `${shortFmt.format(quest.reward.starDust)} 별가루` : ""].filter(Boolean).join(" · "); return `<article class="quest"><h3>${quest.title}</h3><p>${quest.desc}</p><div class="progress"><div style="width:${ratio}%"></div></div><p>${shortFmt.format(Math.min(quest.current, quest.target))} / ${shortFmt.format(quest.target)} · 보상: ${rewardText}</p><button class="${claimed ? "ghost" : "primary"}" data-quest="${quest.id}" ${done && !claimed ? "" : "disabled"}>${claimed ? "수령 완료" : "보상 수령"}</button></article>`; }).join("");
}
function gearTypeName(type) { return { weapon: "월광 무기", armor: "달토끼 의상", charm: "별빛 부적" }[type]; }
function gearEffectText(type, item) { const value = grades[item.grade].mult * item.level; if (type === "weapon") return `공격력 +${fmt.format(value * 9)}`; if (type === "armor") return `최대 HP +${fmt.format(value * 58)}`; return "공격속도, 치명타, 골드 보너스 상승"; }

function showDamage(amount, crit = false) { const node = document.createElement("div"); node.className = `float ${crit ? "crit" : ""}`; node.textContent = `${crit ? "CRIT " : ""}-${shortFmt.format(amount)}`; node.style.setProperty("--x", `${Math.round(-80 + Math.random() * 160)}px`); els.damageFloats.appendChild(node); setTimeout(() => node.remove(), 850); }
function showReward(text) { const node = document.createElement("div"); node.className = "float reward"; node.textContent = text; node.style.top = "54%"; node.style.setProperty("--x", `${Math.round(-60 + Math.random() * 120)}px`); els.damageFloats.appendChild(node); setTimeout(() => node.remove(), 850); }
function pulseEnemy() { els.enemySprite.classList.remove("hit"); void els.enemySprite.offsetWidth; els.enemySprite.classList.add("hit"); }
function pulseHero() { els.heroSprite.classList.remove("attack"); void els.heroSprite.offsetWidth; els.heroSprite.classList.add("attack"); }
function addLog(message) { const line = document.createElement("div"); line.className = "log-line"; line.textContent = `· ${message}`; els.combatLog.prepend(line); while (els.combatLog.children.length > 18) els.combatLog.lastChild.remove(); }

function exportSave() {
  save(true); const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(state))));
  navigator.clipboard?.writeText(encoded).then(() => addLog("세이브 문자열을 클립보드에 복사했습니다.")).catch(() => prompt("아래 세이브 문자열을 복사하세요.", encoded));
}
function importSave() { const dialog = $("importDialog"); $("importText").value = ""; dialog.showModal(); }
function confirmImport(event) {
  event.preventDefault(); const raw = $("importText").value.trim(); if (!raw) return;
  try { state = deepMerge(defaultState(), JSON.parse(decodeURIComponent(escape(atob(raw))))); enemy = createEnemy(state.stage); save(true); renderAll(); $("importDialog").close(); addLog("세이브를 가져왔습니다."); }
  catch { alert("세이브 문자열을 읽을 수 없습니다."); }
}
function resetGame() { if (!confirm("정말 초기화할까요? 저장된 진행도가 사라집니다.")) return; localStorage.removeItem(SAVE_KEY); state = defaultState(); enemy = createEnemy(state.stage); gpmSamples = []; save(true); renderAll(); addLog("새로운 달토끼가 깨어났습니다."); }

function loop(now) {
  const delta = Math.min(0.08, (now - lastTick) / 1000); lastTick = now;
  const stats = totalStats(); attackTimer += delta * stats.speed; enemyAttackTimer += delta; saveTimer += delta; renderTimer += delta;
  for (const key of Object.keys(state.cooldowns)) state.cooldowns[key] = Math.max(0, state.cooldowns[key] - delta);
  state.hp = Math.min(stats.maxHp, state.hp + stats.regen * delta);
  while (attackTimer >= 1) { attackTimer -= 1; damageEnemy(1, "auto"); }
  if (enemyAttackTimer >= 1.25) { enemyAttackTimer = 0; enemyAttack(); }
  doAutoSkills();
  if (saveTimer >= 8) { saveTimer = 0; save(); }
  if (renderTimer >= 0.16) { renderTimer = 0; renderResources(); renderHero(); renderEnemy(); }
  requestAnimationFrame(loop);
}

document.addEventListener("click", (event) => {
  const buyKey = event.target.closest("[data-buy]")?.dataset.buy; if (buyKey) buyUpgrade(buyKey);
  const skillUpKey = event.target.closest("[data-skill-up]")?.dataset.skillUp; if (skillUpKey) buySkill(skillUpKey);
  const questId = event.target.closest("[data-quest]")?.dataset.quest; if (questId) claimQuest(questId);
  const skillKey = event.target.closest("[data-skill]")?.dataset.skill; if (skillKey) castSkill(skillKey, true);
});

document.querySelectorAll(".tab").forEach((tab) => tab.addEventListener("click", () => {
  document.querySelectorAll(".tab").forEach((node) => node.classList.remove("active"));
  document.querySelectorAll(".tab-content").forEach((node) => node.classList.remove("active"));
  tab.classList.add("active"); $(`tab-${tab.dataset.tab}`).classList.add("active");
}));

$("manualAttackBtn").addEventListener("click", () => damageEnemy(0.82, "manual"));
$("drawGearBtn").addEventListener("click", drawGear);
$("saveBtn").addEventListener("click", () => save(true));
$("exportBtn").addEventListener("click", exportSave);
$("importBtn").addEventListener("click", importSave);
$("confirmImportBtn").addEventListener("click", confirmImport);
$("resetBtn").addEventListener("click", resetGame);
els.autoSkillToggle.addEventListener("change", (event) => { state.autoSkill = event.target.checked; });
els.bossToggleBtn.addEventListener("click", () => { if (state.stage < state.bestStage) { state.stage = state.bestStage; enemy = createEnemy(state.stage); addLog("최고 스테이지로 복귀했습니다."); renderAll(); } });
window.addEventListener("beforeunload", () => save());

applyOfflineRewards(); renderAll(); addLog("달토끼가 자동 사냥을 시작했습니다."); requestAnimationFrame(loop);
