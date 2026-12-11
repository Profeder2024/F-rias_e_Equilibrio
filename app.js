// LÓGICA PRINCIPAL — FÉRIAS NO LITORAL 3D (VERSÃO 4.0)
// Gerencia Cronograma Colônia BC, Regras de Saúde (4h), Trânsito, Desafios Cronometrados, ETs, Clima e Economia.

const state = {
  started: false,
  playerName: "Aluno(a)",
  gender: "M",
  style: "jogador",
  color: "#0284c7",

  day: 1,
  hour: 7.0,
  weather: "sunny", // 'sunny' | 'rain' | 'storm'
  money: GAME_CONFIG.startingBudget,

  // Indicadores de Saúde e Cidadania (0 a 100)
  health: 100,
  hydration: 85,
  hunger: 80,
  bladder: 90,
  sunscreenHours: 0,
  mood: 80,
  citizenship: 100,

  hoursSinceLastMeal: 0,
  mealsCountSinceToilet: 0,
  hygieneImmunityHours: 0,
  hasVirose: false,

  // Inventário / Cooler / Fone
  coolerWater: 1,
  sunscreenCharges: 1,
  hasHeadphones: false,
  onScooter: false,

  // Cronograma Diário da Colônia de Férias BC
  schedule: {
    breakfast: false,
    activitiesCount: 0,
    freeActivityDone: false,
    friendMade: false,
    lunch: false,
    slept: false
  },

  // Caminhada Toda Orla (Barra Norte <-> Barra Sul)
  minZWalked: 0,
  maxZWalked: 0,
  orlaMedalEarned: false,
  medals: [],

  // Desafio Relâmpago Cronometrado Ativo
  activeChallenge: null,
  challengeTimerId: null,
  nextChallengeCooldown: 28,
  etHitCooldown: 0,
  trafficCooldown: 0,
  nearbyLocation: null
};

let world3d = null;
const keys = {};

// INICIALIZAÇÃO DA TELA DE PERSONALIZAÇÃO
document.addEventListener("DOMContentLoaded", () => {
  setupSelectionButtons();
  document.getElementById("btn-start-game").addEventListener("click", startGame);
  bindHudEvents();
});

function setupSelectionButtons() {
  document.querySelectorAll("#gender-group .choice-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#gender-group .choice-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.gender = btn.dataset.gender;
    });
  });

  document.querySelectorAll("#style-group .choice-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#style-group .choice-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.style = btn.dataset.style;
    });
  });

  document.querySelectorAll("#color-group .color-dot").forEach((dot) => {
    dot.addEventListener("click", () => {
      document.querySelectorAll("#color-group .color-dot").forEach((d) => d.classList.remove("active"));
      dot.classList.add("active");
      state.color = dot.dataset.color;
    });
  });
}

function startGame() {
  const inputName = document.getElementById("player-name").value.trim();
  if (inputName) state.playerName = inputName;

  document.getElementById("start-screen").classList.add("hidden");
  document.getElementById("top-hud").classList.remove("hidden");
  document.getElementById("schedule-panel").classList.remove("hidden");
  document.getElementById("bottom-bar").classList.remove("hidden");

  audioEngine.init();
  world3d = new BeachWorld3D(document.getElementById("canvas-container"));
  world3d.createPlayerAvatar(state.gender, state.style, state.color);

  state.started = true;
  updateColonyProposal();
  updateHUD();
  showToast(`Bem-vindo(a) a Balneário Camboriú, ${state.playerName}! Confira seu Cronograma da Colônia BC.`, "success");

  let lastTime = performance.now();
  function gameLoop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    if (state.started) {
      updateSimulation(dt);
      world3d.update(dt, state);
    }
    requestAnimationFrame(gameLoop);
  }
  requestAnimationFrame(gameLoop);
}

// CONTROLES DE TECLADO: WASD RELATIVO À CÂMERA + SETAS GIRAM CÂMERA
window.addEventListener("keydown", (e) => {
  keys[e.code] = true;
  if (!state.started) return;

  if (e.code === "KeyE" && state.nearbyLocation) {
    openLocationModal(state.nearbyLocation);
  }
  if (e.code === "Space") {
    if (world3d && world3d.kickSoccerBall()) {
      showToast("⚽ Chutão na Arena de Beach Soccer!", "success");
    }
  }
});

window.addEventListener("keyup", (e) => {
  keys[e.code] = false;
});

