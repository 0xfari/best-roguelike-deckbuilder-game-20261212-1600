// The Ninth Lantern — shared tuning numbers and display vocabulary.
// One place for every constant the rest of the game reads, so balance
// changes never hide inside rendering or combat code.

export const GAME_TITLE = "The Ninth Lantern";
export const GAME_TAGLINE = "Climb the drowned lighthouse. Keep one flame alive.";

export const PLAYER_MAX_HP = 80;
export const STARTING_EMBERS = 99; // the run currency, spent in shops
export const ENERGY_PER_TURN = 3; // "Flame" in the fiction
export const HAND_SIZE = 5;
export const MAP_FLOORS = 8; // ordinary floors before the boss landing
export const NODES_PER_FLOOR = 3;

export const CARD_RARITY_WEIGHTS = { common: 62, uncommon: 29, rare: 9 };
export const SHOP_PRICES = { common: 46, uncommon: 72, rare: 128, relic: 150, remove: 75, heal: 40 };
export const REST_HEAL_FRACTION = 0.32;

export const STATUS_LABELS = {
  strength: "Strength",
  dexterity: "Dexterity",
  exposed: "Exposed",
  dimmed: "Dimmed",
  smolder: "Smolder",
  thorns: "Thorns",
  regen: "Regen",
};

export const STATUS_HINTS = {
  strength: "Attacks deal +1 damage per stack.",
  dexterity: "Cards gain +1 Block per stack.",
  exposed: "Takes 50% more attack damage.",
  dimmed: "Attacks deal 25% less damage.",
  smolder: "Burns for its stacks at end of turn, then fades by 1.",
  thorns: "Attackers take damage back.",
  regen: "Heals at the start of the turn.",
};

export const NODE_KIND_LABELS = {
  battle: "Battle",
  elite: "Elite",
  rest: "Rest",
  shop: "Shop",
  event: "Mystery",
  boss: "The Unlit King",
};

export const NODE_KIND_GLYPHS = {
  battle: "✦",
  elite: "♞",
  rest: "☾",
  shop: "⚖",
  event: "?",
  boss: "♛",
};

export const INTENT_GLYPHS = {
  attack: "⚔",
  defend: "⛨",
  buff: "▲",
  debuff: "▼",
  summon: "✚",
};
