/* =========================================================================
   Halloween Memory — level curve
   -------------------------------------------------------------------------
   Faithful to the original Construct 2 build:
     time  : countdown in seconds (0:30 → 6:30)
     pairs : number of identical pairs on the table
     rows  : how the original laid the deck out
     cols  : rows-complement (cards / rows), used as the desktop preference
   Extended for this edition:
     scene : which painted plate backs the chapter (0 = the manor key art)
     boss  : the Pumpkin King duel
   ========================================================================= */

export const LEVELS = [
  { id: 1,  pairs: 3,  rows: 2, cols: 3,  time: 30,  scene: 1,  difficulty: "easy" },
  { id: 2,  pairs: 4,  rows: 2, cols: 4,  time: 40,  scene: 2,  difficulty: "easy" },
  { id: 3,  pairs: 6,  rows: 3, cols: 4,  time: 50,  scene: 3,  difficulty: "easy" },
  { id: 4,  pairs: 8,  rows: 4, cols: 4,  time: 60,  scene: 4,  difficulty: "medium" },
  { id: 5,  pairs: 9,  rows: 3, cols: 6,  time: 80,  scene: 8,  difficulty: "medium" },
  { id: 6,  pairs: 12, rows: 4, cols: 6,  time: 100, scene: 7,  difficulty: "medium" },
  { id: 7,  pairs: 15, rows: 5, cols: 6,  time: 140, scene: 6,  difficulty: "hard" },
  { id: 8,  pairs: 18, rows: 6, cols: 6,  time: 160, scene: 5,  difficulty: "hard" },
  { id: 9,  pairs: 21, rows: 6, cols: 7,  time: 180, scene: 11, difficulty: "hard" },
  { id: 10, pairs: 24, rows: 6, cols: 8,  time: 210, scene: 10, difficulty: "hard" },
  { id: 11, pairs: 27, rows: 6, cols: 9,  time: 240, scene: 9,  difficulty: "nightmare" },
  { id: 12, pairs: 30, rows: 6, cols: 10, time: 270, scene: 12, difficulty: "nightmare" },
  { id: 13, pairs: 33, rows: 6, cols: 11, time: 330, scene: 16, difficulty: "nightmare" },
  { id: 14, pairs: 36, rows: 6, cols: 12, time: 390, scene: 0,  difficulty: "nightmare", boss: true },
];

export const TOTAL_LEVELS = LEVELS.length;

export function getLevel(id) {
  return LEVELS.find((l) => l.id === id) || LEVELS[0];
}

export function levelNameKey(id) {
  return "chapter." + id + ".name";
}

export function levelSubKey(id) {
  return "chapter." + id + ".sub";
}

export function roman(id) {
  const table = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let n = id;
  let out = "";
  for (const [v, s] of table) {
    while (n >= v) { out += s; n -= v; }
  }
  return out;
}
