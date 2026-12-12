// Relics: passive keepsakes that bend the rules of a run. combat.js and
// state.js check ownership by id at the moments named in each description.

function defineRelic(id, name, glyph, hue, description) {
  return { id, name, glyph, hue, description };
}

export const RELIC_LIBRARY = [
  defineRelic("brass-key", "Brass Key", "✧", 44,
    "Start each combat with 6 Block."),
  defineRelic("second-flame", "Second Flame", "♨", 22,
    "Gain 1 extra Flame on the first turn of each combat."),
  defineRelic("moth-jar", "Moth Jar", "◍", 268,
    "Draw 1 extra card on the first turn of each combat."),
  defineRelic("salt-heart", "Salt Heart", "♥", 348,
    "Heal 4 HP after every victory."),
  defineRelic("gilded-compass", "Gilded Compass", "✛", 52,
    "Gain 35% more Embers from battles."),
  defineRelic("iron-bookmark", "Iron Bookmark", "♜", 210,
    "Start each combat with 1 Strength."),
  defineRelic("tide-pearl", "Tide Pearl", "●", 190,
    "Start each combat with 1 Dexterity."),
  defineRelic("ember-crown", "Ember Crown", "♛", 14,
    "Your attacks apply 1 Smolder."),
  defineRelic("quiet-bell", "Quiet Bell", "♪", 160,
    "Resting also upgrades a random card."),
];

export const RELICS_BY_ID = Object.fromEntries(RELIC_LIBRARY.map((relic) => [relic.id, relic]));

export function pickUnownedRelic(rng, ownedIds) {
  const pool = RELIC_LIBRARY.filter((relic) => !ownedIds.includes(relic.id));
  return pool.length ? rng.pick(pool) : null;
}
