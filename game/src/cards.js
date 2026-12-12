// The card library: every card the keeper can draft, buy, or upgrade.
// A card is pure data — cost, type, rarity, art hue/glyph, an effect bundle,
// and the upgraded effect bundle. combat.js interprets the bundle; render.js
// turns it into rules text, so a card can never promise what it does not do.
//
// Effect bundle fields (all optional):
//   dmg, hits      attack damage per hit and how many hits
//   aoe            the attack/debuff hits every enemy
//   block          Block gained (plus Dexterity)
//   draw, energy   cards drawn / Flame gained this turn
//   exposed        target takes +50% attack damage (turns)
//   dimmed         target deals -25% attack damage (turns)
//   smolder        burn stacks on the target
//   strength, dexterity, thorns, regen   lasting self buffs
//   heal           restore HP
//   exhaust        the card leaves the fight after use
//   retain         the card stays in hand at end of turn

function defineCard(id, name, cost, type, rarity, hue, glyph, effect, upgraded) {
  return { id, name, cost, type, rarity, hue, glyph, effect, upgraded };
}

export const CARD_LIBRARY = [
  // ---- starter deck pieces (also draftable) ----
  defineCard("ember-jab", "Ember Jab", 1, "attack", "starter", 24, "✹",
    { dmg: 7 }, { dmg: 10 }),
  defineCard("paper-ward", "Paper Ward", 1, "skill", "starter", 210, "⛨",
    { block: 6 }, { block: 9 }),
  defineCard("lantern-arc", "Lantern Arc", 2, "attack", "starter", 42, "⌒",
    { dmg: 12 }, { dmg: 16 }),
  defineCard("steady-breath", "Steady Breath", 0, "skill", "starter", 160, "❧",
    { block: 3, draw: 1, exhaust: true }, { block: 5, draw: 1, exhaust: true }),

  // ---- common attacks ----
  defineCard("glass-shard", "Glass Shard", 0, "attack", "common", 190, "◆",
    { dmg: 4 }, { dmg: 7 }),
  defineCard("twin-flares", "Twin Flares", 1, "attack", "common", 18, "✦✦",
    { dmg: 4, hits: 2 }, { dmg: 5, hits: 2 }),
  defineCard("warding-strike", "Warding Strike", 1, "attack", "common", 205, "⚔",
    { dmg: 7, block: 4 }, { dmg: 9, block: 6 }),
  defineCard("cinder-lash", "Cinder Lash", 1, "attack", "common", 8, "〰",
    { dmg: 5, smolder: 3 }, { dmg: 6, smolder: 5 }),
  defineCard("low-sweep", "Low Sweep", 1, "attack", "common", 96, "⌢",
    { dmg: 5, aoe: true }, { dmg: 8, aoe: true }),
  defineCard("hook-and-haul", "Hook & Haul", 1, "attack", "common", 150, "⚓",
    { dmg: 6, draw: 1 }, { dmg: 8, draw: 1 }),
  defineCard("salt-volley", "Salt Volley", 2, "attack", "common", 175, "⁂",
    { dmg: 3, hits: 3 }, { dmg: 4, hits: 3 }),

  // ---- common skills ----
  defineCard("ink-veil", "Ink Veil", 1, "skill", "common", 262, "☁",
    { block: 7, dimmed: 1 }, { block: 9, dimmed: 2 }),
  defineCard("second-wick", "Second Wick", 0, "skill", "common", 48, "♨",
    { energy: 1, exhaust: true }, { energy: 2, exhaust: true }),
  defineCard("marginalia", "Marginalia", 1, "skill", "common", 120, "✎",
    { draw: 2 }, { draw: 3 }),
  defineCard("tide-shell", "Tide Shell", 2, "skill", "common", 198, "◍",
    { block: 12 }, { block: 16 }),
  defineCard("oil-slick", "Oil Slick", 1, "skill", "common", 84, "◐",
    { exposed: 2 }, { exposed: 3 }),
  defineCard("mend-page", "Mend Page", 1, "skill", "common", 140, "✚",
    { heal: 5, exhaust: true }, { heal: 8, exhaust: true }),

  // ---- uncommon ----
  defineCard("comet-tail", "Comet Tail", 2, "attack", "uncommon", 36, "☄",
    { dmg: 9, smolder: 4 }, { dmg: 12, smolder: 6 }),
  defineCard("shattering-bell", "Shattering Bell", 2, "attack", "uncommon", 52, "♩",
    { dmg: 8, aoe: true, exposed: 1 }, { dmg: 11, aoe: true, exposed: 1 }),
  defineCard("focus-lens", "Focus Lens", 1, "power", "uncommon", 44, "◎",
    { strength: 2 }, { strength: 3 }),
  defineCard("brine-armor", "Brine Armor", 1, "power", "uncommon", 186, "♜",
    { dexterity: 2 }, { dexterity: 3 }),
  defineCard("thorn-garland", "Thorn Garland", 1, "power", "uncommon", 110, "❦",
    { thorns: 3 }, { thorns: 5 }),
  defineCard("keeper-step", "Keeper's Step", 1, "skill", "uncommon", 168, "➤",
    { block: 6, energy: 1 }, { block: 9, energy: 1 }),
  defineCard("ashen-prayer", "Ashen Prayer", 2, "skill", "uncommon", 282, "♱",
    { block: 8, heal: 4 }, { block: 11, heal: 6 }),
  defineCard("riptide", "Riptide", 2, "attack", "uncommon", 204, "≈",
    { dmg: 13, dimmed: 1 }, { dmg: 17, dimmed: 1 }),
  defineCard("patient-flame", "Patient Flame", 1, "attack", "uncommon", 28, "♨",
    { dmg: 8, retain: true }, { dmg: 12, retain: true }),
  defineCard("storm-lantern", "Storm Lantern", 3, "attack", "uncommon", 222, "⚡",
    { dmg: 7, hits: 2, aoe: true }, { dmg: 9, hits: 2, aoe: true }),

  // ---- rare ----
  defineCard("starfall", "Starfall", 3, "attack", "rare", 258, "★",
    { dmg: 16, aoe: true, smolder: 3 }, { dmg: 21, aoe: true, smolder: 4 }),
  defineCard("dawn-verdict", "Dawn Verdict", 3, "attack", "rare", 46, "☀",
    { dmg: 26 }, { dmg: 34 }),
  defineCard("solar-mantle", "Solar Mantle", 2, "power", "rare", 38, "♛",
    { strength: 2, dexterity: 2 }, { strength: 3, dexterity: 3 }),
  defineCard("everburning", "Everburning", 2, "power", "rare", 14, "∞",
    { regen: 3, thorns: 2 }, { regen: 4, thorns: 3 }),
  defineCard("the-ninth-page", "The Ninth Page", 0, "skill", "rare", 300, "9",
    { draw: 3, energy: 1, exhaust: true }, { draw: 3, energy: 2, exhaust: true }),
  defineCard("glass-cathedral", "Glass Cathedral", 2, "skill", "rare", 196, "♰",
    { block: 18, draw: 1 }, { block: 24, draw: 1 }),
  defineCard("executioners-tide", "Executioner's Tide", 2, "attack", "rare", 232, "♆",
    { dmg: 10, exposed: 3 }, { dmg: 14, exposed: 3 }),
];

