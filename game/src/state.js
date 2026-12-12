// Run state: everything that persists between rooms — the keeper, the deck,
// the chart, the purse, the relics — plus the per-screen scratch data
// (reward choices, shop stock, the current event). Screens are plain data;
// main.js owns transitions between them.

import { PLAYER_MAX_HP, STARTING_EMBERS, CARD_RARITY_WEIGHTS } from "./config.js";
import { createRng } from "./random.js";
import { makeCardInstance, starterDeckIds, draftableCards } from "./cards.js";
import { generateMap } from "./map.js";

export function emptyStatuses() {
  return { strength: 0, dexterity: 0, exposed: 0, dimmed: 0, smolder: 0, thorns: 0, regen: 0 };
}

export function createRun(seedText) {
  const rng = createRng(seedText);
  return {
    seedText,
    rng,
    screen: "title",
    hp: PLAYER_MAX_HP,
    maxHp: PLAYER_MAX_HP,
    embers: STARTING_EMBERS,
    deck: starterDeckIds().map((cardId) => makeCardInstance(cardId)),
    relics: [],
    map: generateMap(rng),
    currentNodeId: null,
    floorsCleared: 0,
    kills: 0,
    battlesWon: 0,
    cardsPlayed: 0,
    combat: null,
    reward: null,
    shop: null,
    event: null,
    restChoiceMade: false,
    message: "",
    log: [],
    helpOpen: false,
    deckOpen: false,
    muted: false,
    finalScore: 0,
  };
}

export function hasRelic(run, relicId) {
  return run.relics.includes(relicId);
}

export function healKeeper(run, amount) {
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + amount);
  return run.hp - before;
}

// Draft three distinct cards, rarity-weighted. Elites and the boss landing
// roll on a richer table.
export function rollCardChoices(run, count = 3, richTable = false) {
  const weights = richTable
    ? { common: 34, uncommon: 44, rare: 22 }
    : CARD_RARITY_WEIGHTS;
  const pool = draftableCards();
  const chosen = [];
  let guard = 0;
  while (chosen.length < count && guard++ < 200) {
    const rarity = run.rng.weightedPick(Object.entries(weights));
    const candidates = pool.filter((card) => card.rarity === rarity && !chosen.includes(card.id));
    if (candidates.length) chosen.push(run.rng.pick(candidates).id);
  }
  return chosen;
}

export function computeScore(run, victory) {
  const score =
    run.floorsCleared * 120 +
    run.kills * 35 +
    run.battlesWon * 60 +
    Math.max(0, run.hp) * 4 +
    run.embers +
    run.deck.length * 6 +
    run.relics.length * 90 +
    (victory ? 1000 : 0);
  return score;
}

export function pushLog(run, line) {
  run.log.push(line);
  if (run.log.length > 40) run.log.splice(0, run.log.length - 40);
}
