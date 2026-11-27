/* =========================================================================
   Halloween Memory — game configuration
   Every tunable value lives here or in levels.js / locales.js.
   ========================================================================= */

export const GAME_CONFIG = {
  id: "halloween-memory",
  name: "Halloween Memory",
  brand: "Pipy Games",
  brandUrl: "https://pipygames.com",
  gameUrl: "https://pipygames.com/games/halloween-memory/",
  version: "1.0.0",
  saveKey: "halloween-memory.save.v1",

  locale: {
    default: "en",
    supported: ["en", "zh"],
    queryParam: "lang",
    /* Language is a deploy-time choice: no in-game switch by design. */
    allowSwitch: false,
  },

  audio: {
    music: 0.42,
    sfx: 0.8,
    fadeSeconds: 1.1,
    bgm: { manor: "assets/audio/bgm-manor.mp3", boss: "assets/audio/bgm-boss.mp3" },
    sfxBase: "assets/audio/sfx/",
  },

  scoring: {
    match: 100,
    drainPerTick: 5,
    drainTickMs: 20,
    /* The original drained 5 points every 0.02 s; kept intact. */
  },

  stars: {
    three: { timeRatio: 0.45, turnSlack: 0.18 },
    two: { timeRatio: 0.22, turnSlack: 0.55 },
  },

  tutorial: {
    enabled: true,
    idleHintMs: 9000,
    pairHintMs: 6500,
    firstLevelOnly: true,
    bossHint: true,
  },

  hints: {
    perChapter: 3,
    revealMs: 1500,
    cooldownMs: 8000,
  },

  analytics: {
    enabled: true,
    debug: false,
    ga4MeasurementId: "",
    endpoint: "",
    flushMs: 15000,
  },

  share: {
    hashtags: "#HalloweenMemory #PipyGames",
    channels: ["facebook", "x", "reddit", "whatsapp", "telegram", "linkedin", "youtube", "tiktok", "instagram"],
    cardSize: { w: 1080, h: 1350 },
  },

  visuals: {
    dprCap: 2,
    ambient: true,
    sceneBlurPx: 1.5,
    cardAspect: 0.722,
  },

  boss: {
    /* Boss HP is expressed in pairs: every match breaks one seal. */
    fogInterval: 24,
    fogIntervalEnraged: 17,
    fogFirstAt: 14,
    cackleInterval: 31,
    cackleIntervalEnraged: 21,
    cackleFirstAt: 24,
    cackleSeconds: 6,
    shuffleAtRemaining: [18, 9],
    enrageAtRatio: 0.5,
    warnSeconds: 1.5,
    fogSeconds: 4.2,
    fogCoverage: 0.42,
    fogCoverageEnraged: 0.58,
  },

  transitions: {
    screenMs: 620,
    cardDealMs: 520,
    dealStaggerMs: 22,
    mismatchMs: 780,
    matchHoldMs: 420,
  },
};
