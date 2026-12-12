// Main: owns the run, routes every click/key into game actions, and moves
// between screens (title → chart → room → reward → chart … → boss).
// Rules live in combat.js, data in cards/enemies/relics/events, pixels in
// render.js — this file is only the conductor.

import { SHOP_PRICES, REST_HEAL_FRACTION } from "./config.js";
import { randomSeedText } from "./random.js";
import { makeCardInstance, cardNeedsTarget, cardDefinition, draftableCards } from "./cards.js";
import { pickUnownedRelic, RELICS_BY_ID } from "./relics.js";
import { findNode, availableNodeIds } from "./map.js";
import { pickEvent } from "./events.js";
import {
  createRun, hasRelic, healKeeper, rollCardChoices, computeScore, pushLog,
} from "./state.js";
import {
  startCombat, playCard, endTurn, combatOutcome, victoryEmbers, livingEnemies,
} from "./combat.js";
import { renderGame } from "./render.js";
import { attachKeyboard } from "./input.js";
import { playCue, setMuted } from "./audio.js";
import { applyShotScene } from "./shots.js";

const root = document.getElementById("app");
const params = new URLSearchParams(window.location.search);
let run = createRun(params.get("seed") || randomSeedText());
if (params.get("shot")) applyShotScene(run, params.get("shot"));

function draw() {
  renderGame(run, root);
}

function freshRun(seedText) {
  const muted = run.muted;
  run = createRun(seedText || randomSeedText());
  run.muted = muted;
  setMuted(muted);
}

function beginClimb() {
  run.screen = "map";
  run.message = "The flooded steps close behind you. Choose a room.";
  playCue("turn");
  draw();
}

function enterNode(nodeId) {
  if (!availableNodeIds(run).includes(nodeId)) return;
  const node = findNode(run.map, nodeId);
  node.visited = true;
  run.currentNodeId = nodeId;
  run.message = "";
  playCue("click");
  if (node.kind === "battle" || node.kind === "elite" || node.kind === "boss") {
    startCombat(run, node.kind, node.floor);
    run.screen = "combat";
  } else if (node.kind === "shop") {
    run.shop = buildShopStock();
    run.screen = "shop";
  } else if (node.kind === "rest") {
    run.restChoiceMade = false;
    run.restUpgrading = false;
    run.screen = "rest";
  } else if (node.kind === "event") {
    run.event = { definition: pickEvent(run.rng), resolvedText: null };
    run.screen = "event";
  }
  draw();
}

function buildShopStock() {
  const cardIds = rollCardChoices(run, 4, true);
  const relic = pickUnownedRelic(run.rng, run.relics);
  return {
    cards: cardIds.map((cardId) => ({
      cardId,
      price: SHOP_PRICES[cardDefinition({ cardId }).rarity] || 60,
      sold: false,
    })),
    relic: relic ? { id: relic.id, price: SHOP_PRICES.relic, sold: false } : null,
    removePrice: SHOP_PRICES.remove,
    removeUsed: false,
    removing: false,
    healPrice: SHOP_PRICES.heal,
    healUsed: false,
  };
}

function finishRoomToMap(message) {
  run.floorsCleared = Math.max(run.floorsCleared, (findNode(run.map, run.currentNodeId)?.floor ?? 0) + 1);
  run.message = message || "";
  run.screen = "map";
  draw();
}

function resolveCombatEnd() {
  const outcome = combatOutcome(run);
  if (outcome === "continue") return false;
  if (outcome === "defeat") {
    run.hp = 0;
    run.finalScore = computeScore(run, false);
    run.screen = "over";
    playCue("defeat");
    draw();
    return true;
  }
  // Victory.
  run.battlesWon += 1;
  const nodeKind = run.combat.nodeKind;
  if (nodeKind === "boss") {
    run.floorsCleared = 9;
    run.finalScore = computeScore(run, true);
    run.screen = "victory";
    playCue("victory");
    draw();
    return true;
  }
  const embers = victoryEmbers(run);
  run.embers += embers;
  let relicId = null;
  if (nodeKind === "elite") {
    const relic = pickUnownedRelic(run.rng, run.relics);
    if (relic) {
      relicId = relic.id;
      run.relics.push(relic.id);
    }
  }
  if (hasRelic(run, "salt-heart")) healKeeper(run, 4);
  run.reward = {
    cardIds: rollCardChoices(run, 3, nodeKind === "elite"),
    embers,
    relicId,
    nodeKind,
  };
  run.screen = "reward";
  playCue("victory");
  draw();
  return true;
}