function updateSimulation(dt) {
  // 1. Rotação da Câmera pelas Setas (sem conflito com WASD)
  if (keys["ArrowLeft"]) world3d.cameraYaw += 1.9 * dt;
  if (keys["ArrowRight"]) world3d.cameraYaw -= 1.9 * dt;

  // 2. Movimento do Avatar (WASD relativo à orientação da câmera)
  if (!world3d.rideMode && world3d.playerMesh) {
    let forwardInput = 0;
    let rightInput = 0;
    if (keys["KeyW"]) forwardInput += 1;
    if (keys["KeyS"]) forwardInput -= 1;
    if (keys["KeyD"]) rightInput += 1;
    if (keys["KeyA"]) rightInput -= 1;

    if (forwardInput !== 0 || rightInput !== 0) {
      const yaw = world3d.cameraYaw;
      const forwardX = -Math.sin(yaw);
      const forwardZ = -Math.cos(yaw);
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);

      let moveX = forwardX * forwardInput + rightX * rightInput;
      let moveZ = forwardZ * forwardInput + rightZ * rightInput;
      const len = Math.hypot(moveX, moveZ) || 1;
      moveX /= len;
      moveZ /= len;

      let speed = state.onScooter ? 13.5 : 7.2;
      if (state.hasVirose) speed *= 0.72;

      const nx = world3d.playerMesh.position.x + moveX * speed * dt;
      const nz = world3d.playerMesh.position.z + moveZ * speed * dt;

      if (world3d.canMoveTo(nx, nz)) {
        world3d.playerMesh.position.x = nx;
        world3d.playerMesh.position.z = nz;
        world3d.playerMesh.rotation.y = Math.atan2(moveX, moveZ);

        // Registra progresso da Caminhada Toda Orla (se estiver a pé no calçadão/areia)
        if (!state.onScooter && nx >= -12 && nx <= 8) {
          state.minZWalked = Math.min(state.minZWalked, nz);
          state.maxZWalked = Math.max(state.maxZWalked, nz);
          checkOrlaWalkMedal();
        }
      }
    }
  }

  // 3. Relógio do Dia (15h ativas: 07:00 às 22:00)
  const dHours = dt * GAME_CONFIG.gameHoursPerRealSecond;
  state.hour += dHours;
  state.hoursSinceLastMeal += dHours;

  if (state.sunscreenHours > 0) state.sunscreenHours = Math.max(0, state.sunscreenHours - dHours);
  if (state.hygieneImmunityHours > 0) state.hygieneImmunityHours = Math.max(0, state.hygieneImmunityHours - dHours);
  if (state.etHitCooldown > 0) state.etHitCooldown -= dt;
  if (state.trafficCooldown > 0) state.trafficCooldown -= dt;

  // 4. Saúde & Necessidades (Balanceamento Médio)
  const sunMultiplier = state.weather === "sunny" ? 1.15 : 0.7;
  state.hydration = Math.max(0, state.hydration - dHours * 6.5 * sunMultiplier);
  state.hunger = Math.max(0, state.hunger - dHours * 5.5);
  state.bladder = Math.max(0, state.bladder - dHours * 5.0);

  // Regra Padrão: Refeição de 4 em 4 horas
  if (state.hoursSinceLastMeal > 4.2) {
    state.health = Math.max(0, state.health - dHours * 1.8);
  }
  // Protetor Solar obrigatório entre 08:00 e 17:00 com sol na praia
  if (state.weather === "sunny" && state.hour >= 8 && state.hour <= 17 && state.sunscreenHours <= 0 && world3d.playerMesh.position.x < 8) {
    state.health = Math.max(0, state.health - dHours * 1.6);
  }
  if (state.hydration < 20 || state.bladder < 15) {
    state.health = Math.max(0, state.health - dHours * 1.5);
  }
  if (state.hasVirose) {
    state.health = Math.max(0, state.health - dHours * 2.2);
  }
  if (audioEngine.musicPlaying && state.hasHeadphones) {
    state.mood = Math.min(100, state.mood + dHours * 3.0);
  }

  // Avança automaticamente para o dia seguinte se passar das 23:30
  if (state.hour >= 23.5) {
    advanceToNextMorning(false);
  }

  // 5. Checagem de Trânsito, ETs, Criança Perdida e Locais Próximos
  checkTrafficRules();
  checkETCollision();
  checkLostChildProximity();
  checkNearbyLocations();
  audioEngine.updateSpatialMix(world3d.playerMesh.position.x, state.weather);

  // 6. Gatilho Esporádico de Desafios Cronometrados & Clima
  if (!state.activeChallenge) {
    state.nextChallengeCooldown -= dt;
    if (state.nextChallengeCooldown <= 0) {
      triggerRandomDynamicEvent();
      state.nextChallengeCooldown = 42 + Math.random() * 22; // Ritmo médio equilibrado
    }
  }

  updateHUD();
}

