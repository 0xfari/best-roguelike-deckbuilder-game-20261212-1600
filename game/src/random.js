// Deterministic seeded randomness. A whole run (map, shuffles, rewards,
// enemy intents) flows from one seed, so ?seed= replays a run exactly and
// screenshot scenes are stable frame to frame.

export function hashSeedText(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function createRng(seed) {
  let state = (typeof seed === "string" ? hashSeedText(seed) : seed >>> 0) || 1;
  const nextFloat = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    float: nextFloat,
    int(min, max) {
      return min + Math.floor(nextFloat() * (max - min + 1));
    },
    chance(probability) {
      return nextFloat() < probability;
    },
    pick(list) {
      return list[Math.floor(nextFloat() * list.length)];
    },
    shuffle(list) {
      const copy = list.slice();
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(nextFloat() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    },
    weightedPick(entries) {
      // entries: [[value, weight], ...]
      let total = 0;
      for (const [, weight] of entries) total += weight;
      let roll = nextFloat() * total;
      for (const [value, weight] of entries) {
        roll -= weight;
        if (roll <= 0) return value;
      }
      return entries[entries.length - 1][0];
    },
  };
}

export function randomSeedText() {
  return Math.floor(Math.random() * 0xffffffff).toString(36).toUpperCase();
}
