// Mystery rooms: short choices with teeth. Each option carries an outcome
// bundle main.js applies — embers, healing, harm, a card, a relic, an
// upgrade — so events stay data and the interpreter stays in one place.

export const EVENT_LIBRARY = [
  {
    id: "drowned-choir",
    title: "The Drowned Choir",
    glyph: "♬",
    hue: 210,
    body: "Behind a flooded grille, something harmonises with the tide. A brass offering bowl floats within reach, full of embers. The singing gets louder when you look at it.",
    options: [
      { label: "Take the offering", detail: "Gain 55 Embers. Lose 6 HP to the cold hands.", outcome: { embers: 55, harm: 6 } },
      { label: "Sing back", detail: "Heal 12 HP. The choir approves, mostly.", outcome: { heal: 12 } },
      { label: "Walk on", detail: "Nothing happens. The stairs are enough.", outcome: {} },
    ],
  },
  {
    id: "cartographers-desk",
    title: "The Cartographer's Desk",
    glyph: "✎",
    hue: 44,
    body: "A desk bolted to the landing, its charts still dry. One page shows a card you own, drawn larger than life, with corrections in red ink.",
    options: [
      { label: "Study the corrections", detail: "Upgrade a random card in your deck.", outcome: { upgradeRandom: true } },
      { label: "Sell the charts", detail: "Gain 45 Embers.", outcome: { embers: 45 } },
    ],
  },
  {
    id: "moth-market",
    title: "A Market of Moths",
    glyph: "ʚïɞ",
    hue: 268,
    body: "Hollow moths trade in lamplight futures. Their broker, wearing a thimble as a hat, offers you a relic for a memory of warmth.",
    options: [
      { label: "Trade the memory", detail: "Gain a random relic. Lose 8 max HP.", outcome: { relic: true, maxHpLoss: 8 } },
      { label: "Buy a page instead", detail: "Pay 40 Embers, add a random uncommon card.", outcome: { embers: -40, cardRarity: "uncommon" } },
      { label: "Decline politely", detail: "The broker bows. Nothing happens.", outcome: {} },
    ],
  },
  {
    id: "sealed-lantern",
    title: "The Sealed Lantern",
    glyph: "♨",
    hue: 24,
    body: "A ninth lantern, smaller than yours, sealed with wax and somebody's wedding ring. It is warm. It is humming your name in a voice you almost know.",
    options: [
      { label: "Break the seal", detail: "Add a random rare card. Lose 10 HP.", outcome: { harm: 10, cardRarity: "rare" } },
      { label: "Carry it unopened", detail: "Gain 30 Embers from a collector below.", outcome: { embers: 30 } },
      { label: "Leave it humming", detail: "Heal 6 HP in the quiet.", outcome: { heal: 6 } },
    ],
  },
  {
    id: "tide-pool",
    title: "Tide Pool Landing",
    glyph: "≈",
    hue: 190,
    body: "Seawater pools across the landing, perfectly still, reflecting a ceiling of stars that is not above you. Your reflection holds a card you do not own.",
    options: [
      { label: "Reach through", detail: "Add a random card. Lose 5 HP.", outcome: { harm: 5, cardRarity: "any" } },
      { label: "Drink the starlight", detail: "Heal 14 HP.", outcome: { heal: 14 } },
    ],
  },
];

export function pickEvent(rng) {
  return rng.pick(EVENT_LIBRARY);
}