function checkTrafficRules() {
  if (!world3d.playerMesh || state.trafficCooldown > 0) return;
  const px = world3d.playerMesh.position.x;
  const pz = world3d.playerMesh.position.z;

  const onAtlantica = px >= 8.5 && px <= 19.5;
  const onBrasil = px >= 46.5 && px <= 57.5;

  if (onAtlantica || onBrasil) {
    // Patinete não pode invadir pista de carros!
    if (state.onScooter) {
      state.trafficCooldown = 8;
      state.citizenship = Math.max(0, state.citizenship - 8);
      state.money = Math.max(0, state.money - 85);
      audioEngine.playWhistle();
      showToast("🚨 Guarda apitou! Patinete na pista de carros (-8 Cidadania, multa R$ 85).", "danger");
      return;
    }

    // Verifica se está atravessando fora da faixa de pedestres
    const nearCrosswalk = GAME_CONFIG.crosswalksZ.some((cz) => Math.abs(pz - cz) <= 3.5);
    if (!nearCrosswalk) {
      state.trafficCooldown = 9;
      state.citizenship = Math.max(0, state.citizenship - 5);
      audioEngine.playWhistle();
      showToast("🚨 Apito do Guarda! Atravesse sempre na Faixa de Pedestres (-5 Cidadania).", "warn");
    }
  }
}

function checkETCollision() {
  if (!world3d.playerMesh || state.etHitCooldown > 0) return;
  for (const et of world3d.ets) {
    if (world3d.playerMesh.position.distanceTo(et.mesh.position) < 1.35) {
      state.etHitCooldown = 8;
      if (state.hygieneImmunityHours > 0) {
        showToast("🛡️ Sua higiene no Sanitário/Duchas protegeu você da virose do ET!", "success");
      } else {
        state.hasVirose = true;
        state.health = Math.max(0, state.health - 12);
        audioEngine.playUFO();
        showToast("🤢 Um ET de BC encostou em você! Virose contraída (-12 Saúde). Vá à Farmácia Solar!", "danger");
      }
      break;
    }
  }
}

function checkLostChildProximity() {
  if (!world3d.lostChildMesh || !world3d.playerMesh) return;
  if (!world3d.followingChild && world3d.playerMesh.position.distanceTo(world3d.lostChildMesh.position) < 2.6) {
    world3d.followingChild = true;
    audioEngine.playSuccess();
    showToast("👧 Você encontrou a criança perdida! Leve-a até a Base Colônia BC / Guarda-Vidas!", "success");
  }
}

function checkOrlaWalkMedal() {
  if (state.orlaMedalEarned) return;
  const span = state.maxZWalked - state.minZWalked;
  const pct = Math.min(100, Math.round((span / 210) * 100));
  document.getElementById("orla-pct").textContent = `${pct}%`;
  document.getElementById("bar-orla").style.width = `${pct}%`;

  if (pct >= 100) {
    state.orlaMedalEarned = true;
    state.citizenship = Math.min(100, state.citizenship + 15);
    state.health = Math.min(100, state.health + 10);
    addMedal("🏅 Explorador da Orla BC");
    completeActivity(true);
    audioEngine.playSuccess();
    showToast("🏅 PARABÉNS! Você caminhou toda a orla de BC e ganhou Medalha + Atividade Gratuita!", "success");
  }
}

function addMedal(label) {
  if (state.medals.includes(label)) return;
  state.medals.push(label);
  const row = document.getElementById("medals-list");
  const span = document.createElement("span");
  span.className = "medal-chip";
  span.textContent = label;
  row.appendChild(span);
}

// DESAFIOS RELÂMPAGO CRONOMETRADOS & EVENTOS CLIMÁTICOS
function triggerRandomDynamicEvent() {
  const pool = [
    {
      id: "heat_hydrate",
      icon: "☀️",
      title: "Sol Forte! Hidrate-se Agora!",
      desc: "O clima está muito ensolarado! Beba água do Cooler ou compre em um Quiosque/Restaurante antes que o tempo zere!",
      seconds: 45,
      quickBtn: state.coolerWater > 0 ? "💧 Beber Água do Cooler" : null,
      onFail: () => {
        state.health = Math.max(0, state.health - 10);
        showToast("🥵 Tempo esgotado! Desidratação leve por falta de água (-10 Saúde).", "danger");
      }
    },
    {
      id: "storm_alert",
      icon: "⛈️",
      title: "TEMPESTADE CHEGANDO! Saia da Água Imediatamente!",
      desc: "Raios se aproximam! Saia do mar/areia e entre em uma construção fechada (Hotel, Museu, Cinema, Mercado ou Quiosque)!",
      seconds: 35,
      weather: "storm",
      onFail: () => {
        state.health = Math.max(0, state.health - 18);
        showToast("⚡ Relâmpago próximo! Nunca fique na água ou praia aberta durante tempestade (-18 Saúde).", "danger");
      }
    },
    {
      id: "et_invasion",
      icon: "👽",
      title: "OS ETs DE BC ESTÃO CHEGANDO! FUJA DELES!",
      desc: "Disco voador na orla! Corra, use o patinete ou entre em um prédio até o cronômetro zerar!",
      seconds: 30,
      onSuccess: () => {
        state.citizenship = Math.min(100, state.citizenship + 10);
        state.mood = Math.min(100, state.mood + 10);
        showToast("🛸 Você escapou dos ETs de Balneário Camboriú sem pegar virose! (+10 Cidadania)", "success");
      }
    },
    {
      id: "lost_child",
      icon: "🆘",
      title: "CRIANÇA PERDIDA NA PRAIA!",
      desc: "Procure a criança de camiseta amarela na faixa de areia e leve-a até a Base Colônia BC / Guarda-Vidas!",
      seconds: 75,
      onStart: () => world3d.spawnLostChild(),
      onFail: () => {
        world3d.removeLostChild();
        showToast("⏰ O guarda-vidas localizou a criança. Fique atento aos chamados cidadãos!", "warn");
      }
    }
  ];

  // Alterna também chuva leve ocasional
  if (Math.random() < 0.25 && state.weather === "sunny") {
    state.weather = "rain";
    world3d.setWeatherVisual("rain");
    updateColonyProposal();
    showToast("🌧️ Começou uma chuva de verão! Que tal visitar o Museu Aquático ou o Cinema na Rua de Trás?", "warn");
    return;
  }

  const ev = pool[Math.floor(Math.random() * pool.length)];
  startTimedChallenge(ev);
}