function attemptPlayCard(instanceUid) {
  const combat = run.combat;
  const instance = combat.hand.find((card) => card.uid === instanceUid);
  if (!instance) return;
  if (cardDefinition(instance).cost > combat.energy) {
    pushLog(run, "Not enough Flame for that page.");
    playCue("hurt");
    draw();
    return;
  }
  combat.floaters = [];
  combat.shakeUid = null;
  if (cardNeedsTarget(instance) && livingEnemies(run).length > 1) {
    combat.selectedUid = combat.selectedUid === instanceUid ? null : instanceUid;
    playCue("click");
    draw();
    return;
  }
  const target = livingEnemies(run)[0];
  if (playCard(run, instanceUid, target?.uid)) {
    playCue(cardDefinition(instance).type === "attack" ? "hit" : "card");
  }
  if (!resolveCombatEnd()) draw();
}

function attemptTarget(enemyUid) {
  const combat = run.combat;
  if (combat.selectedUid == null) return;
  const instanceUid = combat.selectedUid;
  combat.floaters = [];
  combat.shakeUid = null;
  if (playCard(run, instanceUid, enemyUid)) playCue("hit");
  if (!resolveCombatEnd()) draw();
}

function attemptEndTurn() {
  if (run.screen !== "combat" || run.combat.over) return;
  run.combat.floaters = [];
  run.combat.shakeUid = null;
  endTurn(run);
  playCue(run.hp > 0 ? "turn" : "defeat");
  if (!resolveCombatEnd()) draw();
}

function applyEventOutcome(option) {
  const outcome = option.outcome;
  const notes = [];
  if (outcome.embers) {
    if (outcome.embers < 0 && run.embers < -outcome.embers) {
      run.event.resolvedText = "Your purse is too light. The moment passes.";
      draw();
      return;
    }
    run.embers += outcome.embers;
    notes.push(`${outcome.embers > 0 ? "Gained" : "Paid"} ${Math.abs(outcome.embers)} Embers.`);
  }
  if (outcome.harm) {
    run.hp -= outcome.harm;
    notes.push(`Lost ${outcome.harm} HP.`);
  }
  if (outcome.maxHpLoss) {
    run.maxHp -= outcome.maxHpLoss;
    run.hp = Math.min(run.hp, run.maxHp);
    notes.push(`Max HP fell by ${outcome.maxHpLoss}.`);
  }
  if (outcome.heal) notes.push(`Healed ${healKeeper(run, outcome.heal)} HP.`);
  if (outcome.upgradeRandom) {
    const candidates = run.deck.filter((card) => !card.upgraded);
    if (candidates.length) {
      const chosen = run.rng.pick(candidates);
      chosen.upgraded = true;
      notes.push(`Upgraded ${cardDefinition(chosen).name}.`);
    }
  }
  if (outcome.relic) {
    const relic = pickUnownedRelic(run.rng, run.relics);
    if (relic) {
      run.relics.push(relic.id);
      notes.push(`Gained the ${relic.name}.`);
    }
  }
  if (outcome.cardRarity) {
    const pool = draftableCards().filter(
      (card) => outcome.cardRarity === "any" || card.rarity === outcome.cardRarity);
    const chosen = run.rng.pick(pool);
    run.deck.push(makeCardInstance(chosen.id));
    notes.push(`Added ${chosen.name} to your deck.`);
  }
  if (run.hp <= 0) {
    run.hp = 0;
    run.finalScore = computeScore(run, false);
    run.screen = "over";
    playCue("defeat");
    draw();
    return;
  }
  run.event.resolvedText = notes.length ? notes.join(" ") : "You walk on, flame intact.";
  playCue("coin");
  draw();
}

