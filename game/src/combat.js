// Combat: the turn engine. Pure state transitions — every function mutates
// the run and appends floating-number effects + log lines for render.js to
// show. No DOM in here, so the rules can be reasoned about (and tested)
// without a browser.
//
// A turn: keeper plays cards with Flame, ends the turn, Smolder burns,
// enemies act on the intents they showed, Block falls away, draw back up.

import { ENERGY_PER_TURN, HAND_SIZE } from "./config.js";
import { cardDefinition, cardEffect, cardDisplayName } from "./cards.js";
import { pickEncounter, spawnEnemy, rollEnemyIntent } from "./enemies.js";
import { emptyStatuses, hasRelic, healKeeper, pushLog } from "./state.js";

export function startCombat(run, nodeKind, floor) {
  const enemyIds = pickEncounter(run.rng, floor, nodeKind);
  const enemies = enemyIds.map((id) => spawnEnemy(run.rng, id, floor));
  for (const enemy of enemies) rollEnemyIntent(run.rng, enemy);
  run.combat = {
    nodeKind,
    floor,
    enemies,
    drawPile: run.rng.shuffle(run.deck.slice()),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    energy: ENERGY_PER_TURN,
    maxEnergy: ENERGY_PER_TURN,
    block: hasRelic(run, "brass-key") ? 6 : 0,
    statuses: emptyStatuses(),
    turn: 1,
    selectedUid: null,
    floaters: [],
    shakeUid: null,
    over: false,
  };
  if (hasRelic(run, "iron-bookmark")) run.combat.statuses.strength += 1;
  if (hasRelic(run, "tide-pearl")) run.combat.statuses.dexterity += 1;
  if (hasRelic(run, "second-flame")) run.combat.energy += 1;
  drawCards(run, HAND_SIZE + (hasRelic(run, "moth-jar") ? 1 : 0));
  pushLog(run, nodeKind === "boss"
    ? "The Unlit King rises from the throne of soot."
    : `Turn 1 — ${enemies.map((enemy) => enemy.name).join(" and ")} block the stairs.`);
  return run.combat;
}

export function livingEnemies(run) {
  return run.combat.enemies.filter((enemy) => enemy.hp > 0);
}

function addFloater(run, anchor, text, kind) {
  run.combat.floaters.push({ id: Math.random().toString(36).slice(2), anchor, text, kind });
}