function startTimedChallenge(ev) {
  state.activeChallenge = { ...ev, remaining: ev.seconds };
  if (ev.weather) {
    state.weather = ev.weather;
    world3d.setWeatherVisual(ev.weather);
    audioEngine.playThunder();
    updateColonyProposal();
  }
  if (ev.id === "et_invasion") audioEngine.playUFO();
  if (ev.onStart) ev.onStart();

  const banner = document.getElementById("challenge-banner");
  document.getElementById("challenge-icon").textContent = ev.icon;
  document.getElementById("challenge-title").textContent = ev.title;
  document.getElementById("challenge-desc").textContent = ev.desc;
  const qBtn = document.getElementById("btn-challenge-quick");
  if (ev.quickBtn) {
    qBtn.textContent = ev.quickBtn;
    qBtn.classList.remove("hidden");
  } else {
    qBtn.classList.add("hidden");
  }
  banner.classList.remove("hidden");

  state.challengeTimerId = setInterval(() => {
    if (!state.activeChallenge) return;
    state.activeChallenge.remaining--;
    const s = Math.max(0, state.activeChallenge.remaining);
    document.getElementById("challenge-timer").textContent = `00:${String(s).padStart(2, "0")}`;

    // Verifica resolução automática do desafio de tempestade (entrar em local coberto seguro)
    if (state.activeChallenge.id === "storm_alert" && state.nearbyLocation && state.nearbyLocation.indoorSafe) {
      resolveActiveChallenge(true, "⛈️ Abrigo seguro alcançado a tempo! (+15 Cidadania)");
      return;
    }

    if (s <= 0) {
      const finished = state.activeChallenge;
      clearInterval(state.challengeTimerId);
      state.activeChallenge = null;
      banner.classList.add("hidden");
      if (finished.weather) {
        state.weather = "sunny";
        world3d.setWeatherVisual("sunny");
        updateColonyProposal();
      }
      if (finished.onSuccess) finished.onSuccess();
      if (finished.onFail) finished.onFail();
    }
  }, 1000);
}

function resolveActiveChallenge(success, msg) {
  if (!state.activeChallenge) return;
  const ev = state.activeChallenge;
  clearInterval(state.challengeTimerId);
  state.activeChallenge = null;
  document.getElementById("challenge-banner").classList.add("hidden");
  if (ev.weather) {
    state.weather = "sunny";
    world3d.setWeatherVisual("sunny");
    updateColonyProposal();
  }
  if (success) {
    state.citizenship = Math.min(100, state.citizenship + 15);
    state.health = Math.min(100, state.health + 8);
    audioEngine.playSuccess();
    showToast(msg, "success");
  }
}

// PROPOSTA DINÂMICA DA COLÔNIA DE FÉRIAS BC
function updateColonyProposal() {
  const tipEl = document.getElementById("colony-tip");
  if (state.weather === "rain" || state.weather === "storm") {
    tipEl.textContent = "🌧️ Colônia BC (Plano Chuva): Vá para a Rua de Trás! Visite o Museu Aquático BC ou o Cinema Litoral.";
  } else if (state.hour < 10) {
    tipEl.textContent = "☀️ Colônia BC (Manhã): Tome café da manhã, passe protetor solar e jogue na Arena de Beach Soccer (Grátis)!";
  } else if (state.hour < 14.5) {
    tipEl.textContent = "🍽️ Colônia BC (Meio-Dia): Hora de almoçar (11:30–14:30), fazer 1 amigo e colher conchinhas na praia!";
  } else {
    tipEl.textContent = "🚡 Colônia BC (Tarde/Noite): Conheça o Bondinho + Tirolesa no Unipraias ou pesque no Molhe da Barra Sul!";
  }
}

