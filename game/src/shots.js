// Deterministic screenshot scenes (?shot=play|map|reward|boss&seed=1).
// Each scene builds a real mid-run state through the same state/combat
// functions normal play uses — no mock rendering — then pins the few
// values a cover image needs (hand, intents, HP) so captures are stable.

import { makeCardInstance } from "./cards.js";
import { startCombat } from "./combat.js";
import { spawnEnemy } from "./enemies.js";
import { pushLog } from "./state.js";
import { findNode } from "./map.js";

function enrichDeck(run) {
  for (const cardId of ["twin-flares", "cinder-lash", "marginalia", "ink-veil", "focus-lens", "comet-tail"]) {
    run.deck.push(makeCardInstance(cardId));
  }
  const ward = run.deck.find((card) => card.cardId === "paper-ward");
  if (ward) ward.upgraded = true;
}

function pinHand(run, cardIds) {
  const combat = run.combat;
  combat.hand = cardIds.map((cardId) => makeCardInstance(cardId, cardId === "paper-ward"));
  combat.drawPile = run.deck.slice();
  combat.discardPile = [makeCardInstance("ember-jab"), makeCardInstance("glass-shard"), makeCardInstance("steady-breath")];
  combat.exhaustPile = [makeCardInstance("second-wick")];
}

function combatScene(run) {
  enrichDeck(run);
  run.hp = 67;
  run.embers = 137;
  run.relics = ["brass-key", "ember-crown"];
  run.floorsCleared = 2;
  run.currentNodeId = run.map.floors[2][1].id;
  run.map.floors[0][1].visited = true;
  run.map.floors[1][1].visited = true;
  run.map.floors[2][1].visited = true;
  startCombat(run, "battle", 2);
  const hound = spawnEnemy(run.rng, "ink-hound", 2);
  const astronomer = spawnEnemy(run.rng, "pale-astronomer", 2);
  hound.hp = 27;
  hound.intent = { kind: "attack", amount: 8, label: "Snap" };
  astronomer.hp = 31;
  astronomer.statuses.exposed = 2;
  astronomer.statuses.smolder = 3;
  astronomer.intent = { kind: "attack", amount: 10, label: "Falling Star" };
  run.combat.enemies = [hound, astronomer];
  run.combat.turn = 3;
  run.combat.block = 5;
  run.combat.energy = 3;
  pinHand(run, ["twin-flares", "paper-ward", "cinder-lash", "marginalia", "lantern-arc"]);
  run.log = [];
  pushLog(run, "Turn 3 — the Ink Hound circles, teeth full of night.");
  pushLog(run, "Cinder Lash hits Pale Astronomer for 5. Smolder spreads.");
  run.combat.floaters = [{ id: "shot", anchor: astronomer.uid, text: "-9", kind: "damage" }];
  run.screen = "combat";
}

function mapScene(run) {
  enrichDeck(run);
  run.hp = 63;
  run.embers = 164;
  run.relics = ["brass-key", "salt-heart"];
  run.floorsCleared = 3;
  const first = run.map.floors[0][1];
  const second = findNode(run.map, first.next[0]);
  const third = findNode(run.map, second.next[0]);
  const path = [first, second, third];
  for (const node of path) node.visited = true;
  // Make the chart read clearly: known kinds along the obvious routes.
  run.map.floors[3][0].kind = "elite";
  run.map.floors[3][1].kind = "rest";
  run.map.floors[3][2].kind = "event";
  run.map.floors[4][1].kind = "shop";
  run.map.floors[6][1].kind = "elite";
  path[2].next = run.map.floors[3].map((node) => node.id);
  run.currentNodeId = path[2].id;
  run.message = "Victory. The chart unrolls — elite relic left, rest centre, mystery right.";
  run.screen = "map";
}

function rewardScene(run) {
  enrichDeck(run);
  run.hp = 57;
  run.embers = 88;
  run.relics = ["brass-key"];
  run.floorsCleared = 4;
  run.currentNodeId = run.map.floors[4][1].id;
  run.map.floors[4][1].visited = true;
  run.reward = {
    cardIds: ["comet-tail", "glass-cathedral", "thorn-garland"],
    embers: 47,
    relicId: "salt-heart",
    nodeKind: "elite",
  };
  run.screen = "reward";
}

function bossScene(run) {
  enrichDeck(run);
  for (const cardId of ["starfall", "dawn-verdict", "solar-mantle", "keeper-step"]) {
    run.deck.push(makeCardInstance(cardId));
  }
  run.hp = 71;
  run.embers = 203;
  run.relics = ["brass-key", "ember-crown", "salt-heart"];
  run.floorsCleared = 8;
  run.currentNodeId = "boss";
  run.map.boss.visited = true;
  for (const row of run.map.floors) row[1].visited = true;
  startCombat(run, "boss", 8);
  const king = run.combat.enemies[0];
  king.hp = 121;
  king.statuses.strength = 3;
  king.statuses.smolder = 4;
  king.intent = { kind: "attack", amount: 11, label: "Sceptre of Ash" };
  run.combat.turn = 4;
  run.combat.block = 8;
  run.combat.statuses.strength = 2;
  run.combat.energy = 3;
  pinHand(run, ["dawn-verdict", "paper-ward", "marginalia", "twin-flares", "second-wick"]);
  run.log = [];
  pushLog(run, "Turn 4 — the King raises the Sceptre of Ash. Block, or burn him first.");
  run.screen = "combat";
}

const SCENES = { play: combatScene, map: mapScene, reward: rewardScene, boss: bossScene };

export function applyShotScene(run, shotName) {
  const scene = SCENES[shotName];
  if (!scene) return false;
  scene(run);
  return true;
}