export const CARDS_BY_ID = Object.fromEntries(CARD_LIBRARY.map((card) => [card.id, card]));

export function starterDeckIds() {
  return [
    "ember-jab", "ember-jab", "ember-jab", "ember-jab",
    "paper-ward", "paper-ward", "paper-ward", "paper-ward",
    "lantern-arc", "steady-breath",
  ];
}

export function draftableCards() {
  return CARD_LIBRARY.filter((card) => card.rarity !== "starter");
}

// One physical copy of a card in a deck. uid keeps copies distinct so the
// shop can remove exactly the copy the player clicked.
let nextCardUid = 1;
export function makeCardInstance(cardId, upgraded = false) {
  return { uid: nextCardUid++, cardId, upgraded };
}

export function cardDefinition(instance) {
  return CARDS_BY_ID[instance.cardId];
}

export function cardEffect(instance) {
  const definition = cardDefinition(instance);
  return instance.upgraded ? definition.upgraded : definition.effect;
}

export function cardDisplayName(instance) {
  const definition = cardDefinition(instance);
  return instance.upgraded ? `${definition.name}+` : definition.name;
}

// A card needs a chosen enemy when it strikes or hexes a single target.
export function cardNeedsTarget(instance) {
  const effect = cardEffect(instance);
  const strikesOne = (effect.dmg || effect.exposed || effect.dimmed || effect.smolder) && !effect.aoe;
  return Boolean(strikesOne);
}

// Human rules text, generated from the effect bundle so text and behaviour
// can never drift apart.
export function describeCardEffect(effect) {
  const parts = [];
  if (effect.dmg) {
    const hits = effect.hits && effect.hits > 1 ? ` ×${effect.hits}` : "";
    parts.push(`Deal ${effect.dmg}${hits} damage${effect.aoe ? " to ALL enemies" : ""}.`);
  }
  if (effect.block) parts.push(`Gain ${effect.block} Block.`);
  if (effect.exposed) parts.push(`Apply ${effect.exposed} Exposed${effect.aoe ? " to ALL" : ""}.`);
  if (effect.dimmed) parts.push(`Apply ${effect.dimmed} Dimmed${effect.aoe ? " to ALL" : ""}.`);
  if (effect.smolder) parts.push(`Apply ${effect.smolder} Smolder${effect.aoe ? " to ALL" : ""}.`);
  if (effect.strength) parts.push(`Gain ${effect.strength} Strength.`);
  if (effect.dexterity) parts.push(`Gain ${effect.dexterity} Dexterity.`);
  if (effect.thorns) parts.push(`Gain ${effect.thorns} Thorns.`);
  if (effect.regen) parts.push(`Gain ${effect.regen} Regen.`);
  if (effect.draw) parts.push(`Draw ${effect.draw} card${effect.draw > 1 ? "s" : ""}.`);
  if (effect.energy) parts.push(`Gain ${effect.energy} Flame.`);
  if (effect.heal) parts.push(`Heal ${effect.heal} HP.`);
  if (effect.retain) parts.push("Retain.");
  if (effect.exhaust) parts.push("Exhaust.");
  return parts.join(" ");
}