// DETECÇÃO DE PROXIMIDADE COM LOCAIS E PATINETES
function checkNearbyLocations() {
  if (!world3d.playerMesh) return;
  const px = world3d.playerMesh.position.x;
  const pz = world3d.playerMesh.position.z;

  // Verifica estações de patinete primeiro
  if (!state.onScooter) {
    for (const st of GAME_CONFIG.scooterStations) {
      if (Math.hypot(px - st.x, pz - st.z) < 3.8) {
        state.nearbyLocation = {
          id: st.id,
          name: `🛴 ${st.name}`,
          desc: "Mobilidade elétrica no calçadão! Não invada a pista dos carros.",
          options: [
            { id: "rent_scooter", label: "Subir e Pilotar Patinete Elétrico (Grátis Colônia)", cost: 0, type: "scooter", info: "Use WASD no calçadão!" }
          ]
        };
        showInteractPrompt(`🛴 ${st.name} — Pressione [E]`);
        return;
      }
    }
  }

  for (const loc of GAME_CONFIG.locations) {
    const dist = Math.hypot(px - loc.x, pz - loc.z);
    if (dist <= Math.max(loc.w, loc.d) * 0.65 + 3.2) {
      state.nearbyLocation = loc;
      showInteractPrompt(`${loc.name} — Pressione [E]`);
      return;
    }
  }

  state.nearbyLocation = null;
  document.getElementById("interact-prompt").classList.add("hidden");
}

function showInteractPrompt(text) {
  const box = document.getElementById("interact-prompt");
  document.getElementById("interact-text").textContent = text;
  box.classList.remove("hidden");
}

function openLocationModal(loc) {
  const modal = document.getElementById("action-modal");
  document.getElementById("modal-title").textContent = loc.name;
  document.getElementById("modal-subtitle").textContent = `${loc.avenue ? loc.avenue + " • " : ""}${loc.desc}`;

  const grid = document.getElementById("modal-options");
  grid.innerHTML = "";

  loc.options.forEach((opt) => {
    const card = document.createElement("div");
    card.className = "option-card";
    card.innerHTML = `
      <div class="option-info">
        <h4>${opt.label}</h4>
        <p>${opt.info}</p>
      </div>
      <button class="option-btn ${opt.cost === 0 ? "free-btn" : ""}" ${state.money < opt.cost ? "disabled" : ""}>
        ${opt.cost === 0 ? "GRÁTIS" : `R$ ${opt.cost},00`}
      </button>
    `;
    card.querySelector("button").addEventListener("click", () => executeOption(loc, opt));
    grid.appendChild(card);
  });

  modal.classList.remove("hidden");
}

