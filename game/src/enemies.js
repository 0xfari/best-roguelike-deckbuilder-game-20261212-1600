// The bestiary of the drowned lighthouse. Each enemy is data: health range,
// art (hue + glyph + silhouette kind), and a move list. combat.js picks the
// next intent from the move list, so what the intent badge promises is
// exactly what the enemy will do.
//
// Move kinds: attack (amount × hits), defend (Block), buff (Strength),
// debuff (applies Dimmed/Exposed to the keeper), drain (attack + heal).

function defineEnemy(id, name, tier, hpMin, hpMax, hue, glyph, silhouette, moves, flavor) {
  return { id, name, tier, hpMin, hpMax, hue, glyph, silhouette, moves, flavor };
}

export const ENEMY_LIBRARY = [
  defineEnemy("hollow-moth", "Hollow Moth", "normal", 23, 29, 268, "ʚïɞ", "moth",
    [
      { kind: "attack", amount: 6, label: "Wingbeat" },
      { kind: "debuff", status: "dimmed", amount: 1, label: "Dust Veil" },
      { kind: "attack", amount: 4, hits: 2, label: "Frenzy" },
    ], "It eats lamplight and remembers being a page."),
  defineEnemy("ink-hound", "Ink Hound", "normal", 31, 38, 232, "♞", "hound",
    [
      { kind: "attack", amount: 8, label: "Snap" },
      { kind: "attack", amount: 5, hits: 2, label: "Double Bite" },
      { kind: "buff", amount: 2, label: "Baying" },
    ], "Its bark leaves footprints."),
  defineEnemy("pale-astronomer", "Pale Astronomer", "normal", 27, 34, 196, "☾", "figure",
    [
      { kind: "debuff", status: "exposed", amount: 1, label: "Chart Weakness" },
      { kind: "attack", amount: 10, label: "Falling Star" },
      { kind: "defend", amount: 9, label: "Star Chart" },
    ], "He predicted this fight. He is still losing it."),
  defineEnemy("rust-golem", "Rust Golem", "normal", 42, 50, 22, "♜", "golem",
    [
      { kind: "defend", amount: 10, label: "Plate Up" },
      { kind: "attack", amount: 11, label: "Crush" },
      { kind: "attack", amount: 7, label: "Backhand" },
    ], "A door that learned to walk."),
  defineEnemy("veil-serpent", "Veil Serpent", "normal", 33, 40, 152, "∿", "serpent",
    [
      { kind: "attack", amount: 7, label: "Coil Strike" },
      { kind: "debuff", status: "dimmed", amount: 2, label: "Cold Mist" },
      { kind: "drain", amount: 6, label: "Drink Warmth" },
    ], "It sheds other people's shadows."),
  defineEnemy("clockwork-warden", "Clockwork Warden", "normal", 37, 44, 44, "⚙", "warden",
    [
      { kind: "attack", amount: 6, hits: 2, label: "Twin Pistons" },
      { kind: "defend", amount: 8, label: "Lockdown" },
      { kind: "buff", amount: 2, label: "Overwind" },
    ], "It patrols a floor that no longer exists."),
  defineEnemy("choir-of-teeth", "Choir of Teeth", "elite", 70, 80, 348, "♬", "choir",
    [
      { kind: "attack", amount: 5, hits: 3, label: "Harmony" },
      { kind: "buff", amount: 3, label: "Crescendo" },
      { kind: "attack", amount: 14, label: "Final Note" },
      { kind: "debuff", status: "exposed", amount: 2, label: "Discord" },
    ], "Every voice is hungry in a different key."),
  defineEnemy("brass-leviathan", "Brass Leviathan", "elite", 86, 98, 36, "♆", "leviathan",
    [
      { kind: "attack", amount: 12, label: "Hull Ram" },
      { kind: "defend", amount: 14, label: "Bulkhead" },
      { kind: "attack", amount: 8, hits: 2, label: "Propellers" },
      { kind: "buff", amount: 2, label: "Stoke Boilers" },
    ], "It swims the stairwell when the tide is in."),
  defineEnemy("unlit-king", "The Unlit King", "boss", 134, 134, 276, "♛", "king",
    [
      { kind: "attack", amount: 11, label: "Sceptre of Ash" },
      { kind: "debuff", status: "dimmed", amount: 2, label: "Snuff" },
      { kind: "attack", amount: 6, hits: 3, label: "Court of Cinders" },
      { kind: "buff", amount: 2, label: "Crown the Dark" },
      { kind: "defend", amount: 12, label: "Throne of Soot" },
      { kind: "drain", amount: 9, label: "Tax of Warmth" },
    ], "He ruled the ninth lantern. Then he blew it out."),
];

export const ENEMIES_BY_ID = Object.fromEntries(ENEMY_LIBRARY.map((enemy) => [enemy.id, enemy]));

// Which enemies can appear together, by how deep into the climb the keeper is.
// Each entry is one encounter: a list of enemy ids.
const EARLY_ENCOUNTERS = [
  ["hollow-moth", "hollow-moth"],
  ["ink-hound"],
  ["pale-astronomer", "hollow-moth"],
  ["veil-serpent"],
];
const LATE_ENCOUNTERS = [
  ["rust-golem", "hollow-moth"],
  ["clockwork-warden", "ink-hound"],
  ["veil-serpent", "pale-astronomer"],
  ["ink-hound", "ink-hound"],
  ["rust-golem"],
  ["clockwork-warden", "hollow-moth"],
];

export function pickEncounter(rng, floor, kind) {
  if (kind === "boss") return ["unlit-king"];
  if (kind === "elite") return [rng.pick(["choir-of-teeth", "brass-leviathan"])];
  const pool = floor <= 3 ? EARLY_ENCOUNTERS : [...EARLY_ENCOUNTERS, ...LATE_ENCOUNTERS];
  return rng.pick(pool).slice();
}

export function spawnEnemy(rng, enemyId, floor) {
  const definition = ENEMIES_BY_ID[enemyId];
  const depthBonus = definition.tier === "normal" ? Math.max(0, floor - 3) * 2 : 0;
  const maxHp = rng.int(definition.hpMin, definition.hpMax) + depthBonus;
  return {
    uid: `${enemyId}-${Math.floor(rng.float() * 1e9)}`,
    enemyId,
    name: definition.name,
    tier: definition.tier,
    hue: definition.hue,
    glyph: definition.glyph,
    silhouette: definition.silhouette,
    flavor: definition.flavor,
    hp: maxHp,
    maxHp,
    block: 0,
    statuses: { strength: 0, dexterity: 0, exposed: 0, dimmed: 0, smolder: 0, thorns: 0, regen: 0 },
    intent: null,
    moveCursor: rng.int(0, definition.moves.length - 1),
  };
}

// Advance the enemy's move pattern and return the move it now intends.
// The pattern walks its list with a little jitter, so intents are readable
// a turn ahead but fights never play out identically twice.
export function rollEnemyIntent(rng, enemy) {
  const moves = ENEMIES_BY_ID[enemy.enemyId].moves;
  enemy.moveCursor = (enemy.moveCursor + 1) % moves.length;
  if (rng.chance(0.22)) enemy.moveCursor = rng.int(0, moves.length - 1);
  enemy.intent = moves[enemy.moveCursor];
  return enemy.intent;
}
