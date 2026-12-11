// CONFIGURAÇÃO GERAL — FÉRIAS NO LITORAL 3D (VERSÃO 4.0)
// Balanceamento Médio ("Em Média") para educação financeira, saúde e cidadania em Balneário Camboriú

const GAME_CONFIG = {
  version: "4.0",
  startingBudget: 3500,
  totalDays: 3,
  wakeUpHour: 7.0, // 07:00
  // 1 minuto real ≈ 18 minutos no jogo (dia completo de 15h dura ~3.5 a 4 min reais)
  gameHoursPerRealSecond: 0.065,

  // Coordenadas do Circuito Urbano e Orla
  // X: Mar (< -12) | Areia (-12 a 0) | Calçadão (0 a 8) | Av. Atlântica (8 a 20) | Quarteirão Prédios (20 a 46) | Rua de Trás / Av. Brasil (46 a 58) | Lado Oeste (> 58)
  // Z: Barra Norte (-130) até Molhe Barra Sul (+130)
  zones: {
    seaMaxX: -12,
    sandMinX: -12,
    sandMaxX: 0,
    boardwalkMinX: 0,
    boardwalkMaxX: 8,
    atlanticaMinX: 8,
    atlanticaMaxX: 20,
    brasilMinX: 46,
    brasilMaxX: 58,
    northLimitZ: -125,
    southLimitZ: 125
  },

  // Faixas de Pedestres nas duas avenidas (Z onde é seguro atravessar)
  crosswalksZ: [-95, -45, 0, 45, 95],

  // Estações de Patinete Elétrico no Calçadão
  scooterStations: [
    { id: "patinete_norte", name: "Estação Patinete Barra Norte", x: 5.5, z: -75 },
    { id: "patinete_centro", name: "Estação Patinete Centro", x: 5.5, z: 10 },
    { id: "patinete_sul", name: "Estação Patinete Barra Sul", x: 5.5, z: 85 }
  ],

  // Pontos Interativos do Mapa (Recuados das avenidas com colisão sólida nas construções)
  locations: [
    {
      id: "grand_hotel",
      name: "🏨 Grand Hotel Frente-Mar",
      avenue: "Av. Atlântica (Frente-Mar)",
      x: 27, z: -85, w: 12, d: 14,
      indoorSafe: true,
      hasBed: true,
      bedPos: { x: 26, z: -85 },
      desc: "Hotel de luxo frente-mar com suíte panorâmica e cama king-size visível.",
      options: [
        { id: "stay_grand", label: "Diária Suíte Frente-Mar (Dormir até 07:00)", cost: 520, type: "sleep", mood: 20, health: 15, info: "Conforto máximo frente ao mar." },
        { id: "bfast_grand", label: "Café da Manhã Buffet Hotel", cost: 65, type: "breakfast", hunger: 45, hydration: 25, mood: 10, info: "Café completo (07h–09h30)." }
      ]
    },
    {
      id: "pousada_brisa",
      name: "🏡 Pousada Brisa do Mar",
      avenue: "Travessa Central",
      x: 33, z: -30, w: 11, d: 12,
      indoorSafe: true,
      hasBed: true,
      bedPos: { x: 33, z: -30 },
      desc: "Pousada aconchegante entre as duas avenidas com quarto arejado e cama.",
      options: [
        { id: "stay_pousada", label: "Diária Pousada (Dormir até 07:00)", cost: 280, type: "sleep", mood: 15, health: 12, info: "Ótimo custo-benefício." },
        { id: "bfast_pousada", label: "Café Caseiro da Pousada", cost: 35, type: "breakfast", hunger: 40, hydration: 20, mood: 8, info: "Café reforçado." }
      ]
    },
    {
      id: "hotel_economico",
      name: "🛏️ Hotel Econômico Popular",
      avenue: "Rua de Trás (Av. Brasil)",
      x: 65, z: -70, w: 12, d: 14,
      indoorSafe: true,
      hasBed: true,
      bedPos: { x: 65, z: -70 },
      desc: "Hospedagem econômica na Rua de Trás com quartos limpos e cama confortável.",
      options: [
        { id: "stay_eco", label: "Diária Econômica (Dormir até 07:00)", cost: 140, type: "sleep", mood: 10, health: 10, info: "Economia inteligente na Rua de Trás!" },
        { id: "bfast_eco", label: "Café Simples da Manhã", cost: 22, type: "breakfast", hunger: 35, hydration: 20, mood: 5, info: "Opção econômica para começar o dia." }
      ]
    },
    {
      id: "camping_bc",
      name: "⛺ Área de Camping & Barracas",
      avenue: "Rua de Trás (Sul)",
      x: 65, z: 75, w: 13, d: 14,
      indoorSafe: false, // Barraca aberta não protege contra raios!
      hasBed: true,
      bedPos: { x: 65, z: 75 },
      desc: "Área arborizada com barracas equipadas com colchonete/cama de camping.",
      options: [
        { id: "stay_camp", label: "Pernoite no Camping (Dormir até 07:00)", cost: 75, type: "sleep", mood: 8, health: 8, info: "Super econômico! Atenção em dias de tempestade." }
      ]
    },
    {
      id: "supermercado_brasil",
      name: "🛒 Supermercado Econômico BC",
      avenue: "Rua de Trás (Av. Brasil)",
      x: 65, z: -20, w: 13, d: 16,
      indoorSafe: true,
      desc: "Preços baixos na Rua de Trás! Abasteça seu Cooler/Mochila e compre fone econômico.",
      options: [
        { id: "buy_water_pack", label: "Garrafa Água Mineral (vai p/ Cooler)", cost: 4, type: "item_water", info: "Guarda no Cooler para emergências de calor!" },
        { id: "buy_picnic", label: "Kit Lanche & Frutas (Café ou Almoço)", cost: 18, type: "meal_smart", hunger: 40, hydration: 25, info: "Refeição saudável e barata!" },
        { id: "buy_sunscreen", label: "Protetor Solar FPS 50 (vai p/ Mochila)", cost: 28, type: "item_sunscreen", info: "Garante 3 aplicações de 3h contra o sol." },
        { id: "buy_phone_eco", label: "🎧 Fone de Ouvido Bluetooth Econômico", cost: 65, type: "item_headphones", citizenship: 10, info: "Ouça música moderna de praia sem incomodar ninguém!" }
      ]
    },
    {
      id: "museu_aquatico",
      name: "🐠 Museu Aquático BC (Oceanic)",
      avenue: "Rua de Trás (Av. Brasil)",
      x: 65, z: 25, w: 13, d: 15,
      indoorSafe: true,
      desc: "Atração coberta perfeita para dias de chuva ou sol forte! Tanques com tubarões e tartarugas.",
      options: [
        { id: "act_aquarium", label: "Visitar Museu Aquático (Atividade)", cost: 55, type: "activity", free: false, indoor: true, mood: 22, citizenship: 8, info: "Aprendizado marinho e abrigo contra chuva." }
      ]
    },
    {
      id: "cinema_bc",
      name: "🎬 Cinema Litoral BC",
      avenue: "Rua de Trás (Av. Brasil)",
      x: 33, z: 65, w: 12, d: 14,
      indoorSafe: true,
      desc: "Salas climatizadas na Rua de Trás — excelente plano B quando chove na praia!",
      options: [
        { id: "act_cinema", label: "Sessão de Cinema + Pipoca (Atividade)", cost: 42, type: "activity", free: false, indoor: true, mood: 20, hunger: 15, info: "Lazer coberto em qualquer clima." }
      ]
    },
    {
      id: "restaurante_quilo",
      name: "🥗 Restaurante por Quilo (Rua de Trás)",
      avenue: "Rua de Trás (Av. Brasil)",
      x: 33, z: 20, w: 11, d: 12,
      indoorSafe: true,
      desc: "Comida caseira variada com preço justo para o almoço ou jantar.",
      options: [
        { id: "lunch_quilo", label: "Prato Feito / Buffet por Quilo", cost: 32, type: "meal", hunger: 55, hydration: 20, health: 5, info: "Refeição equilibrada e econômica." },
        { id: "juice_quilo", label: "Suco Natural Gelado", cost: 8, type: "drink", hydration: 40, info: "Hidratação rápida." }
      ]
    },
    {
      id: "restaurante_orla",
      name: "🍤 Restaurante Frente-Mar",
      avenue: "Av. Atlântica",
      x: 27, z: -40, w: 11, d: 12,
      indoorSafe: true,
      desc: "Restaurante sofisticado com vista para o mar e preços turísticos elevados.",
      options: [
        { id: "lunch_orla", label: "Almoço Frutos do Mar Frente-Mar", cost: 95, type: "meal", hunger: 60, hydration: 20, mood: 15, info: "Delicioso, mas pesa no orçamento." },
        { id: "water_orla", label: "Água de Coco / Água Mineral", cost: 14, type: "drink", hydration: 45, info: "Mais caro que no supermercado." }
      ]
    },
    {
      id: "farmacia_solar",
      name: "💊 Farmácia Solar & Bem-Estar",
      avenue: "Travessa Sul",
      x: 33, z: 95, w: 10, d: 10,
      indoorSafe: true,
      desc: "Atendimento rápido para curar Virose de Verão, comprar soro e protetor solar.",
      options: [
        { id: "cure_virose", label: "Kit Soro + Remédio p/ Virose", cost: 35, type: "cure", health: 30, hydration: 35, info: "Cura imediatamente a Virose causada pelos ETs!" },
        { id: "buy_sun_farm", label: "Protetor Solar + Pós-Sol", cost: 38, type: "item_sunscreen", info: "Proteção contra raios UV." }
      ]
    },
    {
      id: "quiosque_centro",
      name: "🥥 Quiosque Calçadão & Loja Beach",
      avenue: "Calçadão Central",
      x: 5, z: -15, w: 5, d: 7,
      indoorSafe: true,
      desc: "Lanches rápidos na orla, água de coco e venda de Fone de Ouvido.",
      options: [
        { id: "coco_quiosque", label: "Água de Coco Gelada", cost: 12, type: "drink", hydration: 45, mood: 5, info: "Hidratação na hora." },
        { id: "snack_quiosque", label: "Lanche Natural + Suco (Café/Lanche)", cost: 28, type: "breakfast_or_meal", hunger: 35, hydration: 30, info: "Rápido na orla." },
        { id: "phone_orla", label: "🎧 Fone de Ouvido Premium Beach", cost: 110, type: "item_headphones", citizenship: 10, info: "Ouça música moderna sem incomodar os outros!" }
      ]
    },
    {
      id: "sanitario_duchas",
      name: "🚿 Sanitário Público & Duchas da Orla",
      avenue: "Calçadão",
      x: 5, z: 32, w: 5, d: 6,
      indoorSafe: true,
      desc: "Higiene gratuita! Usar o banheiro alivia a necessidade e garante 3h de imunidade contra virose.",
      options: [
        { id: "use_toilet", label: "Usar Sanitário & Lavar as Mãos (Grátis)", cost: 0, type: "hygiene", bladder: 100, health: 5, citizenship: 5, info: "Ativa imunidade contra virose dos ETs por 3h!" }
      ]
    },
    {
      id: "colonia_base",
      name: "🎪 Base Colônia de Férias & Guarda-Vidas",
      avenue: "Calçadão / Areia Central",
      x: 2, z: -2, w: 6, d: 7,
      indoorSafe: true,
      desc: "Ponto de encontro da Colônia BC, entrega de Criança Perdida e alongamento gratuito.",
      options: [
        { id: "rescue_deliver", label: "🆘 Entregar Criança Perdida ao Guarda-Vidas", cost: 0, type: "deliver_child", citizenship: 30, mood: 15, info: "Cumpra a missão cidadã!" },
        { id: "act_yoga", label: "🧘 Yoga & Alongamento na Praia (Grátis)", cost: 0, type: "activity", free: true, indoor: false, health: 10, mood: 15, info: "Atividade gratuita da Colônia BC!" }
      ]
    },
    {
      id: "arena_futebol",
      name: "⚽ Arena Oficial de Beach Soccer",
      avenue: "Faixa de Areia Central",
      x: -6, z: 22, w: 9, d: 16,
      indoorSafe: false,
      desc: "Campo estruturado com traves oficiais, redes, arquibancada e placar! Gratuito.",
      options: [
        { id: "act_soccer", label: "⚽ Treinar & Jogar Partida de Beach Soccer (Grátis)", cost: 0, type: "activity", free: true, indoor: false, health: 12, mood: 22, info: "Atividade gratuita favorita da turma!" }
      ]
    },
    {
      id: "parque_unipraias",
      name: "🚡 Parque Unipraias (Bondinho + Tirolesa)",
      avenue: "Barra Sul (Recuado da Avenida)",
      x: 28, z: 112, w: 12, d: 12,
      indoorSafe: true,
      desc: "Embarque dentro da cabine do bondinho até o Morro da Aguada e desça de Tirolesa!",
      options: [
        { id: "act_bondinho", label: "🚡 Passeio de Bondinho até o Morro (Atividade)", cost: 70, type: "bondinho", free: false, mood: 25, info: "Você entra na cabine e sobe até a estação do morro!" },
        { id: "act_tirolesa", label: "🪂 Descida de Tirolesa ZipRider (Atividade)", cost: 85, type: "tirolesa", free: false, mood: 30, info: "Desça preso ao cabo de aço direto do morro!" }
      ]
    },
    {
      id: "molhe_barra_sul",
      name: "🎣 Molhe de Pedra da Barra Sul",
      avenue: "Extremo Sul — Mar Adentro",
      x: -16, z: 122, w: 18, d: 6,
      indoorSafe: false,
      desc: "Caminhe sobre as pedras mar adentro e pesque com vara, linha e boia animadas!",
      options: [
        { id: "act_fishing", label: "🎣 Pescar no Molhe com Vara e Boia (Grátis)", cost: 0, type: "fishing", free: true, mood: 18, citizenship: 5, info: "Pesca esportiva gratuita no molhe!" }
      ]
    },
    {
      id: "barco_pirata",
      name: "🏴‍☠️ Passeio de Barco Pirata",
      avenue: "Trapiche Barra Sul",
      x: -14, z: 104, w: 8, d: 10,
      indoorSafe: false,
      desc: "Escuna temática navegando pela baía de Balneário Camboriú com tripulação animada!",
      options: [
        { id: "act_pirate", label: "🏴‍☠️ Embarcar no Barco Pirata (Atividade)", cost: 65, type: "activity", free: false, mood: 25, info: "Passeio clássico pela baía." }
      ]
    }
  ]
};