export function drawCards(run, count) {
  const combat = run.combat;
  for (let i = 0; i < count; i++) {
    if (!combat.drawPile.length) {
      if (!combat.discardPile.length) break;
      combat.drawPile = run.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
      pushLog(run, "The discard is reshuffled into the draw pile.");
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

// Damage after Strength, Dimmed, and Exposed — the number the player is
// really about to deal or take, used by both resolution and intent badges.
export function modifiedAttackDamage(base, attackerStatuses, defenderStatuses) {
  let amount = base + (attackerStatuses.strength || 0);
  if (attackerStatuses.dimmed > 0) amount = Math.floor(amount * 0.75);
  if (defenderStatuses.exposed > 0) amount = Math.floor(amount * 1.5);
  return Math.max(0, amount);
}

function damageEnemy(run, enemy, rawAmount, sourceLabel) {
  const combat = run.combat;
  const amount = modifiedAttackDamage(rawAmount, combat.statuses, enemy.statuses);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const dealt = amount - blocked;
  enemy.hp -= dealt;
  addFloater(run, enemy.uid, dealt > 0 ? `-${dealt}` : "Blocked", dealt > 0 ? "damage" : "block");
  combat.shakeUid = enemy.uid;
  if (hasRelic(run, "ember-crown") && enemy.hp > 0) enemy.statuses.smolder += 1;
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    run.kills += 1;
    pushLog(run, `${enemy.name} gutters out.`);
    addFloater(run, enemy.uid, "SLAIN", "slain");
  } else if (sourceLabel) {
    pushLog(run, `${sourceLabel} hits ${enemy.name} for ${dealt}${blocked ? ` (${blocked} blocked)` : ""}.`);
  }
  return dealt;
}

function damageKeeper(run, rawAmount, attacker) {
  const combat = run.combat;
  const amount = modifiedAttackDamage(rawAmount, attacker.statuses, combat.statuses);
  const blocked = Math.min(combat.block, amount);
  combat.block -= blocked;
  const dealt = amount - blocked;
  run.hp -= dealt;
  addFloater(run, "keeper", dealt > 0 ? `-${dealt}` : "Blocked", dealt > 0 ? "hurt" : "block");
  pushLog(run, `${attacker.name} hits you for ${dealt}${blocked ? ` (${blocked} blocked)` : ""}.`);
  if (combat.statuses.thorns > 0 && attacker.hp > 0) {
    attacker.hp -= combat.statuses.thorns;
    addFloater(run, attacker.uid, `-${combat.statuses.thorns}`, "damage");
    if (attacker.hp <= 0) {
      attacker.hp = 0;
      run.kills += 1;
      pushLog(run, `${attacker.name} is pricked out by thorns.`);
    }
  }
  return dealt;
}

export function canPlayCard(run, instance) {
  const definition = cardDefinition(instance);
  return !run.combat.over && definition.cost <= run.combat.energy;
}

// Play one card from hand. targetUid names the enemy for single-target
// cards; area cards and self cards ignore it. Returns true if it resolved.
export function playCard(run, instanceUid, targetUid) {
  const combat = run.combat;
  const handIndex = combat.hand.findIndex((card) => card.uid === instanceUid);
  if (handIndex < 0 || combat.over) return false;
  const instance = combat.hand[handIndex];
  const definition = cardDefinition(instance);
  if (definition.cost > combat.energy) return false;
  const effect = cardEffect(instance);
  const targets = effect.aoe
    ? livingEnemies(run)
    : livingEnemies(run).filter((enemy) => enemy.uid === targetUid);

  combat.energy -= definition.cost;
  combat.hand.splice(handIndex, 1);
  combat.selectedUid = null;
  run.cardsPlayed += 1;
  const label = cardDisplayName(instance);
  pushLog(run, `You play ${label}.`);

  if (effect.dmg) {
    const hits = effect.hits || 1;
    for (const target of targets) {
      for (let hit = 0; hit < hits && target.hp > 0; hit++) {
        damageEnemy(run, target, effect.dmg, hit === 0 ? label : null);
      }
    }
  }
  for (const target of targets) {
    if (target.hp <= 0) continue;
    if (effect.exposed) target.statuses.exposed += effect.exposed;
    if (effect.dimmed) target.statuses.dimmed += effect.dimmed;
    if (effect.smolder) target.statuses.smolder += effect.smolder;
  }
  if (effect.block) {
    const gained = effect.block + combat.statuses.dexterity;
    combat.block += gained;
    addFloater(run, "keeper", `+${gained} Block`, "block");
  }
  if (effect.strength) combat.statuses.strength += effect.strength;
  if (effect.dexterity) combat.statuses.dexterity += effect.dexterity;
  if (effect.thorns) combat.statuses.thorns += effect.thorns;
  if (effect.regen) combat.statuses.regen += effect.regen;
  if (effect.heal) {
    const healed = healKeeper(run, effect.heal);
    addFloater(run, "keeper", `+${healed} HP`, "heal");
  }
  if (effect.energy) combat.energy += effect.energy;
  if (effect.draw) drawCards(run, effect.draw);

  if (definition.type === "power" || effect.exhaust) combat.exhaustPile.push(instance);
  else combat.discardPile.push(instance);
  return true;
}

function tickSmolderOnEnemy(run, enemy) {
  if (enemy.hp <= 0 || enemy.statuses.smolder <= 0) return;
  const burn = enemy.statuses.smolder;
  enemy.hp -= burn;
  enemy.statuses.smolder -= 1;
  addFloater(run, enemy.uid, `-${burn} burn`, "burn");
  pushLog(run, `${enemy.name} smolders for ${burn}.`);
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    run.kills += 1;
    pushLog(run, `${enemy.name} burns down to ash.`);
  }
}

function enemyActs(run, enemy) {
  const combat = run.combat;
  const move = enemy.intent;
  if (!move || enemy.hp <= 0) return;
  if (move.kind === "attack" || move.kind === "drain") {
    const hits = move.hits || 1;
    for (let hit = 0; hit < hits && run.hp > 0; hit++) damageKeeper(run, move.amount, enemy);
    if (move.kind === "drain" && enemy.hp > 0) {
      enemy.hp = Math.min(enemy.maxHp, enemy.hp + move.amount);
      addFloater(run, enemy.uid, `+${move.amount} HP`, "heal");
    }
  } else if (move.kind === "defend") {
    enemy.block += move.amount;
    addFloater(run, enemy.uid, `+${move.amount} Block`, "block");
    pushLog(run, `${enemy.name} braces behind ${move.amount} Block.`);
  } else if (move.kind === "buff") {
    enemy.statuses.strength += move.amount;
    addFloater(run, enemy.uid, `+${move.amount} Strength`, "buff");
    pushLog(run, `${enemy.name} grows stronger (+${move.amount} Strength).`);
  } else if (move.kind === "debuff") {
    combat.statuses[move.status] += move.amount;
    addFloater(run, "keeper", move.status === "dimmed" ? "Dimmed" : "Exposed", "debuff");
    pushLog(run, `${enemy.name} leaves you ${move.status}.`);
  }
}

function decayTurnStatuses(statuses) {
  if (statuses.exposed > 0) statuses.exposed -= 1;
  if (statuses.dimmed > 0) statuses.dimmed -= 1;
}

// End the keeper's turn: discard down, burn, let enemies act on their shown
// intents, then open the next turn. Returns "victory" | "defeat" | "continue".
export function endTurn(run) {
  const combat = run.combat;
  if (combat.over) return "continue";
  combat.selectedUid = null;
  const retained = combat.hand.filter((card) => cardEffect(card).retain);
  combat.discardPile.push(...combat.hand.filter((card) => !cardEffect(card).retain));
  combat.hand = retained;

  for (const enemy of livingEnemies(run)) tickSmolderOnEnemy(run, enemy);
  if (!livingEnemies(run).length) return finishCombat(run);

  for (const enemy of livingEnemies(run)) {
    enemy.block = 0; // last turn's brace falls before it acts
    enemyActs(run, enemy);
    if (run.hp <= 0) return finishCombat(run);
  }
  if (!livingEnemies(run).length) return finishCombat(run);

  decayTurnStatuses(combat.statuses);
  for (const enemy of livingEnemies(run)) {
    decayTurnStatuses(enemy.statuses);
    rollEnemyIntent(run.rng, enemy);
  }

  combat.turn += 1;
  combat.block = 0;
  combat.energy = combat.maxEnergy;
  if (combat.statuses.regen > 0) {
    const healed = healKeeper(run, combat.statuses.regen);
    if (healed) addFloater(run, "keeper", `+${healed} HP`, "heal");
  }
  drawCards(run, HAND_SIZE);
  pushLog(run, `Turn ${combat.turn}. The flame steadies.`);
  return "continue";
}

export function combatOutcome(run) {
  if (run.hp <= 0) return "defeat";
  if (run.combat && !livingEnemies(run).length) return "victory";
  return "continue";
}

function finishCombat(run) {
  run.combat.over = true;
  return combatOutcome(run);
}

// Ember purse for winning this fight, before the compass multiplier.
export function victoryEmbers(run) {
  const base = run.combat.nodeKind === "elite" ? run.rng.int(38, 55) : run.rng.int(16, 28);
  return hasRelic(run, "gilded-compass") ? Math.round(base * 1.35) : base;
}
