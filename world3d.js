// MUNDO 3D INTERATIVO — BALNEÁRIO CAMBORIÚ (THREE.JS)
// Inclui: Duas Avenidas + Travessas, Faixas de Pedestre, Prédios Recuados com Colisão,
// Interiores Visíveis com Camas, Supermercado, Museu Aquático, Cinema, Unipraias (Bondinho + Tirolesa),
// Arena Oficial de Beach Soccer com Física de Bola, Molhe com Vara/Boia, Patinetes, ETs, Guarda e Chuva 3D.

class BeachWorld3D {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x7dd3fc);
    this.scene.fog = new THREE.FogExp2(0x7dd3fc, 0.0032);

    this.camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 600);
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.container.appendChild(this.renderer.domElement);

    this.cameraYaw = 0; // Ângulo horizontal da câmera (controlado pelas Setas)
    this.cameraPitch = 0.42;

    this.colliders = []; // Caixas de colisão sólida dos prédios e estruturas
    this.cars = [];
    this.npcs = [];
    this.ets = [];
    this.shells = [];
    this.scooters = [];
    this.rainSystem = null;
    this.ufoMesh = null;

    // Estado da Bola da Arena Beach Soccer
    this.soccerBall = null;
    this.ballVelocity = new THREE.Vector3(0, 0, 0);
    this.scoreA = 0;
    this.scoreB = 0;

    // Estado do Bondinho & Tirolesa Unipraias
    this.cableCar = null;
    this.ziplineHarness = null;
    this.rideMode = null; // null | 'bondinho' | 'tirolesa' | 'fishing' | 'sleeping'
    this.rideProgress = 0;

    // Vara de pesca e boia
    this.fishingRodGroup = null;
    this.fishingBobber = null;

    // Criança perdida
    this.lostChildMesh = null;
    this.followingChild = false;

    this._setupLights();
    this._buildTerrainAndAvenues();
    this._buildBuildingsAndInteriors();
    this._buildBeachSoccerArena();
    this._buildPierAndPirateShip();
    this._buildUnipraiasSystem();
    this._buildTrafficAndOfficer();
    this._buildScootersAndShells();
    this._buildCrowdAndETs();
    this._buildRainParticles();

    window.addEventListener("resize", () => this._onResize());
  }

  _setupLights() {
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.68);
    this.scene.add(this.ambientLight);

    this.sunLight = new THREE.DirectionalLight(0xfffbeb, 0.95);
    this.sunLight.position.set(60, 110, 40);
    this.sunLight.castShadow = true;
    this.scene.add(this.sunLight);
  }

  _addBox(w, h, d, color, x, y, z, solid = false, opacity = 1.0) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mat = new THREE.MeshLambertMaterial({
      color,
      transparent: opacity < 1.0,
      opacity
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    mesh.castShadow = opacity === 1.0;
    this.scene.add(mesh);

    if (solid) {
      this.colliders.push({
        minX: x - w / 2 - 0.6,
        maxX: x + w / 2 + 0.6,
        minZ: z - d / 2 - 0.6,
        maxZ: z + d / 2 + 0.6
      });
    }
    return mesh;
  }

  _buildTerrainAndAvenues() {
    // Oceano Atlântico (X < -12)
    this.seaMesh = this._addBox(120, 1, 340, 0x0284c7, -72, -0.45, 0, false, 0.92);

    // Faixa de Areia (X: -12 a 0)
    this._addBox(12, 0.4, 340, 0xfde68a, -6, -0.1, 0, false);

    // Calçadão com desenho de ondas (X: 0 a 8)
    this._addBox(8, 0.5, 340, 0xe2e8f0, 4, 0, 0, false);
    for (let z = -150; z <= 150; z += 12) {
      this._addBox(3.5, 0.52, 4, 0x334155, 4, 0.01, z, false);
    }

    // Avenida Atlântica — Duas Faixas + Canteiro (X: 8 a 20)
    this._addBox(12, 0.45, 340, 0x334155, 14, -0.05, 0, false);
    // Linha divisória amarela
    for (let z = -155; z <= 155; z += 8) {
      this._addBox(0.25, 0.47, 4, 0xfacc15, 14, -0.03, z, false);
    }

    // Solo Urbano Central (X: 20 a 46)
    this._addBox(26, 0.45, 340, 0x94a3b8, 33, -0.05, 0, false);

    // Rua de Trás / Avenida Brasil — Duas Faixas (X: 46 a 58)
    this._addBox(12, 0.45, 340, 0x334155, 52, -0.05, 0, false);
    for (let z = -155; z <= 155; z += 8) {
      this._addBox(0.25, 0.47, 4, 0xfacc15, 52, -0.03, z, false);
    }

    // Solo Oeste — Lado da Rua de Trás (X: 58 a 95)
    this._addBox(37, 0.45, 340, 0x64748b, 76.5, -0.05, 0, false);

    // Travessas ligando Av. Atlântica <-> Rua de Trás (Circuito Completo!)
    [-110, -55, 5, 50, 105].forEach((tz) => {
      this._addBox(38, 0.46, 7, 0x334155, 33, -0.04, tz, false);
    });

    // Faixas de Pedestres Brancas nas Duas Avenidas
    GAME_CONFIG.crosswalksZ.forEach((cz) => {
      for (let stripe = -2.2; stripe <= 2.2; stripe += 1.1) {
        this._addBox(11.2, 0.48, 0.55, 0xffffff, 14, -0.02, cz + stripe, false);
        this._addBox(11.2, 0.48, 0.55, 0xffffff, 52, -0.02, cz + stripe, false);
      }
    });

    // Morro da Aguada / Unipraias (Sudeste — recuado da Av. Atlântica)
    this._addBox(26, 22, 26, 0x15803d, 38, 11, 132, true);
  }

  _buildBuildingsAndInteriors() {
    // 1. GRAND HOTEL FRENTE-MAR (Interior visível com cama king-size!)
    this._addBox(10, 18, 12, 0xf8fafc, 28, 9, -85, true);
    // Vitrine / Suíte térrea envidraçada com cama visível
    this._addBox(10.3, 3.6, 10, 0xbae6fd, 28, 2.0, -85, false, 0.35);
    this._addBox(2.4, 0.7, 3.2, 0xffffff, 26, 0.6, -85, false); // Colchão
    this._addBox(2.4, 0.75, 1.2, 0x0284c7, 26, 0.65, -84, false); // Cobertor

    // 2. POUSADA BRISA DO MAR (Interior visível com cama)
    this._addBox(9, 8, 10, 0xfef08a, 33, 4, -30, true);
    this._addBox(9.3, 3.0, 8, 0xbae6fd, 33, 1.7, -30, false, 0.35);
    this._addBox(2.2, 0.65, 3.0, 0xffffff, 33, 0.55, -30, false);
    this._addBox(2.2, 0.7, 1.1, 0xf59e0b, 33, 0.6, -29, false);

    // 3. HOTEL ECONÔMICO POPULAR (Rua de Trás — Interior visível com cama)
    this._addBox(10, 11, 12, 0xe0f2fe, 65, 5.5, -70, true);
    this._addBox(10.3, 3.2, 9, 0xbae6fd, 65, 1.8, -70, false, 0.35);
    this._addBox(2.2, 0.65, 3.0, 0xffffff, 65, 0.55, -70, false);
    this._addBox(2.2, 0.7, 1.1, 0x16a34a, 65, 0.6, -69, false);

    // 4. ÁREA DE CAMPING & BARRACAS COM CAMAS DE CAMPING (Rua de Trás Sul)
    this._addBox(12, 0.5, 14, 0x22c55e, 65, 0.1, 75, false);
    // Tenda triangular aberta + cama de camping visível
    const tentGeo = new THREE.ConeGeometry(3.2, 3.2, 4);
    const tentMat = new THREE.MeshLambertMaterial({ color: 0xf97316, transparent: true, opacity: 0.78 });
    const tent = new THREE.Mesh(tentGeo, tentMat);
    tent.position.set(65, 1.8, 75);
    tent.rotation.y = Math.PI / 4;
    this.scene.add(tent);
    this._addBox(1.8, 0.5, 2.8, 0xfef08a, 65, 0.45, 75, false); // Cama/colchonete interno

    // 5. SUPERMERCADO ECONÔMICO BC (Rua de Trás — prateleiras visíveis na vitrine)
    this._addBox(11, 6.5, 14, 0xdc2626, 65, 3.25, -20, true);
    this._addBox(11.3, 3.2, 11, 0xffffff, 65, 1.8, -20, false, 0.35);
    // Prateleiras coloridas internas
    [-23, -20, -17].forEach((sz, i) => {
      this._addBox(1.2, 2.2, 1.8, i % 2 === 0 ? 0x22c55e : 0xfacc15, 63, 1.3, sz, false);
    });

    // 6. MUSEU AQUÁTICO BC (Oceanic Aquarium — tanque azul iluminado visível!)
    this._addBox(11, 7.5, 13, 0x1d4ed8, 65, 3.75, 25, true);
    this._addBox(11.4, 3.6, 10, 0x06b6d4, 65, 2.1, 25, false, 0.55); // Tanque aquário

    // 7. CINEMA LITORAL BC (Letreiro e fachada)
    this._addBox(10, 8, 12, 0x312e81, 33, 4, 65, true);
    this._addBox(10.3, 1.4, 9, 0xfacc15, 33, 6.5, 65, false); // Marquise luminosa

    // 8. RESTAURANTE POR QUILO & RESTAURANTE FRENTE-MAR
    this._addBox(9, 5.5, 10, 0x16a34a, 33, 2.75, 20, true); // Por Quilo
    this._addBox(9, 6.0, 10, 0xea580c, 27, 3.0, -40, true); // Frente-Mar

    // 9. FARMÁCIA SOLAR & SANITÁRIO/DUCHAS & QUIOSQUE & COLÔNIA BC
    this._addBox(8, 5.0, 8, 0xffffff, 33, 2.5, 95, true); // Farmácia
    this._addBox(1.2, 3.0, 0.5, 0xdc2626, 28.8, 3.2, 95, false); // Cruz vermelha
    this._addBox(3.5, 3.4, 4.5, 0x0284c7, 5, 1.7, 32, true); // Sanitário & Duchas
    this._addBox(3.5, 3.2, 5.5, 0xf59e0b, 5, 1.6, -15, true); // Quiosque Central
    this._addBox(4.0, 3.2, 5.0, 0x10b981, 2, 1.6, -2, false); // Tenda Colônia BC
  }

  _buildBeachSoccerArena() {
    // ARENA OFICIAL DE BEACH SOCCER NA AREIA (X: -6, Z: 22)
    const cx = -6;
    const cz = 22;

    // Linhas brancas da quadra (7m x 14m)
    this._addBox(7.2, 0.12, 0.18, 0xffffff, cx, 0.14, cz - 7, false);
    this._addBox(7.2, 0.12, 0.18, 0xffffff, cx, 0.14, cz + 7, false);
    this._addBox(0.18, 0.12, 14, 0xffffff, cx - 3.5, 0.14, cz, false);
    this._addBox(0.18, 0.12, 14, 0xffffff, cx + 3.5, 0.14, cz, false);
    this._addBox(7.0, 0.12, 0.15, 0xffffff, cx, 0.14, cz, false); // Meio-campo

    // Traves Oficiais + Redes (Norte e Sul da quadra)
    [-7, 7].forEach((offsetZ) => {
      const gz = cz + offsetZ;
      this._addBox(0.16, 1.6, 0.16, 0xfacc15, cx - 1.4, 0.9, gz, false);
      this._addBox(0.16, 1.6, 0.16, 0xfacc15, cx + 1.4, 0.9, gz, false);
      this._addBox(2.96, 0.16, 0.16, 0xfacc15, cx, 1.7, gz, false);
      // Rede do gol
      this._addBox(2.8, 1.5, 0.9, 0xffffff, cx, 0.85, gz + (offsetZ > 0 ? 0.45 : -0.45), false, 0.35);
    });

    // Arquibancada de Madeira Lateral + Placar Oficial
    this._addBox(1.8, 1.4, 10, 0x92400e, cx + 4.8, 0.7, cz, true);
    this._addBox(0.4, 2.4, 2.4, 0x0f172a, cx + 4.8, 2.0, cz, false); // Placar

    // Bola Oficial de Beach Soccer com Física
    const ballGeo = new THREE.SphereGeometry(0.32, 16, 16);
    const ballMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    this.soccerBall = new THREE.Mesh(ballGeo, ballMat);
    this.soccerBall.position.set(cx, 0.42, cz);
    this.scene.add(this.soccerBall);
  }

  _buildPierAndPirateShip() {
    // MOLHE DE PEDRA DA BARRA SUL AVANÇANDO MAR ADENTRO (Z = 122, X de -2 até -26)
    this._addBox(24, 1.4, 4.2, 0x475569, -14, 0.5, 122, false);
    // Postes de iluminação no molhe
    [-6, -15, -24].forEach((px) => {
      this._addBox(0.25, 3.2, 0.25, 0x1e293b, px, 2.2, 120.5, false);
    });

    // BARCO PIRATA NA BAÍA (Z = 104, X = -19)
    this.pirateShip = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(4.5, 2.2, 11),
      new THREE.MeshLambertMaterial({ color: 0x78350f })
    );
    hull.position.y = 0.8;
    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 8),
      new THREE.MeshLambertMaterial({ color: 0x451a03 })
    );
    mast.position.y = 4.5;
    const sail = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 4.2, 4.5),
      new THREE.MeshLambertMaterial({ color: 0x111827 })
    );
    sail.position.y = 5.2;
    this.pirateShip.add(hull, mast, sail);
    this.pirateShip.position.set(-19, 0, 104);
    this.scene.add(this.pirateShip);
  }

  _buildUnipraiasSystem() {
    // ESTAÇÃO INFERIOR PARQUE UNIPRAIAS (Recuada da Av. Atlântica em X = 28, Z = 112)
    this._addBox(10, 6.5, 10, 0x0284c7, 28, 3.25, 112, true);

    // Cabo de aço do Bondinho (Estação X=28, Y=5, Z=112 -> Morro X=38, Y=22, Z=132)
    const startPt = new THREE.Vector3(28, 5.5, 112);
    const endPt = new THREE.Vector3(38, 22.5, 132);
    const cableGeo = new THREE.BufferGeometry().setFromPoints([startPt, endPt]);
    const cableLine = new THREE.Line(cableGeo, new THREE.LineBasicMaterial({ color: 0x1e293b }));
    this.scene.add(cableLine);

    // Cabine 3D do Bondinho
    this.cableCar = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 2.4, 2.6),
      new THREE.MeshLambertMaterial({ color: 0xfacc15, transparent: true, opacity: 0.82 })
    );
    this.cableCar.position.copy(startPt);
    this.scene.add(this.cableCar);

    // Cabo da Tirolesa (Morro X=38, Y=22, Z=132 -> Praia/Areia Laranjeiras X=-4, Y=2.5, Z=128)
    const zipStart = new THREE.Vector3(38, 22, 132);
    const zipEnd = new THREE.Vector3(-4, 2.5, 128);
    const zipGeo = new THREE.BufferGeometry().setFromPoints([zipStart, zipEnd]);
    this.scene.add(new THREE.Line(zipGeo, new THREE.LineBasicMaterial({ color: 0xdc2626 })));
  }

  _buildTrafficAndOfficer() {
    // Carros circulando no circuito das duas avenidas
    const carColors = [0xef4444, 0x3b82f6, 0xfacc15, 0x10b981, 0xf8fafc, 0xa855f7];
    for (let i = 0; i < 8; i++) {
      const car = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 1.1, 4.0),
        new THREE.MeshLambertMaterial({ color: carColors[i % carColors.length] })
      );
      body.position.y = 0.75;
      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.8, 2.2),
        new THREE.MeshLambertMaterial({ color: 0x1e293b })
      );
      cabin.position.y = 1.6;
      car.add(body, cabin);

      const onAtlantica = i % 2 === 0;
      const laneX = onAtlantica ? (i % 4 === 0 ? 11.2 : 16.8) : (i % 4 === 1 ? 49.2 : 54.8);
      const dir = (laneX === 11.2 || laneX === 49.2) ? 1 : -1;
      car.position.set(laneX, 0.2, -110 + i * 30);
      this.scene.add(car);
      this.cars.push({ mesh: car, laneX, dir, speed: 12 + (i % 3) * 2 });
    }

    // Guarda / Agente de Trânsito na Faixa Central
    this.officer = this._createHumanoid(0x1e3a8a, 0xfacc15, 1.0, 1.0);
    this.officer.position.set(8.2, 0.25, 0);
    this.scene.add(this.officer);
  }

  _buildScootersAndShells() {
    // Patinetes Elétricos estacionados nas estações
    GAME_CONFIG.scooterStations.forEach((st) => {
      for (let k = -1; k <= 1; k += 2) {
        const sc = new THREE.Group();
        const deck = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, 0.12, 1.2),
          new THREE.MeshLambertMaterial({ color: 0x22c55e })
        );
        deck.position.y = 0.25;
        const stem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.05, 1.1),
          new THREE.MeshLambertMaterial({ color: 0x0f172a })
        );
        stem.position.set(0, 0.8, 0.45);
        sc.add(deck, stem);
        sc.position.set(st.x, 0.25, st.z + k * 1.4);
        this.scene.add(sc);
        this.scooters.push({ mesh: sc, station: st });
      }
    });

    // Conchinhas coloridas espalhadas na faixa de areia (beira-mar)
    const shellColors = [0xffffff, 0xfbcfe8, 0xfde047, 0xfed7aa];
    for (let i = 0; i < 36; i++) {
      const shell = new THREE.Mesh(
        new THREE.ConeGeometry(0.22, 0.18, 6),
        new THREE.MeshLambertMaterial({ color: shellColors[i % shellColors.length] })
      );
      shell.position.set(-10.5 + (i % 5) * 1.2, 0.16, -115 + i * 6.5);
      this.scene.add(shell);
      this.shells.push(shell);
    }
  }

  _createHumanoid(shirtColor, skinColor = 0xfcd34d, scaleW = 1.0, scaleH = 1.0, style = "jogador", gender = "M") {
    const group = new THREE.Group();

    const torso = new THREE.Mesh(
      new THREE.BoxGeometry(0.75 * scaleW, 0.95 * scaleH, 0.42 * scaleW),
      new THREE.MeshLambertMaterial({ color: shirtColor })
    );
    torso.position.y = 1.15 * scaleH;

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 14, 14),
      new THREE.MeshLambertMaterial({ color: skinColor })
    );
    head.position.y = 1.92 * scaleH;

    const legMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.26 * scaleW, 0.7 * scaleH, 0.28), legMat);
    leftLeg.position.set(-0.2 * scaleW, 0.35 * scaleH, 0);
    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.26 * scaleW, 0.7 * scaleH, 0.28), legMat);
    rightLeg.position.set(0.2 * scaleW, 0.35 * scaleH, 0);

    group.add(torso, head, leftLeg, rightLeg);

    // Acessório por estilo
    if (style === "cowboy") {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 12), new THREE.MeshLambertMaterial({ color: 0x78350f }));
      brim.position.y = 2.2 * scaleH;
      group.add(brim);
    } else if (style === "maloqueiro") {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.65), new THREE.MeshLambertMaterial({ color: 0x111827 }));
      cap.position.set(0, 2.2 * scaleH, 0.1);
      group.add(cap);
    } else if (gender === "F") {
      const hair = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.45, 0.45), new THREE.MeshLambertMaterial({ color: 0x451a03 }));
      hair.position.set(0, 1.85 * scaleH, -0.15);
      group.add(hair);
    }

    // Fone de ouvido (invisível até o jogador comprar e equipar!)
    const headphones = new THREE.Group();
    const earL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.24), new THREE.MeshLambertMaterial({ color: 0x38bdf8 }));
    earL.position.set(-0.36, 1.92 * scaleH, 0);
    const earR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.24), new THREE.MeshLambertMaterial({ color: 0x38bdf8 }));
    earR.position.set(0.36, 1.92 * scaleH, 0);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.1), new THREE.MeshLambertMaterial({ color: 0x0f172a }));
    band.position.set(0, 2.26 * scaleH, 0);
    headphones.add(earL, earR, band);
    headphones.visible = false;
    group.add(headphones);
    group.userData.headphones = headphones;

    return group;
  }

  createPlayerAvatar(gender, style, colorHex) {
    if (this.playerMesh) this.scene.remove(this.playerMesh);
    const colorNum = parseInt(colorHex.replace("#", "0x"), 16);
    const scaleW = style === "gordinho" ? 1.42 : 1.0;
    const scaleH = style === "alto" ? 1.26 : 1.0;

    this.playerMesh = this._createHumanoid(colorNum, 0xfcd34d, scaleW, scaleH, style, gender);
    this.playerMesh.position.set(4, 0.25, -4);
    this.scene.add(this.playerMesh);

    // Vara de pesca + linha + boia acopláveis
    this.fishingRodGroup = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 3.2), new THREE.MeshLambertMaterial({ color: 0xf59e0b }));
    rod.rotation.z = Math.PI / 3;
    rod.position.set(-1.3, 1.8, 0);
    this.fishingBobber = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), new THREE.MeshLambertMaterial({ color: 0xef4444 }));
    this.fishingBobber.position.set(-2.8, 0.3, 0);
    this.fishingRodGroup.add(rod, this.fishingBobber);
    this.fishingRodGroup.visible = false;
    this.playerMesh.add(this.fishingRodGroup);
  }

  setHeadphonesVisible(visible) {
    if (this.playerMesh && this.playerMesh.userData.headphones) {
      this.playerMesh.userData.headphones.visible = visible;
    }
  }

  _buildCrowdAndETs() {
    // Multidão Viva de Turistas / Colegas da Colônia no Calçadão e Areia
    const npcColors = [0xec4899, 0x06b6d4, 0x84cc16, 0xf97316, 0x8b5cf6, 0xeab308];
    for (let i = 0; i < 16; i++) {
      const npc = this._createHumanoid(npcColors[i % npcColors.length]);
      const x = i % 2 === 0 ? 2.5 + (i % 4) : -4 - (i % 5);
      const z = -105 + i * 14;
      npc.position.set(x, 0.25, z);
      this.scene.add(npc);
      this.npcs.push({ mesh: npc, dir: i % 2 === 0 ? 1 : -1, speed: 2.2 + (i % 3) * 0.5 });
    }

    // ETs Verdes de Balneário Camboriú!
    for (let i = 0; i < 4; i++) {
      const et = this._createHumanoid(0x22c55e, 0x4ade80, 0.9, 1.12);
      et.position.set(-2 + i * 2, 0.25, -65 + i * 42);
      this.scene.add(et);
      this.ets.push({ mesh: et, vx: 1.5, vz: 1.8 });
    }

    // Disco Voador Luminoso (aparece no Alerta de ETs)
    this.ufoMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 4.2, 1.2, 16),
      new THREE.MeshLambertMaterial({ color: 0xa855f7 })
    );
    this.ufoMesh.position.set(0, 18, 0);
    this.ufoMesh.visible = false;
    this.scene.add(this.ufoMesh);
  }

  spawnLostChild() {
    if (this.lostChildMesh) this.scene.remove(this.lostChildMesh);
    this.lostChildMesh = this._createHumanoid(0xfacc15, 0xfcd34d, 0.72, 0.68);
    // Aparece na praia ou calçadão sul/norte
    const spawnZ = Math.random() > 0.5 ? 55 : -55;
    this.lostChildMesh.position.set(-3, 0.25, spawnZ);
    this.scene.add(this.lostChildMesh);
    this.followingChild = false;
  }

  removeLostChild() {
    if (this.lostChildMesh) {
      this.scene.remove(this.lostChildMesh);
      this.lostChildMesh = null;
    }
    this.followingChild = false;
  }

  _buildRainParticles() {
    const count = 900;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 140 + 20;
      positions[i * 3 + 1] = Math.random() * 45;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 260;
    }
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.28, transparent: true, opacity: 0.75 });
    this.rainSystem = new THREE.Points(geo, mat);
    this.rainSystem.visible = false;
    this.scene.add(this.rainSystem);
  }

  setWeatherVisual(weather) {
    if (weather === "sunny") {
      this.scene.background.setHex(0x7dd3fc);
      this.scene.fog.color.setHex(0x7dd3fc);
      this.ambientLight.intensity = 0.7;
      this.sunLight.intensity = 0.95;
      this.rainSystem.visible = false;
    } else if (weather === "rain") {
      this.scene.background.setHex(0x64748b);
      this.scene.fog.color.setHex(0x64748b);
      this.ambientLight.intensity = 0.48;
      this.sunLight.intensity = 0.4;
      this.rainSystem.visible = true;
    } else if (weather === "storm") {
      this.scene.background.setHex(0x1e293b);
      this.scene.fog.color.setHex(0x1e293b);
      this.ambientLight.intensity = 0.32;
      this.sunLight.intensity = 0.2;
      this.rainSystem.visible = true;
    }
  }

  kickSoccerBall() {
    if (!this.playerMesh || !this.soccerBall) return false;
    const dist = this.playerMesh.position.distanceTo(this.soccerBall.position);
    if (dist > 3.2) return false;

    const dir = new THREE.Vector3()
      .subVectors(this.soccerBall.position, this.playerMesh.position)
      .normalize();
    dir.y = 0.35;
    this.ballVelocity.copy(dir.multiplyScalar(14));
    audioEngine.playKick();
    return true;
  }

  canMoveTo(nx, nz) {
    if (nx < -24 || nx > 82 || nz < -132 || nz > 132) return false;
    for (const box of this.colliders) {
      if (nx >= box.minX && nx <= box.maxX && nz >= box.minZ && nz <= box.maxZ) {
        return false;
      }
    }
    return true;
  }

  update(dt, state) {
    const time = performance.now() * 0.001;

    // Animação suave do Barco Pirata nas ondas
    if (this.pirateShip) {
      this.pirateShip.position.y = Math.sin(time * 2) * 0.18;
      this.pirateShip.rotation.z = Math.sin(time * 1.5) * 0.04;
    }

    // Chuva 3D caindo
    if (this.rainSystem && this.rainSystem.visible) {
      const pos = this.rainSystem.geometry.attributes.position.array;
      for (let i = 0; i < pos.length; i += 3) {
        pos[i + 1] -= 28 * dt;
        if (pos[i + 1] < 0) pos[i + 1] = 45;
      }
      this.rainSystem.geometry.attributes.position.needsUpdate = true;
    }

    // Carros no circuito das duas avenidas
    for (const c of this.cars) {
      // Verifica se pedestre está na faixa para dar preferência
      let stopForPedestrian = false;
      if (this.playerMesh) {
        const dz = (this.playerMesh.position.z - c.mesh.position.z) * c.dir;
        const dx = Math.abs(this.playerMesh.position.x - c.laneX);
        if (dx < 3.0 && dz > 1.5 && dz < 7.5) {
          stopForPedestrian = true;
        }
      }
      if (!stopForPedestrian) {
        c.mesh.position.z += c.dir * c.speed * dt;
        if (c.mesh.position.z > 125) c.mesh.position.z = -125;
        if (c.mesh.position.z < -125) c.mesh.position.z = 125;
      }
    }

    // Multidão de NPCs
    for (const n of this.npcs) {
      n.mesh.position.z += n.dir * n.speed * dt;
      if (n.mesh.position.z > 115) n.dir = -1;
      if (n.mesh.position.z < -115) n.dir = 1;
    }

    // ETs de Balneário Camboriú (aceleram e perseguem no evento "ETs Chegando!")
    const etAlert = state.activeChallenge && state.activeChallenge.id === "et_invasion";
    if (this.ufoMesh) {
      this.ufoMesh.visible = etAlert;
      if (etAlert && this.playerMesh) {
        this.ufoMesh.position.x = this.playerMesh.position.x + Math.sin(time * 2) * 6;
        this.ufoMesh.position.z = this.playerMesh.position.z + Math.cos(time * 2) * 6;
        this.ufoMesh.rotation.y += dt * 3;
      }
    }

    for (const et of this.ets) {
      if (etAlert && this.playerMesh) {
        const toPlayer = new THREE.Vector3().subVectors(this.playerMesh.position, et.mesh.position);
        toPlayer.y = 0;
        if (toPlayer.length() > 0.5) {
          toPlayer.normalize();
          et.mesh.position.addScaledVector(toPlayer, 4.6 * dt);
        }
      } else {
        et.mesh.position.x += et.vx * dt;
        et.mesh.position.z += et.vz * dt;
        if (et.mesh.position.x > 7 || et.mesh.position.x < -10) et.vx *= -1;
        if (et.mesh.position.z > 110 || et.mesh.position.z < -110) et.vz *= -1;
      }
    }

    // Criança perdida seguindo o avatar até o Posto dos Guarda-Vidas
    if (this.lostChildMesh && this.followingChild && this.playerMesh) {
      const target = this.playerMesh.position.clone().add(new THREE.Vector3(1.0, 0, 1.0));
      this.lostChildMesh.position.lerp(target, 4 * dt);
    }

    // Física da Bola de Beach Soccer
    if (this.soccerBall && this.ballVelocity.lengthSq() > 0.01) {
      this.soccerBall.position.addScaledVector(this.ballVelocity, dt);
      this.ballVelocity.multiplyScalar(0.94);
      if (this.soccerBall.position.y > 0.42) {
        this.ballVelocity.y -= 18 * dt;
      } else {
        this.soccerBall.position.y = 0.42;
        if (this.ballVelocity.y < 0) this.ballVelocity.y *= -0.45;
      }
      // Verifica Gol na Arena (X entre -7.4 e -4.6, Z <= 15 ou Z >= 29)
      if (Math.abs(this.soccerBall.position.x - (-6)) < 1.4 && (this.soccerBall.position.z <= 15 || this.soccerBall.position.z >= 29)) {
        this.scoreA++;
        this.soccerBall.position.set(-6, 0.42, 22);
        this.ballVelocity.set(0, 0, 0);
        if (typeof onBeachSoccerGoal === "function") onBeachSoccerGoal(this.scoreA);
      }
    }

    // Animações Especiais do Avatar (Bondinho, Tirolesa, Pesca com Vara/Boia)
    if (this.rideMode === "bondinho" && this.playerMesh && this.cableCar) {
      this.rideProgress += dt * 0.22;
      const startPt = new THREE.Vector3(28, 5.5, 112);
      const endPt = new THREE.Vector3(38, 22.5, 132);
      this.cableCar.position.lerpVectors(startPt, endPt, Math.min(1, this.rideProgress));
      this.playerMesh.position.copy(this.cableCar.position).add(new THREE.Vector3(0, -0.8, 0));
      if (this.rideProgress >= 1) {
        this.rideMode = null;
        this.playerMesh.position.set(35, 22.2, 130);
      }
    } else if (this.rideMode === "tirolesa" && this.playerMesh) {
      this.rideProgress += dt * 0.32;
      const zipStart = new THREE.Vector3(38, 21.5, 132);
      const zipEnd = new THREE.Vector3(-4, 1.5, 128);
      this.playerMesh.position.lerpVectors(zipStart, zipEnd, Math.min(1, this.rideProgress));
      if (this.rideProgress >= 1) {
        this.rideMode = null;
        this.playerMesh.position.set(-4, 0.25, 126);
      }
    } else if (this.rideMode === "fishing" && this.fishingBobber) {
      this.fishingBobber.position.y = 0.25 + Math.sin(time * 5) * 0.14;
    }

    // Câmera Orbital seguindo o Avatar (Yaw controlado pelas Setas Esquerda/Direita)
    if (this.playerMesh) {
      const dist = 12.5;
      const camX = this.playerMesh.position.x + Math.sin(this.cameraYaw) * dist;
      const camZ = this.playerMesh.position.z + Math.cos(this.cameraYaw) * dist;
      const camY = this.playerMesh.position.y + 6.8;
      this.camera.position.lerp(new THREE.Vector3(camX, camY, camZ), 8 * dt);
      this.camera.lookAt(
        this.playerMesh.position.x,
        this.playerMesh.position.y + 1.4,
        this.playerMesh.position.z
      );
    }

    this.renderer.render(this.scene, this.camera);
  }

  _onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
}