function executeOption(loc, opt) {
  if (state.money < opt.cost) {
    showToast("💸 Saldo insuficiente! Economize na Rua de Trás ou faça atividades gratuitas.", "danger");
    return;
  }

  state.money -= opt.cost;
  if (opt.mood) state.mood = Math.min(100, state.mood + opt.mood);
  if (opt.health) state.health = Math.min(100, state.health + opt.health);
  if (opt.hydration) state.hydration = Math.min(100, state.hydration + opt.hydration);
  if (opt.hunger) {
    state.hunger = Math.min(100, state.hunger + opt.hunger);
    state.hoursSinceLastMeal = 0;
    state.mealsCountSinceToilet++;
  }
  if (opt.citizenship) state.citizenship = Math.min(100, state.citizenship + opt.citizenship);

  switch (opt.type) {
    case "breakfast":
      if (state.hour >= 6.5 && state.hour <= 10.5) {
        state.schedule.breakfast = true;
        showToast("☀️ Café da manhã concluído no horário certo!", "success");
      } else {
        showToast("☕ Lanche realizado (fora da janela de café da manhã).", "warn");
      }
      break;

    case "meal":
    case "meal_smart":
    case "breakfast_or_meal":
      if (state.hour >= 6.5 && state.hour <= 10.5 && !state.schedule.breakfast) {
        state.schedule.breakfast = true;
        showToast("☀️ Café da manhã econômico registrado!", "success");
      } else if (state.hour >= 11.3 && state.hour <= 15.0) {
        state.schedule.lunch = true;
        showToast("🍽️ Almoço realizado no horário saudável!", "success");
      } else {
        showToast("🍽️ Refeição realizada! Ciclo de 4h renovado.", "success");
      }
      break;

    case "drink":
      if (state.activeChallenge && state.activeChallenge.id === "heat_hydrate") {
        resolveActiveChallenge(true, "💧 Hidratação concluída dentro do cronômetro! (+15 Cidadania)");
      } else {
        showToast("🥥 Refrescante! Hidratação restaurada.", "success");
      }
      break;

    case "item_water":
      state.coolerWater++;
      showToast("🎒 Garrafa de água guardada no seu Cooler!", "success");
      break;

    case "item_sunscreen":
      state.sunscreenCharges += 3;
      state.sunscreenHours = 3.0;
      showToast("🧴 Protetor solar aplicado (3h de proteção) + frasco guardado na mochila!", "success");
      break;

    case "item_headphones":
      state.hasHeadphones = true;
      world3d.setHeadphonesVisible(true);
      document.getElementById("headphone-player").classList.remove("hidden");
      showToast("🎧 Fone de ouvido equipado! Use o mini-player para ouvir música moderna sem incomodar ninguém!", "success");
      break;

    case "hygiene":
      state.bladder = 100;
      state.mealsCountSinceToilet = 0;
      state.hygieneImmunityHours = 3.0;
      showToast("🚿 Higiene feita! Você ganhou 3 horas de imunidade contra virose.", "success");
      break;

    case "cure":
      state.hasVirose = false;
      showToast("💊 Virose curada com sucesso na Farmácia Solar!", "success");
      break;

    case "scooter":
      state.onScooter = true;
      document.getElementById("btn-dismount").classList.remove("hidden");
      showToast("🛴 Você subiu no Patinete Elétrico! Circule apenas no calçadão.", "success");
      break;

    case "deliver_child":
      if (world3d.followingChild) {
        world3d.removeLostChild();
        addMedal("🏅 Anjo da Orla");
        resolveActiveChallenge(true, "🆘 Criança entregue em segurança ao Guarda-Vidas! (+30 Cidadania + Medalha!)");
      } else {
        showToast("ℹ️ Nenhuma criança perdida acompanhando você no momento.", "warn");
      }
      break;

    case "activity":
      completeActivity(Boolean(opt.free));
      break;

    case "bondinho":
      if (completeActivity(false)) {
        world3d.rideMode = "bondinho";
        world3d.rideProgress = 0;
        showToast("🚡 Embarcando dentro da cabine do Bondinho até o Morro da Aguada!", "success");
      }
      break;

    case "tirolesa":
      if (completeActivity(false)) {
        world3d.rideMode = "tirolesa";
        world3d.rideProgress = 0;
        showToast("🪂 Descendo de Tirolesa ZipRider preso ao cabo de aço!", "success");
      }
      break;

    case "fishing":
      if (completeActivity(true)) {
        world3d.rideMode = "fishing";
        world3d.fishingRodGroup.visible = true;
        showToast("🎣 Pescando no Molhe da Barra Sul com vara, linha e boia!", "success");
        setTimeout(() => {
          if (world3d.rideMode === "fishing") {
            world3d.rideMode = null;
            world3d.fishingRodGroup.visible = false;
            showToast("🐟 Você fisgou um peixe e o devolveu ao mar (pesca esportiva)!", "success");
          }
        }, 4500);
      }
      break;

    case "sleep":
      if (loc.bedPos && world3d.playerMesh) {
        world3d.playerMesh.position.set(loc.bedPos.x, 0.75, loc.bedPos.z);
        world3d.playerMesh.rotation.x = -Math.PI / 2;
      }
      state.schedule.slept = true;
      showToast("😴 Deitando na cama da hospedagem... Amanhecendo às 07:00!", "success");
      setTimeout(() => {
        if (world3d.playerMesh) world3d.playerMesh.rotation.x = 0;
        advanceToNextMorning(true);
      }, 1500);
      break;
  }

  audioEngine.playSuccess();
  document.getElementById("action-modal").classList.add("hidden");
  updateHUD();
}

function completeActivity(isFree) {
  if (state.schedule.activitiesCount >= 3) {
    showToast("📅 Limite de 3 atividades por dia atingido! Descanse ou durma para o próximo dia.", "warn");
    return false;
  }
  if (state.schedule.activitiesCount === 2 && !state.schedule.freeActivityDone && !isFree) {
    showToast("🌿 Regra da Colônia BC: Sua 3ª atividade do dia precisa ser GRATUITA (ex.: Futebol, Conchinhas, Molhe ou Orla)!", "warn");
    return false;
  }

  state.schedule.activitiesCount++;
  if (isFree) state.schedule.freeActivityDone = true;
  showToast(`🎯 Atividade ${state.schedule.activitiesCount}/3 concluída! ${isFree ? "(Atividade Gratuita ✓)" : ""}`, "success");
  return true;
}

function advanceToNextMorning(sleptInBed) {
  if (state.day >= GAME_CONFIG.totalDays) {
    openFinalReportModal();
    return;
  }

  state.day++;
  state.hour = GAME_CONFIG.wakeUpHour; // Sempre amanhece às 07:00
  state.weather = "sunny";
  world3d.setWeatherVisual("sunny");

  if (sleptInBed) {
    state.health = Math.min(100, state.health + 15);
    state.mood = Math.min(100, state.mood + 15);
  }

  // Reseta cronograma para o novo dia
  state.schedule = {
    breakfast: false,
    activitiesCount: 0,
    freeActivityDone: false,
    friendMade: false,
    lunch: false,
    slept: false
  };

  updateColonyProposal();
  showToast(`🌅 Bom dia! Dia ${state.day}/${GAME_CONFIG.totalDays} — 07:00 da manhã! Confira o novo cronograma.`, "success");
}

