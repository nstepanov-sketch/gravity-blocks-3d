(function (global) {
  const GB = (global.GB = global.GB || {});

  GB.CUPS = [
    {
      id: "adventure",
      icon: "🏆",
      accent: "#38bdf8",
      name: { ru: "Кубок Приключений", en: "Adventure Cup", es: "Copa Aventura" },
      desc: { ru: "Классические парящие острова", en: "Classic floating island realms", es: "Reinos clásicos de islas flotantes" }
    },
    {
      id: "elements",
      icon: "🔥",
      accent: "#f97316",
      name: { ru: "Кубок Стихий", en: "Elements Cup", es: "Copa Elementos" },
      desc: { ru: "Огонь, океан, джунгли и сакура", en: "Volcano, reef, jungle & blossoms", es: "Volcán, arrecife, selva y cerezos" }
    },
    {
      id: "wonder",
      icon: "✨",
      accent: "#c084fc",
      name: { ru: "Кубок Фантазии", en: "Wonder Cup", es: "Copa Fantasía" },
      desc: { ru: "Сладости, космос, пираты и светлячки", en: "Candy clouds, space, pirates & fireflies", es: "Dulces, espacio, piratas y luciérnagas" }
    }
  ];

  // 12 distinct Mario Kart-style selectable worlds!
  // Each world has its own painted backdrop, carved stone frame colors, 3 faceted tile families,
  // carved tile motif, ambient sky particles, and Gravity Wave glow!
  GB.WORLDS = [
    {
      id: "skyspring",
      cup: "adventure",
      bg: "./assets/worlds/skyspring.webp",
      thumb: "./assets/worlds/skyspring_thumb.webp",
      name: { ru: "Солнечные Острова", en: "Skyspring Meadows", es: "Praderas del Cielo" },
      tag: { ru: "Классика", en: "Classic", es: "Clásico" },
      motif: "aztec",
      frameOuter: "#84a4b0",
      frameMid: "#5b7d8b",
      frameDark: "#243844",
      boardBg: "#152033",
      boardCellA: "#1f2e47",
      boardCellB: "#19263c",
      sidebarBg: "#112b5e",
      waveColor: "#38bdf8",
      particleType: "sparkle",
      particleColor: "rgba(255,255,255,0.75)",
      tiles: [
        { top: "#86efac", left: "#4ade80", right: "#16a34a", bottom: "#14532d", face: "#22c55e", rune: "#052e16" },
        { top: "#a5f3fc", left: "#22d3ee", right: "#0891b2", bottom: "#164e63", face: "#06b6d4", rune: "#083344" },
        { top: "#7dd3fc", left: "#38bdf8", right: "#0284c7", bottom: "#0c4a6e", face: "#0ea5e9", rune: "#082f49" }
      ]
    },
    {
      id: "santi_bay",
      cup: "adventure",
      bg: "./assets/worlds/santi_bay.webp",
      thumb: "./assets/worlds/santi_bay_thumb.webp",
      name: { ru: "Бухта Команды Санти", en: "Santi's Rescue Bay", es: "Bahía Equipo Santi" },
      tag: { ru: "Герои", en: "Hero Bay", es: "Héroes" },
      motif: "paw",
      frameOuter: "#f1f5f9",
      frameMid: "#cbd5e1",
      frameDark: "#334155",
      boardBg: "#1e293b",
      boardCellA: "#273549",
      boardCellB: "#223044",
      sidebarBg: "#1d3b75",
      waveColor: "#facc15",
      particleType: "bubble",
      particleColor: "rgba(255,255,255,0.65)",
      tiles: [
        { top: "#fca5a5", left: "#f87171", right: "#ef4444", bottom: "#b91c1c", face: "#f87171", rune: "#7f1d1d" },
        { top: "#93c5fd", left: "#60a5fa", right: "#3b82f6", bottom: "#1d4ed8", face: "#60a5fa", rune: "#1e3a8a" },
        { top: "#fde68a", left: "#fcd34d", right: "#f59e0b", bottom: "#b45309", face: "#fbbf24", rune: "#78350f" }
      ]
    },
    {
      id: "dunes",
      cup: "adventure",
      bg: "./assets/worlds/dunes.webp",
      thumb: "./assets/worlds/dunes_thumb.webp",
      name: { ru: "Золотые Дюны", en: "Drifting Dunes", es: "Dunas Doradas" },
      tag: { ru: "Оазис", en: "Oasis", es: "Oasis" },
      motif: "sun",
      frameOuter: "#fef3c7",
      frameMid: "#d97706",
      frameDark: "#78350f",
      boardBg: "#3b2718",
      boardCellA: "#47301e",
      boardCellB: "#402b1b",
      sidebarBg: "#543218",
      waveColor: "#fde047",
      particleType: "dust",
      particleColor: "rgba(254,240,138,0.65)",
      tiles: [
        { top: "#fde68a", left: "#fbbf24", right: "#f59e0b", bottom: "#b45309", face: "#fcd34d", rune: "#92400e" },
        { top: "#99f6e4", left: "#5eead4", right: "#14b8a6", bottom: "#0f766e", face: "#2dd4bf", rune: "#115e59" },
        { top: "#fed7aa", left: "#fdba74", right: "#fb923c", bottom: "#c2410c", face: "#fb923c", rune: "#9a3412" }
      ]
    },
    {
      id: "frostbite",
      cup: "adventure",
      bg: "./assets/worlds/frostbite.webp",
      thumb: "./assets/worlds/frostbite_thumb.webp",
      name: { ru: "Ледяные Вершины", en: "Frostbite Peaks", es: "Cumbres Heladas" },
      tag: { ru: "Аврора", en: "Aurora", es: "Aurora" },
      motif: "snowflake",
      frameOuter: "#e0f2fe",
      frameMid: "#7dd3fc",
      frameDark: "#1e3a5f",
      boardBg: "#172b45",
      boardCellA: "#1e3554",
      boardCellB: "#1a2f4b",
      sidebarBg: "#153257",
      waveColor: "#67e8f9",
      particleType: "snow",
      particleColor: "rgba(255,255,255,0.85)",
      tiles: [
        { top: "#e0f2fe", left: "#bae6fd", right: "#38bdf8", bottom: "#0369a1", face: "#7dd3fc", rune: "#0c4a6e" },
        { top: "#cffafe", left: "#a5f3fc", right: "#06b6d4", bottom: "#0e7490", face: "#67e8f9", rune: "#155e75" },
        { top: "#ddd6fe", left: "#c4b5fd", right: "#8b5cf6", bottom: "#5b21b6", face: "#a78bfa", rune: "#4c1d95" }
      ]
    },
    {
      id: "volcano",
      cup: "elements",
      bg: "./assets/worlds/volcano.webp",
      thumb: "./assets/worlds/volcano_thumb.webp",
      name: { ru: "Огненный Вулкан", en: "Fuchsia Furnace", es: "Volcán de Magma" },
      tag: { ru: "Магма", en: "Magma", es: "Magma" },
      motif: "flame",
      frameOuter: "#64748b",
      frameMid: "#334155",
      frameDark: "#0f172a",
      boardBg: "#231426",
      boardCellA: "#2e1a33",
      boardCellB: "#28162c",
      sidebarBg: "#33163b",
      waveColor: "#f472b6",
      particleType: "ember",
      particleColor: "rgba(251,146,60,0.85)",
      tiles: [
        { top: "#f9a8d4", left: "#f472b6", right: "#db2777", bottom: "#9d174d", face: "#ec4899", rune: "#831843" },
        { top: "#fed7aa", left: "#fb923c", right: "#ea580c", bottom: "#9a3412", face: "#f97316", rune: "#7c2d12" },
        { top: "#fde047", left: "#facc15", right: "#eab308", bottom: "#a16207", face: "#facc15", rune: "#713f12" }
      ]
    },
    {
      id: "coral_reef",
      cup: "elements",
      bg: "./assets/worlds/coral_reef.webp",
      thumb: "./assets/worlds/coral_reef_thumb.webp",
      name: { ru: "Коралловый Риф", en: "Coral Reef Lagoon", es: "Laguna de Coral" },
      tag: { ru: "Океан", en: "Ocean", es: "Océano" },
      motif: "wave",
      frameOuter: "#a5f3fc",
      frameMid: "#0891b2",
      frameDark: "#164e63",
      boardBg: "#0d3042",
      boardCellA: "#123c52",
      boardCellB: "#0f3548",
      sidebarBg: "#0b3b52",
      waveColor: "#5eead4",
      particleType: "bubble",
      particleColor: "rgba(207,250,254,0.7)",
      tiles: [
        { top: "#99f6e4", left: "#2dd4bf", right: "#0d9488", bottom: "#115e59", face: "#2dd4bf", rune: "#134e4a" },
        { top: "#fda4af", left: "#fb7185", right: "#f43f5e", bottom: "#be123c", face: "#fb7185", rune: "#881337" },
        { top: "#fde68a", left: "#fcd34d", right: "#f59e0b", bottom: "#b45309", face: "#fcd34d", rune: "#78350f" }
      ]
    },
    {
      id: "dino_jungle",
      cup: "elements",
      bg: "./assets/worlds/dino_jungle.webp",
      thumb: "./assets/worlds/dino_jungle_thumb.webp",
      name: { ru: "Джунгли Динозавров", en: "Dino Canopy", es: "Selva Jurásica" },
      tag: { ru: "Джунгли", en: "Jungle", es: "Selva" },
      motif: "leaf",
      frameOuter: "#d9f99d",
      frameMid: "#65a30d",
      frameDark: "#365314",
      boardBg: "#1b2e1e",
      boardCellA: "#223926",
      boardCellB: "#1e3322",
      sidebarBg: "#1a3820",
      waveColor: "#bef264",
      particleType: "leaf",
      particleColor: "rgba(190,242,100,0.8)",
      tiles: [
        { top: "#bef264", left: "#84cc16", right: "#65a30d", bottom: "#3f6212", face: "#a3e635", rune: "#365314" },
        { top: "#fde68a", left: "#fbbf24", right: "#d97706", bottom: "#92400e", face: "#fbbf24", rune: "#78350f" },
        { top: "#6ee7b7", left: "#34d399", right: "#059669", bottom: "#065f46", face: "#34d399", rune: "#064e3b" }
      ]
    },
    {
      id: "sakura_sky",
      cup: "elements",
      bg: "./assets/worlds/sakura_sky.webp",
      thumb: "./assets/worlds/sakura_sky_thumb.webp",
      name: { ru: "Сад Сакуры", en: "Blossom Cloud Garden", es: "Jardín de Cerezos" },
      tag: { ru: "Весна", en: "Spring", es: "Primavera" },
      motif: "blossom",
      frameOuter: "#fce7f3",
      frameMid: "#f472b6",
      frameDark: "#831843",
      boardBg: "#301c2d",
      boardCellA: "#3b2337",
      boardCellB: "#351f32",
      sidebarBg: "#4a1e3e",
      waveColor: "#fbcfe8",
      particleType: "petal",
      particleColor: "rgba(249,168,212,0.9)",
      tiles: [
        { top: "#fbcfe8", left: "#f9a8d4", right: "#ec4899", bottom: "#be185d", face: "#f472b6", rune: "#831843" },
        { top: "#a7f3d0", left: "#6ee7b7", right: "#10b981", bottom: "#047857", face: "#6ee7b7", rune: "#065f46" },
        { top: "#fef08a", left: "#fde047", right: "#eab308", bottom: "#a16207", face: "#fde047", rune: "#713f12" }
      ]
    },
    {
      id: "candy_clouds",
      cup: "wonder",
      bg: "./assets/worlds/candy_clouds.webp",
      thumb: "./assets/worlds/candy_clouds_thumb.webp",
      name: { ru: "Облачная Кондитерская", en: "Sugar Cloud Kingdom", es: "Reino de Nubes Dulces" },
      tag: { ru: "Радуга", en: "Rainbow", es: "Arcoíris" },
      motif: "star",
      frameOuter: "#fff1f2",
      frameMid: "#fb7185",
      frameDark: "#9f1239",
      boardBg: "#311e3e",
      boardCellA: "#3c264c",
      boardCellB: "#362244",
      sidebarBg: "#4c2259",
      waveColor: "#fde047",
      particleType: "sparkle",
      particleColor: "rgba(255,255,255,0.85)",
      tiles: [
        { top: "#fbcfe8", left: "#f472b6", right: "#ec4899", bottom: "#be185d", face: "#f472b6", rune: "#9d174d" },
        { top: "#a5f3fc", left: "#67e8f9", right: "#06b6d4", bottom: "#0e7490", face: "#38bdf8", rune: "#0369a1" },
        { top: "#fef08a", left: "#fde047", right: "#facc15", bottom: "#ca8a04", face: "#fde047", rune: "#854d0e" }
      ]
    },
    {
      id: "space_station",
      cup: "wonder",
      bg: "./assets/worlds/space_station.webp",
      thumb: "./assets/worlds/space_station_thumb.webp",
      name: { ru: "Звёздная Орбита", en: "Starlight Orbit", es: "Órbita Estelar" },
      tag: { ru: "Космос", en: "Space", es: "Espacio" },
      motif: "orbit",
      frameOuter: "#c7d2fe",
      frameMid: "#6366f1",
      frameDark: "#1e1b4b",
      boardBg: "#0d1329",
      boardCellA: "#131c3a",
      boardCellB: "#101730",
      sidebarBg: "#151a45",
      waveColor: "#38bdf8",
      particleType: "star",
      particleColor: "rgba(186,230,253,0.9)",
      tiles: [
        { top: "#a5f3fc", left: "#22d3ee", right: "#0891b2", bottom: "#155e75", face: "#22d3ee", rune: "#083344" },
        { top: "#ddd6fe", left: "#a78bfa", right: "#7c3aed", bottom: "#4c1d95", face: "#a78bfa", rune: "#2e1065" },
        { top: "#fde68a", left: "#facc15", right: "#eab308", bottom: "#a16207", face: "#facc15", rune: "#713f12" }
      ]
    },
    {
      id: "pirate_cove",
      cup: "wonder",
      bg: "./assets/worlds/pirate_cove.webp",
      thumb: "./assets/worlds/pirate_cove_thumb.webp",
      name: { ru: "Бухта Сокровищ", en: "Treasure Sky Cove", es: "Cala del Tesoro" },
      tag: { ru: "Клад", en: "Treasure", es: "Tesoro" },
      motif: "compass",
      frameOuter: "#fef08a",
      frameMid: "#ca8a04",
      frameDark: "#713f12",
      boardBg: "#123238",
      boardCellA: "#184047",
      boardCellB: "#14373e",
      sidebarBg: "#113b47",
      waveColor: "#facc15",
      particleType: "sparkle",
      particleColor: "rgba(253,224,71,0.85)",
      tiles: [
        { top: "#fef08a", left: "#facc15", right: "#ca8a04", bottom: "#854d0e", face: "#facc15", rune: "#713f12" },
        { top: "#6ee7b7", left: "#34d399", right: "#059669", bottom: "#065f46", face: "#10b981", rune: "#064e3b" },
        { top: "#fca5a5", left: "#f87171", right: "#dc2626", bottom: "#991b1b", face: "#ef4444", rune: "#7f1d1d" }
      ]
    },
    {
      id: "night_fireflies",
      cup: "wonder",
      bg: "./assets/worlds/night_fireflies.webp",
      thumb: "./assets/worlds/night_fireflies_thumb.webp",
      name: { ru: "Сад Светлячков", en: "Firefly Lantern Glade", es: "Claro de Luciérnagas" },
      tag: { ru: "Ночь", en: "Twilight", es: "Noche" },
      motif: "moon",
      frameOuter: "#e9d5ff",
      frameMid: "#7e22ce",
      frameDark: "#2e1065",
      boardBg: "#161533",
      boardCellA: "#1e1d45",
      boardCellB: "#19183b",
      sidebarBg: "#21184a",
      waveColor: "#fde047",
      particleType: "firefly",
      particleColor: "rgba(253,224,71,0.95)",
      tiles: [
        { top: "#fef08a", left: "#fde047", right: "#eab308", bottom: "#a16207", face: "#fde047", rune: "#713f12" },
        { top: "#d8b4fe", left: "#c084fc", right: "#9333ea", bottom: "#581c87", face: "#a855f7", rune: "#3b0764" },
        { top: "#99f6e4", left: "#5eead4", right: "#14b8a6", bottom: "#0f766e", face: "#2dd4bf", rune: "#115e59" }
      ]
    }
  ];

  GB.getWorld = function (id) {
    return GB.WORLDS.find((w) => w.id === id) || GB.WORLDS[0];
  };
})(window);
