(() => {
  const SAVE_KEY = "moon-bunny-balanced-save-v2";
  const MAX_OFFLINE_MS = 1000 * 60 * 60 * 12;

  const $ = (selector) => document.querySelector(selector);
  const fmt = (value) => {
    if (!Number.isFinite(value)) return "0";
    const abs = Math.abs(value);
    if (abs >= 1e12) return (value / 1e12).toFixed(2) + "T";
    if (abs >= 1e9) return (value / 1e9).toFixed(2) + "B";
    if (abs >= 1e6) return (value / 1e6).toFixed(2) + "M";
    if (abs >= 1e3) return (value / 1e3).toFixed(1) + "K";
    return Math.floor(value).toLocaleString("ko-KR");
  };
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  const ENEMIES = [
    { name: "별먼지 슬라임", img: "assets/slime.svg" },
    { name: "초승달 박쥐", img: "assets/bat.svg" },
    { name: "꿈버섯 파수꾼", img: "assets/mushroom.svg" },
    { name: "달그림자 늑대", img: "assets/wolf.svg" },
    { name: "운석 골렘", img: "assets/golem.svg" },
    { name: "별빛 임프", img: "assets/imp.svg" },
  ];

  const BOSSES = [
    { name: "붉은 월식룡", img: "assets/boss-dragon.svg" },
    { name: "고대 달거북", img: "assets/boss-turtle.svg" },
    { name: "검은 혜성왕", img: "assets/boss-comet.svg" },
  ];

  const ZONES = ["달빛 초원", "은하 숲", "운석 협곡", "별무리 사원", "월식 왕좌"];

  const UPGRADE_DEFS = [
    { key: "atk", name: "달검 수련", desc: "기본 공격력이 증가한다.", base: 16, scale: 1.18, icon: "⚔️" },
    { key: "hp", name: "토끼 맷집", desc: "최대 체력이 증가한다.", base: 14, scale: 1.17, icon: "🛡️" },
    { key: "crit", name: "별빛 집중", desc: "치명타 확률과 피해가 증가한다.", base: 42, scale: 1.22, icon: "✨" },
    { key: "speed", name: "초승달 발놀림", desc: "기본 공격 속도가 빨라진다.", base: 36, scale: 1.20, icon: "🐇" },
    { key: "gold", name: "행운의 당근", desc: "몬스터 처치 골드가 증가한다.", base: 28, scale: 1.20, icon: "🥕" },
    { key: "regen", name: "달샘 회복", desc: "전투 중 체력이 천천히 회복된다.", base: 34, scale: 1.19, icon: "💧" },
  ];

  const SKILL_DEFS = [
    { key: "slash", name: "초승달 베기", icon: "🌙", desc: "강한 단일 피해를 준다.", cd: 4.8, base: 4.4, costBase: 45, costScale: 1.28 },
    { key: "meteor", name: "별비 낙하", icon: "☄️", desc: "운석을 불러 큰 피해를 준다.", cd: 8.8, base: 8.5, costBase: 95, costScale: 1.32 },
    { key: "blessing", name: "달의 축복", icon: "💫", desc: "체력을 회복하고 다음 공격을 강화한다.", cd: 12, base: 2.8, costBase: 120, costScale: 1.34 },
  ];

  const GEAR_SLOTS = [
    { key: "weapon", name: "달빛 무기", img: "assets/gear-weapon.svg", stat: "공격력" },
    { key: "cloak", name: "달의 망토", img: "assets/gear-cloak.svg", stat: "체력" },
    { key: "relic", name: "별무리 유물", img: "assets/gear-relic.svg", stat: "전체" },
  ];

  const RARITIES = [
    { key: "C", name: "C", chance: 0.46, mult: 1, color: "C" },
    { key: "B", name: "B", chance: 0.29, mult: 1.8, color: "B" },
    { key: "A", name: "A", chance: 0.16, mult: 3.2, color: "A" },
    { key: "S", name: "S", chance: 0.075, mult: 6.5, color: "S" },
    { key: "SS", name: "SS", chance: 0.015, mult: 14, color: "SS" },
  ];

  const QUEST_DEFS = [
    { key: "kill", name: "몬스터 사냥", desc: "몬스터를 처치한다.", goal: 25, rewardGold: 700, rewardMoon: 45 },
    { key: "stage", name: "스테이지 돌파", desc: "높은 스테이지에 도달한다.", goal: 10, rewardGold: 850, rewardMoon: 100 },
    { key: "summon", name: "장비 연구", desc: "장비를 소환한다.", goal: 10, rewardGold: 600, rewardMoon: 160 },
    { key: "boss", name: "보스 토벌", desc: "보스를 처치한다.", goal: 2, rewardGold: 1600, rewardMoon: 220 },
  ];

  const defaultState = () => ({
    gold: 360,
    moon: 220,
    level: 1,
    exp: 0,
    stage: 1,
    bestStage: 1,
    heroHp: 100,
    enemyHp: 0,
    bossTime: 30,
    autoSkill: true,
    autoBoss: true,
    attackTimer: 0,
    enemyAttackTimer: 0,
    blessingCharges: 0,
    reviving: 0,
    kills: 0,
    summons: 0,
    bosses: 0,
    totalGold: 0,
    totalDamage: 0,
    upgrades: { atk: 0, hp: 0, crit: 0, speed: 0, gold: 0, regen: 0 },
    skills: {
      slash: { level: 1, cooldown: 0 },
      meteor: { level: 1, cooldown: 0 },
      blessing: { level: 1, cooldown: 0 },
    },
    gear: {
      weapon: { rarity: "C", level: 1, score: 1 },
      cloak: { rarity: "C", level: 1, score: 1 },
      relic: { rarity: "C", level: 1, score: 1 },
    },
    questsClaimed: {},
    lastSave: Date.now(),
  });

  let state = loadState();
  let enemy = makeEnemy(state.stage);
  state.enemyHp = Math.min(state.enemyHp || enemy.maxHp, enemy.maxHp);
  if (state.enemyHp <= 0) state.enemyHp = enemy.maxHp;
  state.heroHp = Math.min(state.heroHp || stats().maxHp, stats().maxHp);

  const els = {
    stageText: $("#stageText"), zoneName: $("#zoneName"), bossTimer: $("#bossTimer"), bossTimeText: $("#bossTimeText"),
    heroLevel: $("#heroLevel"), heroHpBar: $("#heroHpBar"), enemyHpBar: $("#enemyHpBar"), enemyName: $("#enemyName"), enemyType: $("#enemyType"), enemySprite: $("#enemySprite"),
    goldText: $("#goldText"), moonText: $("#moonText"), powerText: $("#powerText"), expText: $("#expText"), expBar: $("#expBar"),
    atkStat: $("#atkStat"), hpStat: $("#hpStat"), critStat: $("#critStat"), speedStat: $("#speedStat"), goldBonusStat: $("#goldBonusStat"), bestStageStat: $("#bestStageStat"),
    heroBox: $("#heroBox"), enemyBox: $("#enemyBox"), damageLayer: $("#damageLayer"), sparkLayer: $("#sparkLayer"), combatLog: $("#combatLog"),
    skillRow: $("#skillRow"), upgradeGrid: $("#upgradeGrid"), skillUpgradeGrid: $("#skillUpgradeGrid"), gearGrid: $("#gearGrid"), questGrid: $("#questGrid"), summonResult: $("#summonResult"),
    btnAutoSkill: $("#btnAutoSkill"), btnAutoBoss: $("#btnAutoBoss"), offlinePanel: $("#offlinePanel"), offlineText: $("#offlineText"), toastStack: $("#toastStack"),
    importDialog: $("#importDialog"), importText: $("#importText")
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const base = defaultState();
      const merged = deepMerge(base, parsed);
      return merged;
    } catch {
      return defaultState();
    }
  }

  function deepMerge(base, patch) {
    for (const key of Object.keys(patch || {})) {
      if (patch[key] && typeof patch[key] === "object" && !Array.isArray(patch[key])) {
        base[key] = deepMerge(base[key] || {}, patch[key]);
      } else {
        base[key] = patch[key];
      }
    }
    return base;
  }

  function save() {
    state.lastSave = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  }

  function rarityData(key) {
    return RARITIES.find((r) => r.key === key) || RARITIES[0];
  }

  function expNeed(level = state.level) {
    return Math.floor(100 * Math.pow(1.22, level - 1));
  }

  function upgradeCost(def) {
    const level = state.upgrades[def.key] || 0;
    return Math.floor(def.base * Math.pow(def.scale, level));
  }

  function skillCost(def) {
    const level = state.skills[def.key].level;
    return Math.floor(def.costBase * Math.pow(def.costScale, level - 1));
  }

  function gearMultiplier(slotKey) {
    const gear = state.gear[slotKey];
    const rarity = rarityData(gear.rarity);
    return rarity.mult * (1 + (gear.level - 1) * 0.22);
  }

  function stats() {
    const weapon = gearMultiplier("weapon");
    const cloak = gearMultiplier("cloak");
    const relic = gearMultiplier("relic");
    const atk = Math.floor((14 + state.level * 3.2 + state.upgrades.atk * 4.8) * (1 + weapon * 0.14 + relic * 0.045));
    const maxHp = Math.floor((130 + state.level * 23 + state.upgrades.hp * 38) * (1 + cloak * 0.15 + relic * 0.045));
    const critChance = clamp(0.05 + state.upgrades.crit * 0.006 + relic * 0.002, 0.05, 0.55);
    const critDamage = 1.8 + state.upgrades.crit * 0.018 + weapon * 0.03;
    const attacksPerSecond = clamp(0.82 + state.upgrades.speed * 0.018, 0.82, 2.45);
    const goldBonus = state.upgrades.gold * 0.055 + relic * 0.03;
    const regen = 1.8 + state.upgrades.regen * 1.7 + cloak * 0.3;
    const power = Math.floor(atk * (1 + critChance * critDamage) * attacksPerSecond + maxHp * 0.32 + relic * 18);
    return { atk, maxHp, critChance, critDamage, attacksPerSecond, goldBonus, regen, power };
  }

  function makeEnemy(stage) {
    const isBoss = stage % 10 === 0;
    const pool = isBoss ? BOSSES : ENEMIES;
    const data = isBoss ? pool[Math.floor(stage / 10 - 1) % pool.length] : pool[(stage - 1) % pool.length];
    const zone = ZONES[Math.floor((stage - 1) / 20) % ZONES.length];
    const hp = Math.floor(46 * Math.pow(1.145, stage - 1) * (isBoss ? 5.4 : 1));
    const atk = Math.floor(4.2 * Math.pow(1.105, stage - 1) * (isBoss ? 2.05 : 1));
    return { ...data, stage, zone, isBoss, maxHp: hp, atk };
  }

  function resetEnemy(nextStage = state.stage) {
    enemy = makeEnemy(nextStage);
    state.stage = nextStage;
    state.bestStage = Math.max(state.bestStage, state.stage);
    state.enemyHp = enemy.maxHp;
    state.bossTime = enemy.isBoss ? 42 : 0;
    updateEnemyVisual();
  }

  function updateEnemyVisual() {
    els.enemyName.textContent = enemy.name;
    els.enemyType.textContent = enemy.isBoss ? "Boss" : "Normal";
    els.enemySprite.src = enemy.img;
    els.zoneName.textContent = enemy.zone;
  }

  function gainExp(amount) {
    state.exp += amount;
    while (state.exp >= expNeed()) {
      state.exp -= expNeed();
      state.level += 1;
      state.heroHp = stats().maxHp;
      log(`레벨 업! Lv.${state.level}`);
      toast("레벨 업", `달빛 토끼가 Lv.${state.level} 이 되었다.`);
      burstConfetti();
    }
  }

  function addDamageNumber(text, xPercent, yPercent, className = "") {
    const el = document.createElement("div");
    el.className = `damage ${className}`;
    el.textContent = text;
    el.style.left = `${xPercent + (Math.random() * 8 - 4)}%`;
    el.style.top = `${yPercent + (Math.random() * 8 - 4)}%`;
    els.damageLayer.appendChild(el);
    setTimeout(() => el.remove(), 850);
  }

  function addSlash() {
    const el = document.createElement("div");
    el.className = "slash";
    el.style.left = "55%";
    el.style.top = `${38 + Math.random() * 20}%`;
    els.sparkLayer.appendChild(el);
    setTimeout(() => el.remove(), 380);
  }

  function addSparks(count = 8, originX = 64, originY = 44, color = "#69e8ff") {
    for (let i = 0; i < count; i++) {
      const el = document.createElement("div");
      el.className = "spark";
      el.style.left = `${originX}%`;
      el.style.top = `${originY}%`;
      el.style.color = color;
      el.style.background = color;
      el.style.setProperty("--dx", `${Math.random() * 110 - 55}px`);
      el.style.setProperty("--dy", `${Math.random() * 90 - 45}px`);
      els.sparkLayer.appendChild(el);
      setTimeout(() => el.remove(), 720);
    }
  }

  function animateClass(el, className, duration = 260) {
    el.classList.remove(className);
    void el.offsetWidth;
    el.classList.add(className);
    setTimeout(() => el.classList.remove(className), duration);
  }

  function attack(multiplier = 1, source = "basic") {
    if (state.reviving > 0) return;
    const s = stats();
    let damage = s.atk * multiplier * (0.88 + Math.random() * 0.24);
    if (state.blessingCharges > 0 && source === "basic") {
      damage *= 2.25;
      state.blessingCharges -= 1;
      addSparks(14, 36, 45, "#ffd45e");
    }
    const crit = Math.random() < s.critChance;
    if (crit) damage *= s.critDamage;
    damage = Math.max(1, Math.floor(damage));

    state.enemyHp -= damage;
    state.totalDamage += damage;
    animateClass(els.heroBox, source === "basic" ? "attack" : "cast", 300);
    animateClass(els.enemyBox, "hit", 180);
    addDamageNumber(`${crit ? "CRIT " : ""}${fmt(damage)}`, 69, 36, crit ? "crit" : "");
    addSlash();
    addSparks(crit ? 16 : 8, 68, 45, crit ? "#ffd45e" : "#69e8ff");

    if (state.enemyHp <= 0) killEnemy();
  }

  function enemyAttack(dt) {
    if (state.reviving > 0) return;
    state.enemyAttackTimer += dt;
    const interval = enemy.isBoss ? 1.35 : 1.8;
    if (state.enemyAttackTimer < interval) return;
    state.enemyAttackTimer = 0;
    const earlyShield = state.bestStage <= 20 ? 0.72 : state.bestStage <= 35 ? 0.86 : 1;
    const incoming = Math.max(1, Math.floor(enemy.atk * earlyShield * (0.8 + Math.random() * 0.35)));
    state.heroHp -= incoming;
    addDamageNumber(`-${fmt(incoming)}`, 28, 40, "");
    animateClass(els.heroBox, "hit", 200);
    if (state.heroHp <= 0) {
      state.heroHp = 0;
      state.reviving = 3.5;
      log("토끼가 쓰러졌다. 잠시 후 부활한다.");
    }
  }

  function killEnemy() {
    const s = stats();
    const gold = Math.floor((32 + enemy.stage * 10 + Math.pow(enemy.stage, 1.28)) * (enemy.isBoss ? 6.5 : 1) * (1 + s.goldBonus));
    const exp = Math.floor((16 + enemy.stage * 3.2) * (enemy.isBoss ? 5.2 : 1));
    const moon = enemy.isBoss ? 55 + Math.floor(enemy.stage * 2.4) : (Math.random() < 0.12 ? 4 : 0);
    state.gold += gold;
    state.moon += moon;
    state.totalGold += gold;
    state.kills += 1;
    if (enemy.isBoss) state.bosses += 1;
    gainExp(exp);
    state.heroHp = Math.min(stats().maxHp, state.heroHp + stats().maxHp * 0.16);
    log(`${enemy.name} 처치 · +${fmt(gold)} 골드${moon ? ` · +${fmt(moon)} 월석` : ""}`);

    if (enemy.isBoss) {
      toast("보스 토벌", `${enemy.name} 처치! 월석 +${fmt(moon)}`);
      burstConfetti();
    }

    const nextStage = enemy.isBoss || state.autoBoss || (state.stage + 1) % 10 !== 0 ? state.stage + 1 : state.stage;
    resetEnemy(nextStage);
  }

  function failBoss() {
    toast("보스 실패", "시간 초과! 자동으로 이전 스테이지에서 성장한다.");
    log("보스 제한 시간이 끝났다.");
    resetEnemy(Math.max(1, state.stage - 1));
  }

  function useSkill(key, manual = false) {
    const def = SKILL_DEFS.find((s) => s.key === key);
    const skill = state.skills[key];
    if (!def || !skill || skill.cooldown > 0 || state.reviving > 0) return false;
    const s = stats();
    if (key === "slash") {
      attack(def.base + skill.level * 0.45, "skill");
      addSparks(18, 66, 39, "#ff72c7");
    } else if (key === "meteor") {
      attack(def.base + skill.level * 0.8, "skill");
      setTimeout(() => attack(1.65 + skill.level * 0.18, "skill"), 170);
      addSparks(30, 66, 31, "#ffd45e");
    } else if (key === "blessing") {
      const heal = Math.floor(s.maxHp * (0.22 + skill.level * 0.018));
      state.heroHp = Math.min(s.maxHp, state.heroHp + heal);
      state.blessingCharges += 2;
      addDamageNumber(`+${fmt(heal)}`, 30, 36, "heal");
      addSparks(24, 32, 45, "#65ffa5");
      animateClass(els.heroBox, "cast", 450);
    }
    skill.cooldown = Math.max(2.5, def.cd * (1 - Math.min(0.35, skill.level * 0.012)));
    if (manual) log(`${def.name} 사용!`);
    return true;
  }

  function buyUpgrade(key) {
    const def = UPGRADE_DEFS.find((u) => u.key === key);
    const cost = upgradeCost(def);
    if (state.gold < cost) return toast("골드 부족", `${def.name} 강화에는 ${fmt(cost)} 골드가 필요하다.`);
    state.gold -= cost;
    state.upgrades[key] += 1;
    if (key === "hp" || key === "regen") state.heroHp = Math.min(stats().maxHp, state.heroHp + stats().maxHp * 0.18);
    log(`${def.name} Lv.${state.upgrades[key]}`);
    renderAll();
  }

  function buySkill(key) {
    const def = SKILL_DEFS.find((s) => s.key === key);
    const cost = skillCost(def);
    if (state.gold < cost) return toast("골드 부족", `${def.name} 강화에는 ${fmt(cost)} 골드가 필요하다.`);
    state.gold -= cost;
    state.skills[key].level += 1;
    log(`${def.name} Lv.${state.skills[key].level}`);
    renderAll();
  }

  function rollRarity() {
    const r = Math.random();
    let acc = 0;
    for (const rarity of RARITIES) {
      acc += rarity.chance;
      if (r <= acc) return rarity;
    }
    return RARITIES[0];
  }

  function summon(count) {
    const cost = count === 10 ? 300 : 35;
    if (state.moon < cost) return toast("월석 부족", `${fmt(cost)} 월석이 필요하다.`);
    state.moon -= cost;
    const results = [];
    for (let i = 0; i < count; i++) {
      const slot = GEAR_SLOTS[Math.floor(Math.random() * GEAR_SLOTS.length)];
      const rarity = rollRarity();
      const score = rarity.mult * 100 + Math.random() * 20;
      const current = state.gear[slot.key];
      let action = "분해";
      const currentScore = rarityData(current.rarity).mult * 100 + current.level * 8;
      if (score > currentScore) {
        state.gear[slot.key] = { rarity: rarity.key, level: Math.max(1, current.level), score };
        action = "장착";
      } else {
        current.level += rarity.key === current.rarity ? 2 : 1;
      }
      state.summons += 1;
      results.push({ slot, rarity, action });
    }
    renderSummonResults(results);
    renderAll();
    if (results.some((r) => r.rarity.key === "S" || r.rarity.key === "SS")) burstConfetti();
  }

  function renderSummonResults(results) {
    els.summonResult.innerHTML = "";
    const recent = results.slice(-10).reverse();
    for (const item of recent) {
      const div = document.createElement("div");
      div.className = "result-chip";
      div.innerHTML = `<span class="rarity ${item.rarity.color}">${item.rarity.name}</span><strong>${item.slot.name}</strong><small>${item.action}</small>`;
      els.summonResult.appendChild(div);
    }
  }

  function claimQuest(key) {
    const q = QUEST_DEFS.find((item) => item.key === key);
    const progress = questProgress(q);
    const tier = state.questsClaimed[key] || 0;
    const goal = q.goal * (tier + 1);
    if (progress < goal) return;
    state.gold += q.rewardGold * (tier + 1);
    state.moon += q.rewardMoon * (tier + 1);
    state.questsClaimed[key] = tier + 1;
    toast("임무 완료", `${q.name} 보상을 받았다.`);
    burstConfetti();
    renderAll();
  }

  function questProgress(q) {
    if (q.key === "kill") return state.kills;
    if (q.key === "stage") return state.bestStage;
    if (q.key === "summon") return state.summons;
    if (q.key === "boss") return state.bosses;
    return 0;
  }

  function renderAll() {
    const s = stats();
    els.stageText.textContent = state.stage;
    els.heroLevel.textContent = state.level;
    els.goldText.textContent = fmt(state.gold);
    els.moonText.textContent = fmt(state.moon);
    els.powerText.textContent = fmt(s.power);
    els.atkStat.textContent = fmt(s.atk);
    els.hpStat.textContent = fmt(s.maxHp);
    els.critStat.textContent = `${Math.round(s.critChance * 100)}%`;
    els.speedStat.textContent = `${s.attacksPerSecond.toFixed(2)}/s`;
    els.goldBonusStat.textContent = `${Math.round(s.goldBonus * 100)}%`;
    els.bestStageStat.textContent = state.bestStage;
    els.heroHpBar.style.width = `${clamp(state.heroHp / s.maxHp, 0, 1) * 100}%`;
    els.enemyHpBar.style.width = `${clamp(state.enemyHp / enemy.maxHp, 0, 1) * 100}%`;
    els.expText.textContent = `${fmt(state.exp)} / ${fmt(expNeed())}`;
    els.expBar.style.width = `${clamp(state.exp / expNeed(), 0, 1) * 100}%`;
    els.btnAutoSkill.setAttribute("aria-pressed", String(state.autoSkill));
    els.btnAutoSkill.textContent = `스킬 자동 ${state.autoSkill ? "ON" : "OFF"}`;
    els.btnAutoBoss.setAttribute("aria-pressed", String(state.autoBoss));
    els.btnAutoBoss.textContent = `보스 자동 도전 ${state.autoBoss ? "ON" : "OFF"}`;
    els.bossTimer.hidden = !enemy.isBoss;
    els.bossTimeText.textContent = `${Math.max(0, state.bossTime).toFixed(1)}s`;
    updateEnemyVisual();
    renderSkillButtons();
    renderUpgrades();
    renderSkillUpgrades();
    renderGear();
    renderQuests();
  }

  function renderSkillButtons() {
    els.skillRow.innerHTML = "";
    for (const def of SKILL_DEFS) {
      const skill = state.skills[def.key];
      const btn = document.createElement("button");
      btn.className = `skill-button ${skill.cooldown <= 0 ? "ready" : ""}`;
      btn.innerHTML = `<strong>${def.icon} ${def.name} <small>Lv.${skill.level}</small></strong><small>${skill.cooldown > 0 ? `${skill.cooldown.toFixed(1)}초` : "사용 가능"}</small><span class="cooldown"></span>`;
      btn.querySelector(".cooldown").style.height = `${clamp(skill.cooldown / def.cd, 0, 1) * 100}%`;
      btn.addEventListener("click", () => { useSkill(def.key, true); renderAll(); });
      els.skillRow.appendChild(btn);
    }
  }

  function renderUpgrades() {
    els.upgradeGrid.innerHTML = "";
    for (const def of UPGRADE_DEFS) {
      const level = state.upgrades[def.key];
      const cost = upgradeCost(def);
      const card = document.createElement("article");
      card.className = "upgrade-card";
      card.innerHTML = `
        <span class="level-pill">${def.icon} Lv.${level}</span>
        <h3>${def.name}</h3>
        <p>${def.desc}</p>
        <div class="cost"><small>${fmt(cost)} 골드</small><button ${state.gold < cost ? "disabled" : ""}>강화</button></div>`;
      card.querySelector("button").addEventListener("click", () => buyUpgrade(def.key));
      els.upgradeGrid.appendChild(card);
    }
  }

  function renderSkillUpgrades() {
    els.skillUpgradeGrid.innerHTML = "";
    for (const def of SKILL_DEFS) {
      const level = state.skills[def.key].level;
      const cost = skillCost(def);
      const card = document.createElement("article");
      card.className = "skill-card";
      card.innerHTML = `
        <span class="level-pill">${def.icon} Lv.${level}</span>
        <h3>${def.name}</h3>
        <p>${def.desc}<br>강화할수록 피해량/효율이 오른다.</p>
        <div class="cost"><small>${fmt(cost)} 골드</small><button ${state.gold < cost ? "disabled" : ""}>스킬 강화</button></div>`;
      card.querySelector("button").addEventListener("click", () => buySkill(def.key));
      els.skillUpgradeGrid.appendChild(card);
    }
  }

  function renderGear() {
    els.gearGrid.innerHTML = "";
    for (const slot of GEAR_SLOTS) {
      const gear = state.gear[slot.key];
      const rarity = rarityData(gear.rarity);
      const bonus = Math.round(gearMultiplier(slot.key) * 12);
      const card = document.createElement("article");
      card.className = "gear-card";
      card.innerHTML = `
        <img src="${slot.img}" alt="" />
        <h3>${slot.name}</h3>
        <span class="rarity ${rarity.color}">${rarity.name}</span>
        <p>Lv.${gear.level} · ${slot.stat} +${bonus}%</p>`;
      els.gearGrid.appendChild(card);
    }
  }

  function renderQuests() {
    els.questGrid.innerHTML = "";
    for (const q of QUEST_DEFS) {
      const tier = state.questsClaimed[q.key] || 0;
      const goal = q.goal * (tier + 1);
      const progress = questProgress(q);
      const done = progress >= goal;
      const card = document.createElement("article");
      card.className = "quest-card";
      card.innerHTML = `
        <span class="level-pill">반복 임무 ${tier + 1}</span>
        <h3>${q.name}</h3>
        <p>${q.desc}</p>
        <div class="bar"><span style="width:${clamp(progress / goal, 0, 1) * 100}%"></span></div>
        <p>${fmt(progress)} / ${fmt(goal)}</p>
        <div class="cost"><small>보상 ${fmt(q.rewardGold * (tier + 1))} 골드 · ${fmt(q.rewardMoon * (tier + 1))} 월석</small><button ${done ? "" : "disabled"}>받기</button></div>`;
      card.querySelector("button").addEventListener("click", () => claimQuest(q.key));
      els.questGrid.appendChild(card);
    }
  }

  function log(message) {
    const p = document.createElement("p");
    p.textContent = message;
    els.combatLog.prepend(p);
    while (els.combatLog.children.length > 7) els.combatLog.lastElementChild.remove();
  }

  function toast(title, message) {
    const div = document.createElement("div");
    div.className = "toast";
    div.innerHTML = `<strong>${title}</strong><br><span>${message}</span>`;
    els.toastStack.appendChild(div);
    setTimeout(() => div.remove(), 3200);
  }

  function burstConfetti() {
    if (typeof window.confetti !== "function") return;
    window.confetti({ particleCount: 80, spread: 65, origin: { y: 0.68 } });
  }

  function applyOfflineReward() {
    const elapsed = Date.now() - (state.lastSave || Date.now());
    if (elapsed < 1000 * 60 * 2) return;
    const capped = Math.min(elapsed, MAX_OFFLINE_MS);
    const hours = capped / 3600000;
    const s = stats();
    const estimatedKills = Math.floor(hours * 240 * Math.max(1, s.power / Math.max(65, enemy.maxHp)));
    const gold = Math.floor(estimatedKills * (18 + state.bestStage * 7) * (1 + s.goldBonus));
    const moon = Math.floor(hours * 18 + estimatedKills / 70);
    const exp = Math.floor(estimatedKills * (4 + state.bestStage * 0.2));
    els.offlinePanel.hidden = false;
    els.offlineText.textContent = `${Math.floor(capped / 60000)}분 동안 골드 ${fmt(gold)}, 월석 ${fmt(moon)}, 경험치 ${fmt(exp)} 획득 가능`;
    $("#btnClaimOffline").onclick = () => {
      state.gold += gold;
      state.moon += moon;
      gainExp(exp);
      els.offlinePanel.hidden = true;
      save();
      renderAll();
      toast("오프라인 보상", "보상을 받았다.");
    };
  }

  function gameLoop(now) {
    const dt = Math.min(0.08, (now - lastTime) / 1000 || 0);
    lastTime = now;
    const s = stats();

    if (state.reviving > 0) {
      state.reviving -= dt;
      if (state.reviving <= 0) {
        state.heroHp = s.maxHp;
        state.reviving = 0;
        log("토끼 부활! 다시 전투 시작.");
      }
    } else {
      state.heroHp = Math.min(s.maxHp, state.heroHp + s.regen * dt);
      state.attackTimer += dt;
      const attackInterval = 1 / s.attacksPerSecond;
      if (state.attackTimer >= attackInterval) {
        state.attackTimer -= attackInterval;
        attack(1, "basic");
      }
      enemyAttack(dt);
      if (enemy.isBoss) {
        state.bossTime -= dt;
        if (state.bossTime <= 0) failBoss();
      }
      if (state.autoSkill) {
        for (const def of SKILL_DEFS) {
          if (state.skills[def.key].cooldown <= 0) {
            useSkill(def.key, false);
            break;
          }
        }
      }
    }

    for (const def of SKILL_DEFS) {
      const skill = state.skills[def.key];
      skill.cooldown = Math.max(0, skill.cooldown - dt);
    }

    if (now - lastRender > 140) {
      renderAll();
      lastRender = now;
    }
    if (now - lastAutoSave > 7000) {
      save();
      lastAutoSave = now;
    }
    requestAnimationFrame(gameLoop);
  }

  function exportSave() {
    save();
    const code = btoa(unescape(encodeURIComponent(JSON.stringify(state))));
    navigator.clipboard?.writeText(code).then(
      () => toast("복사 완료", "세이브 코드가 클립보드에 복사됐다."),
      () => prompt("세이브 코드", code)
    );
  }

  function importSave() {
    els.importDialog.showModal();
  }

  function applyImport(event) {
    event.preventDefault();
    try {
      const text = els.importText.value.trim();
      const parsed = JSON.parse(decodeURIComponent(escape(atob(text))));
      state = deepMerge(defaultState(), parsed);
      enemy = makeEnemy(state.stage);
      state.enemyHp = Math.min(state.enemyHp || enemy.maxHp, enemy.maxHp);
      save();
      els.importDialog.close();
      renderAll();
      toast("가져오기 완료", "세이브를 적용했다.");
    } catch {
      toast("가져오기 실패", "세이브 코드 형식이 맞지 않는다.");
    }
  }

  function resetGame() {
    if (!confirm("정말 초기화할까? 현재 저장 데이터가 삭제된다.")) return;
    localStorage.removeItem(SAVE_KEY);
    state = defaultState();
    resetEnemy(1);
    renderAll();
    toast("초기화 완료", "새로운 달빛 여정을 시작한다.");
  }

  function bindEvents() {
    $("#btnAutoSkill").addEventListener("click", () => { state.autoSkill = !state.autoSkill; renderAll(); });
    $("#btnAutoBoss").addEventListener("click", () => { state.autoBoss = !state.autoBoss; renderAll(); });
    $("#btnSave").addEventListener("click", () => { save(); toast("저장 완료", "브라우저에 저장했다."); });
    $("#btnHardSave").addEventListener("click", () => { save(); toast("저장 완료", "브라우저에 저장했다."); });
    $("#btnExport").addEventListener("click", exportSave);
    $("#btnImport").addEventListener("click", importSave);
    $("#btnApplyImport").addEventListener("click", applyImport);
    $("#btnReset").addEventListener("click", resetGame);
    $("#btnSummon1").addEventListener("click", () => summon(1));
    $("#btnSummon10").addEventListener("click", () => summon(10));
    $("#tabNav").addEventListener("click", (event) => {
      const button = event.target.closest("button[data-tab]");
      if (!button) return;
      document.querySelectorAll(".tab-nav button").forEach((b) => b.classList.toggle("active", b === button));
      document.querySelectorAll(".tab-page").forEach((page) => page.classList.toggle("active", page.id === `tab-${button.dataset.tab}`));
    });
    window.addEventListener("beforeunload", save);
  }

  function createAmbientStars() {
    const stars = document.querySelector(".stars");
    for (let i = 0; i < 38; i++) {
      const dot = document.createElement("i");
      dot.style.left = `${Math.random() * 100}%`;
      dot.style.top = `${Math.random() * 100}%`;
      dot.style.animationDelay = `${Math.random() * 5}s`;
      stars.appendChild(dot);
    }
  }

  function init() {
    createAmbientStars();
    bindEvents();
    updateEnemyVisual();
    applyOfflineReward();
    renderAll();
    log("자동 전투 시작. 토끼가 알아서 싸운다.");
    requestAnimationFrame(gameLoop);
  }

  let lastTime = performance.now();
  let lastRender = 0;
  let lastAutoSave = performance.now();
  init();
})();