const clickActions = {
  start: () => beginClimb(),
  restart: () => { freshRun(); run.screen = "map"; run.message = "A new keeper, a new flame. Choose a room."; draw(); },
  node: (el) => enterNode(el.dataset.id),
  card: (el) => attemptPlayCard(Number(el.dataset.uid)),
  enemy: (el) => attemptTarget(el.dataset.uid),
  "end-turn": () => attemptEndTurn(),
  "reward-card": (el) => {
    run.deck.push(makeCardInstance(el.dataset.card));
    playCue("card");
    finishRoomToMap(`Added ${cardDefinition({ cardId: el.dataset.card }).name} to your deck.`);
  },
  "reward-skip": () => finishRoomToMap("You travel light. The chart unrolls."),
  "shop-buy-card": (el) => {
    const item = run.shop.cards[Number(el.dataset.index)];
    if (!item || item.sold || run.embers < item.price) return;
    run.embers -= item.price;
    item.sold = true;
    run.deck.push(makeCardInstance(item.cardId));
    playCue("coin");
    draw();
  },
  "shop-buy-relic": () => {
    const item = run.shop.relic;
    if (!item || item.sold || run.embers < item.price) return;
    run.embers -= item.price;
    item.sold = true;
    run.relics.push(item.id);
    playCue("coin");
    draw();
  },
  "shop-remove-mode": () => { run.shop.removing = true; draw(); },
  "shop-cancel-remove": () => { run.shop.removing = false; draw(); },
  "shop-remove-card": (el) => {
    const uid = Number(el.dataset.uid);
    const index = run.deck.findIndex((card) => card.uid === uid);
    if (index < 0 || run.embers < run.shop.removePrice) return;
    run.embers -= run.shop.removePrice;
    run.deck.splice(index, 1);
    run.shop.removeUsed = true;
    run.shop.removing = false;
    playCue("hit");
    draw();
  },
  "shop-heal": () => {
    if (run.shop.healUsed || run.embers < run.shop.healPrice) return;
    run.embers -= run.shop.healPrice;
    run.shop.healUsed = true;
    healKeeper(run, 18);
    playCue("heal");
    draw();
  },
  "rest-heal": () => {
    if (run.restChoiceMade) return;
    run.restChoiceMade = true;
    const healed = healKeeper(run, Math.round(run.maxHp * REST_HEAL_FRACTION));
    if (hasRelic(run, "quiet-bell")) {
      const candidates = run.deck.filter((card) => !card.upgraded);
      if (candidates.length) run.rng.pick(candidates).upgraded = true;
    }
    run.message = `You rest and recover ${healed} HP.`;
    playCue("heal");
    draw();
  },
  "rest-upgrade-mode": () => { if (!run.restChoiceMade) { run.restUpgrading = true; draw(); } },
  "rest-cancel-upgrade": () => { run.restUpgrading = false; draw(); },
  "rest-upgrade-card": (el) => {
    const instance = run.deck.find((card) => card.uid === Number(el.dataset.uid));
    if (!instance || instance.upgraded) return;
    instance.upgraded = true;
    run.restChoiceMade = true;
    run.restUpgrading = false;
    run.message = `${cardDefinition(instance).name} is sharpened. It will cut deeper now.`;
    playCue("card");
    draw();
  },
  "event-option": (el) => applyEventOutcome(run.event.definition.options[Number(el.dataset.index)]),
  leave: () => finishRoomToMap(""),
  help: () => { run.helpOpen = true; draw(); },
  deck: () => { run.deckOpen = true; draw(); },
  "close-overlay": () => { run.helpOpen = false; run.deckOpen = false; draw(); },
  mute: () => { run.muted = !run.muted; setMuted(run.muted); draw(); },
  none: () => {},
};

root.addEventListener("click", (event) => {
  const el = event.target.closest("[data-action]");
  if (!el || el.disabled) return;
  const action = clickActions[el.dataset.action];
  if (action) action(el, event);
});

attachKeyboard(() => run, {
  start: () => { if (run.screen === "title") beginClimb(); },
  endTurn: attemptEndTurn,
  toggleHelp: () => { run.helpOpen = !run.helpOpen; draw(); },
  escape: () => {
    if (run.helpOpen || run.deckOpen) {
      run.helpOpen = false;
      run.deckOpen = false;
    } else if (run.combat) {
      run.combat.selectedUid = null;
    }
    draw();
  },
  playCardByIndex: (index) => {
    const instance = run.combat?.hand[index];
    if (instance) attemptPlayCard(instance.uid);
  },
  targetByIndex: (index) => {
    const enemy = livingEnemies(run)[index];
    if (enemy) attemptTarget(enemy.uid);
  },
});

draw();