function bindHudEvents() {
  document.getElementById("btn-close-modal").addEventListener("click", () => {
    document.getElementById("action-modal").classList.add("hidden");
  });

  document.getElementById("btn-interact-action").addEventListener("click", () => {
    if (state.nearbyLocation) openLocationModal(state.nearbyLocation);
  });

  document.getElementById("btn-toggle-audio").addEventListener("click", (e) => {
    const muted = audioEngine.toggleMute();
    e.target.textContent = muted ? "🔇" : "🔊";
  });

  // Mochila / Cooler
  document.getElementById("btn-open-cooler").addEventListener("click", () => {
    openLocationModal({
      name: "🎒 Sua Mochila & Cooler Térmico",
      desc: "Itens comprados com economia para usar a qualquer momento:",
      options: [
        {
          id: "use_water",
          label: `💧 Beber Água Gelada do Cooler (${state.coolerWater} disponíveis)`,
          cost: 0,
          type: "drink",
          hydration: 45,
          info: state.coolerWater > 0 ? "Hidratação imediata sem gastar!" : "Compre mais água no Supermercado da Rua de Trás."
        },
        {
          id: "use_sunscreen",
          label: `🧴 Passar Protetor Solar (${state.sunscreenCharges} doses)`,
          cost: 0,
          type: "apply_sun_bag",
          info: "Protege sua pele por 3 horas no sol."
        }
      ]
    });
  });

  // Botão rápido no desafio de calor
  document.getElementById("btn-challenge-quick").addEventListener("click", () => {
    if (state.coolerWater > 0) {
      state.coolerWater--;
      state.hydration = Math.min(100, state.hydration + 45);
      resolveActiveChallenge(true, "💧 Você usou a água do seu Cooler a tempo! Planejamento nota 10!");
    }
  });

  // Fazer 1 Amigo (interagir com NPC/colega próximo)
  document.getElementById("btn-make-friend").addEventListener("click", () => {
    if (state.schedule.friendMade) {
      showToast("🤝 Você já fez um novo amigo hoje!", "success");
      return;
    }
    state.schedule.friendMade = true;
    state.mood = Math.min(100, state.mood + 15);
    state.citizenship = Math.min(100, state.citizenship + 8);
    audioEngine.playSuccess();
    showToast("🤝 Você conversou e fez um novo amigo na Colônia de Férias BC! (+Cidadania)", "success");
    updateHUD();
  });

  // Colher Conchinhas na Praia (Grátis)
  document.getElementById("btn-collect-shells").addEventListener("click", () => {
    if (!world3d.playerMesh || world3d.playerMesh.position.x > 1) {
      showToast("🏖️ Caminhe até a faixa de areia perto do mar para colher conchinhas!", "warn");
      return;
    }
    if (completeActivity(true)) {
      state.mood = Math.min(100, state.mood + 14);
      audioEngine.playSuccess();
      showToast("🐚 Você colheu lindas conchinhas na beira do mar! (Atividade Gratuita ✓)", "success");
      updateHUD();
    }
  });

  // Chutar Bola na Arena Beach Soccer
  document.getElementById("btn-kick-ball").addEventListener("click", () => {
    if (world3d.kickSoccerBall()) {
      showToast("⚽ Chute direto para o gol na Arena Oficial de Beach Soccer!", "success");
    } else {
      showToast("⚽ Aproxime-se da bola na Arena de Beach Soccer (areia central) para chutar!", "warn");
    }
  });

  // Contraste Educativo: Som Alto sem Fone de Ouvido
  document.getElementById("btn-loud-speaker").addEventListener("click", () => {
    if (state.hasHeadphones) {
      showToast("🎧 Você já tem fones de ouvido! Use o player lateral para ouvir música com respeito.", "success");
      return;
    }
    state.citizenship = Math.max(0, state.citizenship - 5);
    audioEngine.playWhistle();
    showToast("📢 Poluição sonora! Ligar caixa de som alta na praia incomoda os outros (-5 Cidadania). Compre um Fone de Ouvido!", "danger");
    updateHUD();
  });

  // Descer do Patinete
  document.getElementById("btn-dismount").addEventListener("click", () => {
    state.onScooter = false;
    document.getElementById("btn-dismount").classList.add("hidden");
    showToast("🚶 Você desceu do patinete elétrico.", "success");
  });

  // Mini-player de Música Moderna de Praia no Fone
  document.getElementById("btn-toggle-music").addEventListener("click", (e) => {
    if (audioEngine.musicPlaying) {
      audioEngine.stopHeadphoneMusic();
      e.target.textContent = "▶️ Tocar";
    } else {
      const track = document.getElementById("music-track-select").value;
      audioEngine.startHeadphoneMusic(track);
      e.target.textContent = "⏸️ Pausar";
      showToast("🎶 Curtindo música moderna de praia no fone sem incomodar ninguém!", "success");
    }
  });

  document.getElementById("music-track-select").addEventListener("change", (e) => {
    if (audioEngine.musicPlaying) {
      audioEngine.startHeadphoneMusic(e.target.value);
    }
  });

  // Relatório / Boletim do Aluno
  document.getElementById("btn-report").addEventListener("click", openFinalReportModal);
}

