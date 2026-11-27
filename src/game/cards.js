/* =========================================================================
   The cast: 39 original monster illustrations reused from the source game,
   remastered here as framed plates. A chapter draws N unique friends and
   deals each one twice.
   ========================================================================= */

import { mulberry32, shuffle } from "../core/utils.js";

export const CARD_TYPES = [
  { id: 1, art: "card-01", en: "Witch", zh: "女巫" },
  { id: 2, art: "card-02", en: "Witch's Lantern", zh: "提灯女巫" },
  { id: 3, art: "card-03", en: "Zombie Hand", zh: "僵尸之手" },
  { id: 4, art: "card-04", en: "Pumpkin Gentleman", zh: "南瓜绅士" },
  { id: 5, art: "card-05", en: "Mummy", zh: "木乃伊" },
  { id: 6, art: "card-06", en: "Lollipop", zh: "棒棒糖" },
  { id: 7, art: "card-07", en: "Black Cat", zh: "黑猫" },
  { id: 8, art: "card-08", en: "Mouse Kid", zh: "小老鼠" },
  { id: 9, art: "card-09", en: "Mummy Coffin", zh: "木乃伊棺" },
  { id: 10, art: "card-10", en: "Candy Pumpkin", zh: "南瓜糖篮" },
  { id: 11, art: "card-11", en: "Candy Witch", zh: "糖果女巫" },
  { id: 12, art: "card-12", en: "Frankie Kid", zh: "小科学怪人" },
  { id: 13, art: "card-13", en: "Mummy Kid", zh: "小木乃伊" },
  { id: 14, art: "card-14", en: "Cat & Pumpkin", zh: "猫与南瓜" },
  { id: 15, art: "card-15", en: "Cauldron", zh: "坩埚" },
  { id: 16, art: "card-16", en: "Vampire Dancer", zh: "吸血鬼舞者" },
  { id: 17, art: "card-17", en: "Pumpkin Scarecrow", zh: "南瓜稻草人" },
  { id: 18, art: "card-18", en: "Blue Candy", zh: "蓝糖果" },
  { id: 19, art: "card-19", en: "Hanging Skeleton", zh: "吊骷髅" },
  { id: 20, art: "card-20", en: "Hanging Bat", zh: "倒挂蝙蝠" },
  { id: 21, art: "card-21", en: "Vampire Girl", zh: "吸血鬼女孩" },
  { id: 22, art: "card-22", en: "Frankenstein", zh: "科学怪人" },
  { id: 23, art: "card-23", en: "Spider", zh: "蜘蛛" },
  { id: 24, art: "card-24", en: "Mummy Wrap", zh: "绷带木乃伊" },
  { id: 25, art: "card-25", en: "Vampire Cape", zh: "吸血鬼斗篷" },
  { id: 26, art: "card-26", en: "Pumpkin Trio", zh: "三只南瓜" },
  { id: 27, art: "card-27", en: "Grave Hand", zh: "墓中手" },
  { id: 28, art: "card-28", en: "Bat Kid", zh: "小蝙蝠" },
  { id: 29, art: "card-29", en: "Skeleton Kid", zh: "小骷髅" },
  { id: 30, art: "card-30", en: "Pink Candy", zh: "粉糖果" },
  { id: 31, art: "card-31", en: "Tall Frankie", zh: "高个科学怪人" },
  { id: 32, art: "card-32", en: "Scared Cat", zh: "受惊的猫" },
  { id: 33, art: "card-33", en: "Vampire Lord", zh: "吸血鬼伯爵" },
  { id: 34, art: "card-34", en: "Pumpkin Bucket", zh: "南瓜提桶" },
  { id: 35, art: "card-35", en: "Old Witch", zh: "老女巫" },
  { id: 36, art: "card-36", en: "Witch on a Broom", zh: "扫帚女巫" },
  { id: 37, art: "card-37", en: "Bat", zh: "蝙蝠" },
  { id: 38, art: "card-38", en: "Frankie Jr.", zh: "小弗兰奇" },
  { id: 39, art: "card-39", en: "Candy Bag", zh: "糖果袋" },
];

const FIRST_CHAPTER = [4, 7, 15];
const SECOND_CHAPTER = [4, 7, 15, 26];

export function cardArt(type) {
  return "assets/images/cards/" + type.art + ".webp";
}

export function cardName(type, locale = "en") {
  if (!type) return "";
  return locale === "zh" ? type.zh : type.en;
}

export function pickCardTypes(pairs, levelId) {
  if (levelId === 1) return FIRST_CHAPTER.slice(0, pairs).map(byId);
  if (levelId === 2) return SECOND_CHAPTER.slice(0, pairs).map(byId);
  const rng = mulberry32(levelId * 7919 + 17);
  return shuffle(CARD_TYPES, rng).slice(0, pairs);
}

function byId(id) {
  return CARD_TYPES.find((t) => t.id === id) || CARD_TYPES[0];
}

/* Deal two of each type, then shuffle the physical table. The cast is stable
   per chapter; the layout is fresh every attempt so replays stay honest. */
export function buildDeck(pairs, levelId) {
  const types = pickCardTypes(pairs, levelId);
  const deck = [];
  types.forEach((type) => {
    for (let i = 0; i < 2; i++) deck.push({ type, matched: false, faceUp: false });
  });
  return shuffle(deck);
}