function onBeachSoccerGoal(goals) {
  audioEngine.playSuccess();
  state.mood = Math.min(100, state.mood + 10);
  showToast(`🥅 GOOOOOL NA ARENA DE BEACH SOCCER! Placar: ${goals} x 0!`, "success");
}

function openFinalReportModal() {
  const modal = document.getElementById("action-modal");
  document.getElementById("modal-title").textContent = `📊 Boletim Educativo — ${state.playerName}`;
  document.getElementById("modal-subtitle").textContent = `Resumo da viagem de 3 dias em Balneário Camboriú (Versão 4.0)`;

  const finalScore = Math.round((state.health + state.citizenship + state.mood) / 3 + (state.money / 100));
  const grid = document.getElementById("modal-options");
  grid.innerHTML = `
    <div class="option-card">
      <div class="option-info">
        <h4>💰 Educação Financeira</h4>
        <p>Saldo restante: <strong>R$ ${state.money.toFixed(2)}</strong> (de R$ 3.500,00 iniciais)</p>
      </div>
    </div>
    <div class="option-card">
      <div class="option-info">
        <h4>❤️ Saúde & Bem-Estar</h4>
        <p>Saúde: <strong>${Math.round(state.health)}/100</strong> • Hidratação: <strong>${Math.round(state.hydration)}/100</strong> • Humor: <strong>${Math.round(state.mood)}/100</strong></p>
      </div>
    </div>
    <div class="option-card">
      <div class="option-info">
        <h4>🏅 Cidadania & Conquistas</h4>
        <p>Cidadania: <strong>${Math.round(state.citizenship)}/100</strong> • Medalhas: <strong>${state.medals.join(", ") || "Nenhuma ainda"}</strong></p>
      </div>
    </div>
    <div class="option-card">
      <div class="option-info">
        <h4>🌟 Pontuação Geral do(a) Aluno(a): ${finalScore} pts</h4>
        <p>Excelente trabalho aplicando planejamento, saúde e cidadania!</p>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");
}

function updateHUD() {
  const h = Math.floor(state.hour);
  const m = Math.floor((state.hour - h) * 60);
  document.getElementById("hud-day").textContent = `Dia ${state.day}/${GAME_CONFIG.totalDays}`;
  document.getElementById("hud-clock").textContent = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  document.getElementById("hud-weather").textContent =
    state.weather === "storm" ? "⛈️ Tempestade" : state.weather === "rain" ? "🌧️ Chuva" : "☀️ Sol";
  document.getElementById("hud-money").textContent = `R$ ${state.money.toFixed(2).replace(".", ",")}`;

  setBar("health", state.health, `${Math.round(state.health)}`);
  setBar("hydration", state.hydration, `${Math.round(state.hydration)}`);
  setBar("hunger", state.hunger, `${Math.round(state.hunger)}`);
  setBar("bladder", state.bladder, `${Math.round(state.bladder)}`);
  setBar("sunscreen", (state.sunscreenHours / 3) * 100, `${state.sunscreenHours.toFixed(1)}h`);
  setBar("mood", state.mood, `${Math.round(state.mood)}`);
  setBar("citizenship", state.citizenship, `${Math.round(state.citizenship)}`);

  // Atualiza Checklist do Cronograma Diário
  toggleCheck("chk-breakfast", state.schedule.breakfast, "Café da Manhã (07:00–09:30)");
  toggleCheck("chk-act1", state.schedule.activitiesCount >= 1, "Atividade 1 do Dia");
  toggleCheck("chk-act2", state.schedule.activitiesCount >= 2, "Atividade 2 do Dia");
  toggleCheck("chk-act3", state.schedule.activitiesCount >= 3, "Atividade 3 do Dia");
  toggleCheck("chk-free", state.schedule.freeActivityDone, "Incluir 1 Atividade Gratuita");
  toggleCheck("chk-friend", state.schedule.friendMade, "Fazer 1 Novo Amigo");
  toggleCheck("chk-lunch", state.schedule.lunch, "Almoçar no Horário (11:30–14:30)");
  toggleCheck("chk-sleep", state.schedule.slept, "Dormir na Cama da Hospedagem");
}

function setBar(key, pct, label) {
  const clamped = Math.max(0, Math.min(100, pct));
  document.getElementById(`bar-${key}`).style.width = `${clamped}%`;
  document.getElementById(`val-${key}`).textContent = label;
}

function toggleCheck(id, done, text) {
  const el = document.getElementById(id);
  el.textContent = `${done ? "✅" : "⬜"} ${text}`;
  el.classList.toggle("done", done);
}

function showToast(msg, type = "info") {
  const container = document.getElementById("toast-container");
  const div = document.createElement("div");
  div.className = `toast ${type}`;
  div.textContent = msg;
  container.appendChild(div);
  setTimeout(() => div.remove(), 4800);
}
